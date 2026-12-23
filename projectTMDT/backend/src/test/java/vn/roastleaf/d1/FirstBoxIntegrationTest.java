package vn.roastleaf.d1;

import static org.assertj.core.api.Assertions.assertThat;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.google.zxing.BinaryBitmap;
import com.google.zxing.RGBLuminanceSource;
import com.google.zxing.common.HybridBinarizer;
import com.google.zxing.qrcode.QRCodeReader;
import java.net.CookieManager;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;

@ActiveProfiles("local")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
    "spring.datasource.url=${D1_TEST_DATASOURCE_URL:jdbc:postgresql://127.0.0.1:55432/d1_test}",
    "spring.datasource.username=${D1_TEST_DATASOURCE_USERNAME:d1_local}",
    "spring.datasource.password=${D1_TEST_DATASOURCE_PASSWORD:}",
    "spring.quartz.auto-startup=false",
    "d1.vnpay.merchant-code=D1TEST01",
    "d1.vnpay.hash-secret=checkout-test-fixture-only",
    "d1.vnpay.pay-url=http://127.0.0.1:8090/paymentv2/vpcpay.html",
    "d1.vnpay.return-url=http://127.0.0.1:3000/checkout/result",
    "d1.goong-key="
})
class FirstBoxIntegrationTest {
    @LocalServerPort int port;
    @Autowired ObjectMapper json;
    @Autowired JdbcClient db;
    @Autowired RenewalService renewals;
    @Autowired ReportingDatabase reports;

    @Test
    void verifiesPaymentAndCommitsOnlyOneOrderWhenIpnArrivesTwice() throws Exception {
        Browser customer = signedInCustomer();
        var purchase = prepareCheckout(customer);
        var created = customer.post("/api/v1/checkouts", purchase, "first-checkout");
        assertThat(created.statusCode()).isEqualTo(201);
        var checkout = body(created);
        String id = checkout.path("checkoutId").asText();
        assertThat(checkout.at("/price/totalVnd").asLong()).isEqualTo(185_000);
        assertThat(checkout.at("/price/promotionReason").asText()).isEqualTo("APPLIED");
        assertThat(body(customer.post("/api/v1/checkouts", purchase, "first-checkout"))).isEqualTo(checkout);

        var changed = new java.util.LinkedHashMap<>(purchase);
        changed.put("consentToSimulatedRenewal", false);
        var conflict = customer.post("/api/v1/checkouts", changed, "first-checkout");
        assertThat(conflict.statusCode()).isEqualTo(409);
        assertThat(body(conflict).path("code").asText()).isEqualTo("IDEMPOTENCY_CONFLICT");

        var initiated = customer.post("/api/v1/checkouts/" + id + "/payments/vnpay", null, "first-attempt");
        assertThat(initiated.statusCode()).isEqualTo(200);
        var payment = body(initiated);
        String ref = payment.path("txnRef").asText();
        assertThat(payment.path("redirectUrl").asText()).contains("vnp_Amount=18500000", "vnp_ExpireDate=", "vnp_SecureHash=");
        assertThat(body(customer.post("/api/v1/checkouts/" + id + "/payments/vnpay", null, "resume-attempt"))).isEqualTo(payment);
        String statusPath = "/api/v1/payments/vnpay/" + ref + "/status";
        assertThat(body(customer.get(statusPath)).path("status").asText()).isEqualTo("PENDING");
        assertThat(body(customer.get(ipnPath(ref, 18_500_001, true))).path("RspCode").asText()).isEqualTo("04");
        assertThat(body(customer.get(ipnPath(ref, 18_500_000, false))).path("RspCode").asText()).isEqualTo("97");
        assertThat(body(customer.get(statusPath)).path("status").asText()).isEqualTo("PENDING");

        var first = customer.getAsync(ipnPath(ref, 18_500_000, true));
        var second = customer.getAsync(ipnPath(ref, 18_500_000, true));
        assertThat(java.util.List.of(body(first.get()).path("RspCode").asText(), body(second.get()).path("RspCode").asText()))
            .containsExactlyInAnyOrder("00", "02");

        var paid = body(customer.get(statusPath));
        assertThat(paid.path("status").asText()).isEqualTo("PAID");
        UUID order = UUID.fromString(paid.path("orderId").asText());
        UUID subscription = UUID.fromString(paid.path("subscriptionId").asText());
        assertThat(db.sql("SELECT status FROM subscription WHERE id = ?").param(subscription).query(String.class).single()).isEqualTo("ACTIVE");
        assertThat(db.sql("SELECT count(*) FROM payment_method WHERE subscription_id = ?").param(subscription).query(Integer.class).single()).isEqualTo(1);
        assertThat(db.sql("SELECT count(*) FROM web_event WHERE order_id = ? AND event_type = 'purchase'").param(order).query(Integer.class).single()).isEqualTo(1);
        assertThat(db.sql("SELECT count(*) FROM customer_acquisition WHERE first_order_id = ?").param(order).query(Integer.class).single()).isEqualTo(1);
        assertThat(db.sql("SELECT count(*) FROM inventory_movement WHERE order_id = ?").param(order).query(Integer.class).single()).isEqualTo(3);
        assertThat(db.sql("SELECT count(*) FROM invoice_document WHERE order_id = ?").param(order).query(Integer.class).single()).isEqualTo(1);
        assertThat(db.sql("SELECT count(*) FROM outbox_event WHERE dedupe_key = ?").param("order-confirmed:" + order).query(Integer.class).single()).isEqualTo(1);

        assertThat(body(customer.get("/api/v1/orders/" + order)).path("totalVnd").asLong()).isEqualTo(185_000);
        var pdf = customer.get("/api/v1/orders/" + order + "/invoice.pdf");
        assertThat(pdf.statusCode()).isEqualTo(200);
        assertThat(new String(pdf.body(), 0, 5, StandardCharsets.US_ASCII)).isEqualTo("%PDF-");
        try (var document = Loader.loadPDF(pdf.body())) {
            var page = new PDFRenderer(document).renderImageWithDPI(0, 144);
            int width = page.getWidth();
            int height = page.getHeight();
            int[] pixels = page.getRGB(0, 0, width, height, null, 0, width);
            var qr = new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(width, height, pixels)));
            assertThat(new QRCodeReader().decode(qr).getText())
                .endsWith("/tra-cuu-qr?code=" + paid.path("verificationCode").asText());
        }
        assertThat(signedInCustomer().get("/api/v1/orders/" + order + "/invoice.pdf").statusCode()).isEqualTo(404);
        var publicInvoice = body(new Browser().get("/api/v1/invoices/verify/" + paid.path("verificationCode").asText()));
        assertThat(publicInvoice.properties()).extracting(Map.Entry::getKey).containsExactlyInAnyOrder("documentNo", "issuedAt", "status");
        assertThat(publicInvoice.path("status").asText()).isEqualTo("VALID");

        var later = body(customer.post("/api/v1/checkouts", purchase, "next-checkout"));
        assertThat(later.at("/price/totalVnd").asLong()).isEqualTo(305_000);
        assertThat(later.at("/price/promotionReason").asText()).isEqualTo("ALREADY_USED");
        expire(later.path("checkoutId").asText());
        customer.get("/api/v1/checkouts/" + later.path("checkoutId").asText());
    }

    @Test
    void expiresUnpaidHoldAndAllowsReplacementWithSameIntent() throws Exception {
        Browser customer = signedInCustomer();
        var purchase = prepareCheckout(customer);
        var checkout = body(customer.post("/api/v1/checkouts", purchase, "expiring"));
        String id = checkout.path("checkoutId").asText();
        assertThat(reservationState(id)).isEqualTo("HELD");
        expire(id);
        assertThat(body(customer.get("/api/v1/checkouts/" + id)).path("status").asText()).isEqualTo("EXPIRED");
        assertThat(reservationState(id)).isEqualTo("RELEASED");
        assertThat(db.sql("SELECT count(*) FROM promotion_claim WHERE checkout_id = ?").param(UUID.fromString(id))
            .query(Integer.class).single()).isZero();

        var replacement = new java.util.LinkedHashMap<>(purchase);
        replacement.put("replacesCheckoutId", id);
        var updated = customer.post("/api/v1/checkouts", replacement, "replaced");
        assertThat(updated.statusCode()).isEqualTo(201);
        String replacementId = body(updated).path("checkoutId").asText();
        assertThat(intent(replacementId)).isEqualTo(intent(id));
        assertThat(body(updated).at("/price/totalVnd").asLong()).isEqualTo(185_000);
        expire(replacementId);
        customer.get("/api/v1/checkouts/" + replacementId);
    }

    @Test
    void latePaymentEntersReviewAndDoesNotIssueAnOrder() throws Exception {
        Browser customer = signedInCustomer();
        var purchase = prepareCheckout(customer);
        String id = body(customer.post("/api/v1/checkouts", purchase, "late-checkout")).path("checkoutId").asText();
        var payment = body(customer.post("/api/v1/checkouts/" + id + "/payments/vnpay", null, "late-payment"));
        String ref = payment.path("txnRef").asText();
        expire(id);
        var replacement = new java.util.LinkedHashMap<>(purchase);
        replacement.put("replacesCheckoutId", id);
        var before = customer.post("/api/v1/checkouts", replacement, "late-replace");
        assertThat(body(before).path("code").asText()).isEqualTo("PREVIOUS_PAYMENT_UNRESOLVED");
        assertThat(body(customer.get(ipnPath(ref, 18_500_000, true))).path("RspCode").asText()).isEqualTo("00");
        var status = body(customer.get("/api/v1/payments/vnpay/" + ref + "/status"));
        assertThat(status.path("status").asText()).isEqualTo("NEEDS_REVIEW");
        assertThat(status.path("orderId").isNull()).isTrue();
        assertThat(reservationState(id)).isEqualTo("RELEASED");
        assertThat(body(customer.post("/api/v1/checkouts", replacement, "late-replace")).path("code").asText()).isEqualTo("PAYMENT_REVIEW_PENDING");
    }

    @Test
    void keepsInventoryAndPromotionConsistentWhenStockRunsOut() throws Exception {
        Browser customer = signedInCustomer();
        var purchase = prepareCheckout(customer);
        UUID sku = db.sql("SELECT id FROM catalog_sku WHERE code = 'CF-08'").query(UUID.class).single();
        int originalQuantity = db.sql("SELECT on_hand_qty FROM inventory WHERE sku_id = ?").param(sku).query(Integer.class).single();
        int firstComponentReserved = db.sql("""
            SELECT reserved_qty FROM inventory i JOIN catalog_sku s ON s.id = i.sku_id WHERE s.code = 'CF-01'
            """).query(Integer.class).single();
        db.sql("UPDATE inventory SET on_hand_qty = reserved_qty WHERE sku_id = ?").param(sku).update();
        try {
            var response = customer.post("/api/v1/checkouts", purchase, "stock-checkout");
            assertThat(response.statusCode()).isEqualTo(409);
            assertThat(body(response).path("code").asText()).isEqualTo("OUT_OF_STOCK");
            assertThat(db.sql("""
                SELECT reserved_qty FROM inventory i JOIN catalog_sku s ON s.id = i.sku_id WHERE s.code = 'CF-01'
                """).query(Integer.class).single()).isEqualTo(firstComponentReserved);
        } finally {
            db.sql("UPDATE inventory SET on_hand_qty = ? WHERE sku_id = ?").params(originalQuantity, sku).update();
        }
        var retry = customer.post("/api/v1/checkouts", purchase, "stock-checkout");
        assertThat(retry.statusCode()).isEqualTo(201);
        assertThat(body(retry).at("/price/promotionReason").asText()).isEqualTo("APPLIED");
        String id = body(retry).path("checkoutId").asText();
        expire(id);
        customer.get("/api/v1/checkouts/" + id);
    }

    @Test
    void recoversAtD2AndRecordsOneRenewalOrderAcrossConcurrentScans() throws Exception {
        Browser customer = signedInCustomer();
        String source = "d1-recovery-" + UUID.randomUUID();
        visitFrom(customer, source);
        UUID subscription = buyInitialBox(customer);
        String path = "/api/v1/subscriptions/" + subscription;
        var change = customer.post(path + "/payment-methods", Map.of("scenario", "RECOVER_ON_RETRY"), "recover-method");
        assertThat(change.statusCode()).isEqualTo(201);
        var method = body(change);
        assertThat(body(customer.post(path + "/payment-methods", Map.of("scenario", "RECOVER_ON_RETRY"), "recover-method")))
            .isEqualTo(method);
        assertThat(body(customer.get(path)).path("paymentMethodId")).isEqualTo(method.path("paymentMethodId"));
        assertThat(db.sql("SELECT count(*) FROM payment_method WHERE subscription_id = ? AND status = 'REVOKED'")
            .param(subscription).query(Integer.class).single()).isEqualTo(1);

        var d0 = makeRenewalDue(subscription);
        String periodPath = path + "/periods/2";
        renewals.processDue(d0, 100);
        var d2 = d0.plusDays(2);
        renewals.processDue(d2.minusSeconds(1), 100);
        var failed = body(customer.get(periodPath));
        assertThat(failed.at("/period/status").asText()).isEqualTo("PAYMENT_FAILED");
        assertThat(failed.at("/attempts/0/autoSlot").asText()).isEqualTo("D0");
        assertThat(failed.at("/attempts/0/status").asText()).isEqualTo("FAILED");
        assertThat(failed.at("/attempts/0/paymentMethodId")).isEqualTo(method.path("paymentMethodId"));
        assertThat(failed.path("attempts")).hasSize(1);
        assertThat(failed.path("orderId").isNull()).isTrue();
        assertThat(OffsetDateTime.parse(failed.path("nextActionAt").asText())).isEqualTo(d2);
        UUID period = UUID.fromString(failed.at("/period/periodId").asText());
        assertThat(db.sql("SELECT count(*) FROM stock_reservation WHERE period_id = ? AND status = 'HELD'")
            .param(period).query(Integer.class).single()).isEqualTo(1);

        CompletableFuture.allOf(
            CompletableFuture.runAsync(() -> renewals.processDue(d2, 100)),
            CompletableFuture.runAsync(() -> renewals.processDue(d2, 100))).join();
        renewals.processDue(d2.plusSeconds(1), 100);
        var paidResponse = customer.get(periodPath);
        assertThat(paidResponse.statusCode()).isEqualTo(200);
        var paid = body(paidResponse);
        assertThat(paid.at("/period/status").asText()).isEqualTo("PAID");
        assertThat(paid.path("attempts")).hasSize(2);
        assertThat(paid.at("/attempts/1/autoSlot").asText()).isEqualTo("D2");
        assertThat(paid.at("/attempts/1/status").asText()).isEqualTo("SUCCEEDED");
        assertThat(paid.path("appliedAttemptId")).isEqualTo(paid.at("/attempts/1/attemptId"));
        assertThat(paid.at("/price/totalVnd").asLong()).isEqualTo(260_000);
        assertThat(paid.at("/price/addonsVnd").asLong()).isZero();
        assertThat(paid.at("/price/discountVnd").asLong()).isZero();
        assertThat(paid.path("nextActionAt").isNull()).isTrue();
        var order = UUID.fromString(paid.path("orderId").asText());
        for (String table : java.util.List.of("period_payment", "delivery_order")) {
            assertThat(db.sql("SELECT count(*) FROM " + table + " WHERE period_id = ?")
                .param(period).query(Integer.class).single()).isEqualTo(1);
        }
        assertThat(db.sql("SELECT count(*) FROM invoice_document WHERE order_id = ?").param(order).query(Integer.class).single()).isEqualTo(1);
        assertThat(db.sql("SELECT count(*) FROM outbox_event WHERE dedupe_key = ?")
            .param("order-confirmed:" + order).query(Integer.class).single()).isEqualTo(1);
        assertThat(db.sql("SELECT count(*) FROM web_event WHERE order_id = ? AND event_type = 'renewal_paid'")
            .param(order).query(Integer.class).single()).isEqualTo(1);
        var paged = body(customer.get(path + "/periods?size=1"));
        assertThat(paged.at("/items/0/orderId")).isEqualTo(paid.path("orderId"));
        assertThat(paged.path("hasNext").asBoolean()).isTrue();
        assertThat(customer.get("/api/v1/orders/" + order + "/invoice.pdf").statusCode()).isEqualTo(200);
        assertThat(signedInCustomer().get(periodPath).statusCode()).isEqualTo(404);

        var admin = signedInUser("ADMIN");
        String report = "/api/v1/admin/dashboard";
        String filters = "?from=" + d0.toLocalDate() + "&to=" + d2.toLocalDate() + "&source=" + source;
        assertThat(new Browser().get(report + "/renewals" + filters).statusCode()).isEqualTo(401);
        assertThat(customer.get(report + "/renewals" + filters).statusCode()).isEqualTo(403);
        var metric = expectOk(admin, report + "/renewals" + filters);
        assertThat(metric.path("paidCount").asLong()).isEqualTo(1);
        assertThat(metric.path("recoveredCount").asLong()).isEqualTo(1);
        assertThat(metric.path("failedAttempts").asLong()).isEqualTo(1);
        assertThat(metric.path("totalVnd").asLong()).isEqualTo(260_000);
        String segment = filters + "&segmentType=RENEWAL_RECOVERED";
        var members = expectOk(admin, report + "/drill-down/subscriptions" + segment);
        assertThat(members.path("total").asLong()).isEqualTo(1);
        assertThat(members.at("/items/0/subscriptionId").asText()).isEqualTo(subscription.toString());
        var orders = expectOk(admin, report + "/drill-down/orders" + segment + "&subscriptionId=" + subscription);
        assertThat(orders.path("total").asLong()).isEqualTo(1);
        assertThat(orders.at("/items/0/orderId").asText()).isEqualTo(order.toString());
        assertThat(orders.at("/items/0/sequenceNo").asInt()).isEqualTo(2);
        var finished = expectOk(admin, "/api/v1/admin/subscriptions/" + subscription + "/periods/2");
        assertThat(finished.path("appliedAttemptId")).isEqualTo(paid.path("appliedAttemptId"));
        assertThat(finished.path("orderId").asText()).isEqualTo(order.toString());
        assertThat(finished.path("attempts")).hasSize(2);
        var openedOrder = expectOk(admin, "/api/v1/admin/orders/" + order);
        assertThat(openedOrder.path("orderId").asText()).isEqualTo(order.toString());
        assertThat(openedOrder.path("totalVnd").asLong()).isEqualTo(260_000);
        assertThat(openedOrder.path("items")).hasSize(2);
    }

    @Test
    void dashboardReportsUseTheSameTransitionMembersAndRestrictedDatabaseRole() throws Exception {
        String source = "d1-sankey-" + UUID.randomUUID();
        Browser first = signedInCustomer();
        Browser second = signedInCustomer();
        visitFrom(first, source);
        visitFrom(second, source);
        UUID a = buyInitialBox(first);
        UUID b = buyInitialBox(second);
        UUID coffee = planVersion("hop-ca-phe-dac-san");
        UUID mix = planVersion("hop-mix-ca-phe-tra");
        LocalDate month = LocalDate.now(VnpayGateway.VIETNAM).minusMonths(1).withDayOfMonth(1);
        OffsetDateTime start = month.atTime(9, 0).atZone(VnpayGateway.VIETNAM).toOffsetDateTime();
        for (UUID subscription : java.util.List.of(a, b)) {
            db.sql("UPDATE subscription SET activated_at = ?, plan_version_id = ? WHERE id = ?")
                .params(start, mix, subscription).update();
            db.sql("""
                UPDATE subscription_event SET effective_at = ?, new_plan_version_id = ?
                WHERE subscription_id = ? AND type = 'ACTIVATED'
                """).params(start, coffee, subscription).update();
        }
        transition(a, coffee, mix, start.plusDays(1));
        transition(a, mix, coffee, start.plusDays(2));
        transition(a, coffee, mix, start.plusDays(3));
        transition(b, coffee, mix, start.plusDays(4));

        var admin = signedInUser("ADMIN");
        String root = "/api/v1/admin/dashboard";
        String monthRange = "?from=" + month + "&to=" + month.plusMonths(1).minusDays(1);
        var chart = expectOk(admin, root + "/plan-transitions" + monthRange + "&source=" + source);
        assertThat(chart.at("/links/0/changeCount").asInt()).isEqualTo(3);
        assertThat(chart.at("/links/0/subscriptionCount").asInt()).isEqualTo(2);
        assertThat(chart.at("/links/0/drilldownFilter/fromPlanVersionId").asText()).isEqualTo(coffee.toString());
        String segment = "&segmentType=PLAN_TRANSITION&fromPlanVersionId=" + coffee + "&toPlanVersionId=" + mix
            + "&transitionFrom=" + month + "&transitionTo=" + month.plusMonths(1).minusDays(1) + "&segmentSource=" + source;
        var mrr = expectOk(admin, root + "/mrr" + monthRange + segment);
        assertThat(mrr.at("/0/mrrVnd").asLong()).isEqualTo(520_000);
        assertThat(mrr.at("/0/activeCount").asInt()).isEqualTo(2);
        assertThat(expectOk(admin, root + "/drill-down/subscriptions" + monthRange + segment + "&size=1").path("total").asInt())
            .isEqualTo(2);
        assertThat(expectOk(admin, root + "/drill-down/orders" + monthRange + segment).path("total").asInt()).isZero();
        assertThat(admin.get(root + "/drill-down/orders?segmentType=PLAN_TRANSITION").statusCode()).isEqualTo(422);

        var quiz = first.post("/api/v1/quiz-results", Map.of("quizVersion", 1, "answers",
            Map.of("drink", "COFFEE", "brew", "PHIN", "strength", "MEDIUM", "flavor", "CHOCO")), null);
        assertThat(quiz.statusCode()).isEqualTo(201);
        var funnel = expectOk(admin, root + "/funnel?source=" + source);
        assertThat(funnel.at("/0/quizCount").asInt()).isEqualTo(1);
        assertThat(funnel.at("/0/purchaseCount").asInt()).isEqualTo(2);
        var cohort = expectOk(admin, root + "/cac-ltv?source=" + source);
        assertThat(cohort.at("/0/newCustomers").asInt()).isEqualTo(2);
        assertThat(cohort.at("/0/ltv90Vnd").isNull()).isTrue();
        for (String endpoint : java.util.List.of("/options", "/inventory", "/alerts", "/churn?groupBy=CYCLE", "/churn?groupBy=PAID_PERIOD")) {
            expectOk(admin, root + endpoint);
        }
        var reportDb = reports.client();
        assertThat(reportDb.sql("SELECT current_user").query(String.class).single()).isEqualTo("d1_report");
        assertThat(reportDb.sql("SELECT has_table_privilege(current_user, 'app_user', 'SELECT')").query(Boolean.class).single()).isFalse();
        assertThat(reportDb.sql("SELECT has_table_privilege(current_user, 'reporting.v_dashboard_orders', 'UPDATE')")
            .query(Boolean.class).single()).isFalse();
    }

    private JsonNode expectOk(Browser browser, String path) throws Exception {
        var response = browser.get(path);
        assertThat(response.statusCode()).as(path).isEqualTo(200);
        return body(response);
    }

    private void visitFrom(Browser browser, String source) throws Exception {
        assertThat(browser.post("/api/v1/events", Map.of("eventId", UUID.randomUUID(), "eventType", "page_view",
            "deviceType", "DESKTOP", "path", "/", "utmSource", source, "utmMedium", "test", "utmCampaign", "d1"), null)
            .statusCode()).isEqualTo(204);
    }

    private UUID planVersion(String slug) {
        return db.sql("""
            SELECT pv.id FROM plan_version pv JOIN plan p ON p.id = pv.plan_id WHERE p.slug = ? AND pv.cycle = 'MONTHLY'
            """).param(slug).query(UUID.class).single();
    }

    private void transition(UUID sub, UUID previous, UUID next, OffsetDateTime at) {
        db.sql("""
            INSERT INTO subscription_event (subscription_id, type, phase, effective_at, old_plan_version_id,
                new_plan_version_id, status_before, status_after)
            VALUES (?, 'PLAN_CHANGED', 'APPLIED', ?, ?, ?, 'ACTIVE', 'ACTIVE')
            """).params(sub, at, previous, next).update();
    }

    @Test
    void finalDeclineReleasesStockAndManualRequestQueuesForQuartz() throws Exception {
        Browser customer = signedInCustomer();
        UUID subscription = buyInitialBox(customer);
        String path = "/api/v1/subscriptions/" + subscription;
        assertThat(customer.post(path + "/payment-methods", Map.of("scenario", "DECLINE"), "decline-method").statusCode())
            .isEqualTo(201);
        var d0 = makeRenewalDue(subscription);
        renewals.processDue(d0, 100);
        renewals.processDue(d0.plusDays(2), 100);
        var d5 = d0.plusDays(5);
        renewals.processDue(d5, 100);

        String periodPath = path + "/periods/2";
        var overdue = body(customer.get(periodPath));
        assertThat(overdue.at("/period/status").asText()).isEqualTo("PAST_DUE");
        assertThat(overdue.path("attempts")).hasSize(3);
        assertThat(OffsetDateTime.parse(overdue.path("pastDueUntil").asText())).isEqualTo(d5.plusDays(7));
        UUID period = UUID.fromString(overdue.at("/period/periodId").asText());
        assertThat(db.sql("SELECT status FROM stock_reservation WHERE period_id = ?")
            .param(period).query(String.class).single()).isEqualTo("RELEASED");
        assertThat(customer.post(path + "/payment-methods", Map.of("scenario", "SUCCESS"), "working-method").statusCode())
            .isEqualTo(201);
        assertThat(customer.post(periodPath + "/retry", null, "manual-payment").statusCode()).isEqualTo(202);
        var queued = body(customer.get(periodPath));
        assertThat(queued.path("nextActionType").asText()).isEqualTo("MANUAL");
        assertThat(queued.path("attempts")).hasSize(3);
        renewals.processDue(d5.plusSeconds(1), 100);
        var paid = body(customer.get(periodPath));
        assertThat(paid.at("/period/status").asText()).isEqualTo("PAID");
        assertThat(paid.path("attempts")).hasSize(4);
        assertThat(paid.at("/attempts/3/trigger").asText()).isEqualTo("MANUAL");
        assertThat(body(customer.get(path)).path("status").asText()).isEqualTo("ACTIVE");
        assertThat(body(customer.post(periodPath + "/retry", null, "already-paid")).path("code").asText())
            .isEqualTo("PERIOD_ALREADY_PAID");
    }

    @Test
    void monthlyCalendarRetainsTheOriginalAnchorAfterFebruary() {
        var january = LocalDate.of(2028, 1, 31);
        var february = RenewalSettings.nextDelivery(january, january, "MONTHLY");
        assertThat(february).isEqualTo(LocalDate.of(2028, 2, 29));
        var march = RenewalSettings.nextDelivery(february, january, "MONTHLY");
        assertThat(march).isEqualTo(LocalDate.of(2028, 3, 31));
        assertThat(RenewalSettings.cutoff(march)).isEqualTo(OffsetDateTime.parse("2028-03-29T09:00:00+07:00"));
    }

    private UUID buyInitialBox(Browser customer) throws Exception {
        var checkout = body(customer.post("/api/v1/checkouts", prepareCheckout(customer), "initial-checkout"));
        String id = checkout.path("checkoutId").asText();
        var payment = body(customer.post("/api/v1/checkouts/" + id + "/payments/vnpay", null, "initial-payment"));
        assertThat(body(customer.get(ipnPath(payment.path("txnRef").asText(), 18_500_000, true))).path("RspCode").asText())
            .isEqualTo("00");
        return UUID.fromString(checkout.path("subscriptionId").asText());
    }

    private OffsetDateTime makeRenewalDue(UUID subscription) {
        var now = OffsetDateTime.now(VnpayGateway.VIETNAM).truncatedTo(ChronoUnit.SECONDS);
        db.sql("UPDATE subscription SET next_cutoff_at = ? WHERE id = ?").params(now.minusSeconds(1), subscription).update();
        return now;
    }

    private Browser signedInCustomer() throws Exception {
        return signedInUser("CUSTOMER");
    }

    private Browser signedInUser(String role) throws Exception {
        var customer = new Browser();
        var credentials = Map.of("email", "d1-" + UUID.randomUUID() + "@example.test", "password", "D1-test-only-12345");
        var registration = new java.util.LinkedHashMap<>(credentials);
        registration.put("displayName", "Khách D1");
        assertThat(customer.post("/api/v1/auth/register", registration, null).statusCode()).isEqualTo(200);
        if (role.equals("ADMIN")) db.sql("UPDATE app_user SET role = 'ADMIN' WHERE email_normalized = ?")
            .param(credentials.get("email")).update();
        assertThat(customer.post("/api/v1/auth/login", credentials, null).statusCode()).isEqualTo(200);
        return customer;
    }

    private Map<String, Object> prepareCheckout(Browser customer) throws Exception {
        var input = Map.of("recipientName", "Khách D1", "phone", "0909000101", "addressLine", "123 Lê Lợi, Quận 1");
        var address = customer.post("/api/v1/addresses", input, null);
        assertThat(address.statusCode()).isEqualTo(201);
        UUID planVersion = db.sql("""
            SELECT pv.id FROM plan_version pv JOIN plan p ON p.id = pv.plan_id WHERE p.slug = 'hop-ca-phe-dac-san' AND pv.cycle = 'BIWEEKLY'
            """).query(UUID.class).single();
        UUID addon = db.sql("SELECT id FROM catalog_sku WHERE code = 'AC-01'").query(UUID.class).single();
        return Map.of("planVersionId", planVersion, "addressId", body(address).path("addressId").asText(),
            "consentToSimulatedRenewal", true, "preferences", Map.of("roastLevel", "Vừa", "brewMethod", "Phin truyền thống"),
            "addons", java.util.List.of(Map.of("skuId", addon, "quantity", 1)));
    }

    private void expire(String checkoutId) {
        db.sql("UPDATE checkout_session SET expires_at = now() - interval '1 second' WHERE id = ?")
            .param(UUID.fromString(checkoutId)).update();
    }

    private UUID intent(String checkoutId) {
        return db.sql("SELECT checkout_intent_id FROM checkout_session WHERE id = ?").param(UUID.fromString(checkoutId))
            .query(UUID.class).single();
    }

    private String reservationState(String checkoutId) {
        return db.sql("""
            SELECT r.status FROM stock_reservation r JOIN checkout_session c ON c.period_id = r.period_id WHERE c.id = ?
            """).param(UUID.fromString(checkoutId)).query(String.class).single();
    }

    private static String ipnPath(String ref, long amount, boolean validSignature) {
        var fields = new TreeMap<>(Map.of("vnp_TmnCode", "D1TEST01", "vnp_TxnRef", ref, "vnp_Amount", Long.toString(amount),
            "vnp_ResponseCode", "00", "vnp_TransactionStatus", "00", "vnp_TransactionNo", "123456789"));
        String query = fields.entrySet().stream().map(entry -> entry.getKey() + "=" + URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8))
            .collect(Collectors.joining("&"));
        String signature = VnpayGateway.hmac(validSignature ? "checkout-test-fixture-only" : "different-test-fixture", query);
        return "/api/payments/vnpay/ipn?" + query + "&vnp_SecureHash=" + signature;
    }

    private JsonNode body(HttpResponse<byte[]> response) throws Exception {
        return json.readTree(response.body());
    }

    private final class Browser {
        private final HttpClient client = HttpClient.newBuilder().cookieHandler(new CookieManager()).build();

        HttpResponse<byte[]> get(String path) throws Exception {
            return getAsync(path).get();
        }

        CompletableFuture<HttpResponse<byte[]>> getAsync(String path) {
            return client.sendAsync(HttpRequest.newBuilder(uri(path)).GET().build(), HttpResponse.BodyHandlers.ofByteArray());
        }

        HttpResponse<byte[]> post(String path, Object payload, String key) throws Exception {
            var csrf = body(get("/api/v1/auth/csrf"));
            var request = HttpRequest.newBuilder(uri(path)).header(csrf.path("headerName").asText(), csrf.path("token").asText());
            if (key != null) request.header("Idempotency-Key", key);
            var content = payload == null ? HttpRequest.BodyPublishers.noBody()
                : HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload));
            if (payload != null) request.header("Content-Type", "application/json");
            return client.send(request.POST(content).build(), HttpResponse.BodyHandlers.ofByteArray());
        }

        private URI uri(String path) {
            return URI.create("http://127.0.0.1:" + port + path);
        }
    }
}
