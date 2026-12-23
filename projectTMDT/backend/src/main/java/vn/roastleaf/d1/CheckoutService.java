package vn.roastleaf.d1;

import static vn.roastleaf.d1.CheckoutModels.*;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class CheckoutService {
    private static final String PROMO = "FIRST_BOX_50";
    private static final String CHECKOUT_QUERY = """
        SELECT c.id, c.period_id, s.id AS subscription_id, s.customer_id, c.checkout_intent_id, c.browser_session_id,
               c.status, c.expires_at, sp.status AS period_status, pv.cycle, sp.scheduled_delivery_on,
               sp.box_vnd, sp.addons_vnd, sp.shipping_vnd, c.promotion_eligible, c.promotion_reason, sp.discount_vnd, sp.total_vnd
        FROM checkout_session c JOIN subscription_period sp ON sp.id = c.period_id
        JOIN subscription s ON s.id = sp.subscription_id JOIN plan_version pv ON pv.id = sp.plan_version_id
        """;
    private static final String ATTEMPT_QUERY = """
        SELECT id, period_id, attempt_no, txn_ref, expected_amount_vnd, status, review_state, redirect_url, provider_txn_no
        FROM payment_attempt
        """;
    private final JdbcClient db;
    private final ObjectMapper json;
    private final VnpayGateway gateway;
    private final Clock clock;
    private final StockReservations stock;
    private final OrderSettlement settlement;
    private final RenewalSettings renewal;

    CheckoutService(JdbcClient db, ObjectMapper json, VnpayGateway gateway, Clock clock,
                    StockReservations stock, OrderSettlement settlement, RenewalSettings renewal) {
        this.db = db;
        this.json = json;
        this.gateway = gateway;
        this.clock = clock;
        this.stock = stock;
        this.settlement = settlement;
        this.renewal = renewal;
    }

    @Transactional
    CheckoutView create(UUID customer, UUID browserSession, String key, CreateCheckout input) {
        lockCustomer(customer);
        return idempotent(customer, "create-checkout", key, input, CheckoutView.class, () -> createNew(customer, browserSession, input));
    }

    private CheckoutView createNew(UUID customer, UUID browserSession, CreateCheckout input) {
        if (!input.consentToSimulatedRenewal()) {
            throw ApiException.invalid("RENEWAL_CONSENT_REQUIRED", "Vui lòng đồng ý liên kết phương thức thanh toán định kỳ mô phỏng.");
        }
        validatePreferences(input.preferences());
        OffsetDateTime now = now();
        UUID checkoutId = UUID.randomUUID();
        UUID intent = checkoutId;
        if (input.replacesCheckoutId() != null) {
            var old = owned(customer, input.replacesCheckoutId());
            rejectIntentConflicts(old.checkoutIntentId(), null);
            if (!old.status().equals("EXPIRED")) {
                throw ApiException.conflict("CHECKOUT_STILL_OPEN", "Phiên checkout cần được giữ đến khi hết hạn.");
            }
            intent = old.checkoutIntentId();
        }
        var plan = db.sql("""
            SELECT pv.id, pv.cycle, pv.recurring_price_vnd, p.slug
            FROM plan_version pv JOIN plan p ON p.id = pv.plan_id
            WHERE pv.id = ? AND pv.active AND p.active
            """).param(input.planVersionId()).query(PlanChoice.class).optional().orElseThrow(ApiException::notFound);
        var address = db.sql(AddressController.ADDRESS_QUERY + " AND id = ?")
            .params(customer, input.addressId()).query(AddressController.Address.class).optional().orElseThrow(ApiException::notFound);

        var promo = db.sql("SELECT state FROM promotion_claim WHERE customer_id = ? AND promotion_code = ?")
            .params(customer, PROMO).query(String.class).optional();
        if (promo.filter("RESERVED"::equals).isPresent()) {
            throw ApiException.conflict("PROMOTION_RESERVED", "Ưu đãi đang được giữ ở phiên checkout khác.");
        }
        boolean eligible = promo.isEmpty();
        long discount = eligible ? plan.recurringPriceVnd() / 2 : 0;
        long shipping = AddressController.fee(address.shippingZoneCode());
        var items = items(plan.id(), input.addons());
        long addons = items.stream().mapToLong(item -> item.quantity() * item.unitPriceVnd()).sum();
        long total = plan.recurringPriceVnd() + addons + shipping - discount;
        var subscription = UUID.randomUUID();
        var period = UUID.randomUUID();
        var expiresAt = now.plusMinutes(15);
        var scheduledDeliveryOn = now.toLocalDate().plusDays(2);
        String preferences = write(input.preferences());
        String addressSnapshot = write(address);

        db.sql("""
            INSERT INTO subscription (id, customer_id, plan_version_id, delivery_address_id, preferences, status)
            VALUES (?, ?, ?, ?, CAST(? AS jsonb), 'PENDING_ACTIVATION')
            """).params(subscription, customer, plan.id(), address.addressId(), preferences).update();
        db.sql("""
            INSERT INTO subscription_period
            (id, subscription_id, sequence_no, kind, status, address_snapshot, preferences_snapshot, plan_version_id,
             scheduled_delivery_on, cutoff_at, box_vnd, addons_vnd, shipping_vnd, discount_vnd, total_vnd)
            VALUES (?, ?, 1, 'INITIAL', 'AWAITING_PAYMENT', CAST(? AS jsonb), CAST(? AS jsonb), ?, ?, ?, ?, ?, ?, ?, ?)
            """).params(period, subscription, addressSnapshot, preferences, plan.id(), scheduledDeliveryOn, now,
                plan.recurringPriceVnd(), addons, shipping, discount, total).update();
        db.sql("""
            INSERT INTO checkout_session
            (id, period_id, checkout_intent_id, replaces_checkout_id, status, expires_at, renewal_consent_at,
             promotion_eligible, promotion_reason, browser_session_id)
            VALUES (?, ?, ?, ?, 'OPEN', ?, ?, ?, ?, ?)
            """).params(checkoutId, period, intent, input.replacesCheckoutId(), expiresAt, now, eligible,
                eligible ? "APPLIED" : "ALREADY_USED", browserSession).update();
        if (eligible) {
            db.sql("""
                INSERT INTO promotion_claim (customer_id, promotion_code, checkout_id, state, reserved_until)
                VALUES (?, ?, ?, 'RESERVED', ?)
                """).params(customer, PROMO, checkoutId, expiresAt).update();
        }
        stock.snapshot(period, items);
        if (!stock.hold(period, expiresAt)) {
            throw ApiException.conflict("OUT_OF_STOCK", "Có sản phẩm trong hộp vừa hết hàng.");
        }
        return view(owned(customer, checkoutId));
    }

    private List<Item> items(UUID planVersionId, List<Addon> addons) {
        var components = db.sql("""
            SELECT s.id AS sku_id, s.code, s.name, 'BOX_COMPONENT' AS kind, s.weight_grams, pc.quantity, 0 AS unit_price_vnd
            FROM plan_component pc JOIN catalog_sku s ON s.id = pc.sku_id WHERE pc.plan_version_id = ? AND s.active
            """).param(planVersionId).query(Item.class).list();
        int configured = db.sql("SELECT count(*) FROM plan_component WHERE plan_version_id = ?")
            .param(planVersionId).query(Integer.class).single();
        if (components.isEmpty() || components.size() != configured) {
            throw ApiException.conflict("OUT_OF_STOCK", "Thành phần hộp hiện không khả dụng.");
        }
        var items = new ArrayList<>(components);
        var seen = new HashSet<UUID>();
        for (var addon : addons) {
            if (!seen.add(addon.skuId())) throw ApiException.invalid("INVALID_ADDON", "Phụ kiện bị lặp trong giỏ hàng.");
            var item = db.sql("""
                SELECT id AS sku_id, code, name, 'ADDON' AS kind, weight_grams, CAST(? AS integer) AS quantity,
                       addon_price_vnd AS unit_price_vnd
                FROM catalog_sku WHERE id = ? AND active AND category = 'ACCESSORY' AND addon_price_vnd IS NOT NULL
                """).params(addon.quantity(), addon.skuId()).query(Item.class).optional()
                .orElseThrow(() -> ApiException.invalid("INVALID_ADDON", "Phụ kiện không mở bán."));
            items.add(item);
        }
        items.sort(Comparator.comparing(Item::code));
        return items;
    }

    private static void validatePreferences(Preferences preferences) {
        if ((preferences.roastLevel() != null && !CatalogController.ROAST_LEVELS.contains(preferences.roastLevel()))
            || (preferences.brewMethod() != null && !CatalogController.BREW_METHODS.contains(preferences.brewMethod()))
            || (preferences.teaStyle() != null && !CatalogController.TEA_STYLES.contains(preferences.teaStyle()))) {
            throw ApiException.invalid("INVALID_PREFERENCES", "Lựa chọn khẩu vị không hợp lệ.");
        }
    }

    CheckoutView get(UUID customer, UUID id) {
        return view(owned(customer, id));
    }

    @Transactional
    PaymentRequest startPayment(UUID customer, UUID id, String key, String ip) {
        lockCustomer(customer);
        return idempotent(customer, "vnpay:" + id, key, id, PaymentRequest.class, () -> {
            var checkout = owned(customer, id);
            rejectIntentConflicts(checkout.checkoutIntentId(), checkout.periodId());
            if (!checkout.status().equals("OPEN") || !checkout.expiresAt().isAfter(now())) {
                throw ApiException.conflict("CHECKOUT_EXPIRED", "Phiên giữ hàng đã hết hạn.");
            }
            var previous = latestAttempt(checkout.periodId());
            if (previous.isPresent() && previous.get().status().equals("PENDING")) {
                var attempt = previous.get();
                return new PaymentRequest(attempt.id(), attempt.txnRef(), attempt.redirectUrl());
            }
            if (previous.filter(attempt -> attempt.status().equals("VERIFYING") || attempt.status().equals("CREATED")).isPresent()) {
                throw ApiException.conflict("PREVIOUS_PAYMENT_UNRESOLVED", "Lần thanh toán trước đang được xác minh.");
            }
            UUID attemptId = UUID.randomUUID();
            String txnRef = attemptId.toString().replace("-", "");
            var createdAt = now();
            String redirect = gateway.paymentUrl(txnRef, checkout.totalVnd(), ip, createdAt, checkout.expiresAt());
            db.sql("""
                INSERT INTO payment_attempt (id, period_id, attempt_no, txn_ref, expected_amount_vnd, status, redirect_url, created_at)
                VALUES (?, ?, ?, ?, ?, 'PENDING', ?, ?)
                """).params(attemptId, checkout.periodId(), previous.map(Attempt::attemptNo).orElse(0) + 1,
                    txnRef, checkout.totalVnd(), redirect, createdAt).update();
            db.sql("UPDATE subscription_period SET status = 'VERIFYING' WHERE id = ?").param(checkout.periodId()).update();
            return new PaymentRequest(attemptId, txnRef, redirect);
        });
    }

    private void rejectIntentConflicts(UUID intent, UUID continuePeriod) {
        if (exists("SELECT EXISTS (SELECT 1 FROM checkout_session WHERE checkout_intent_id = ? AND status = 'COMPLETED')", intent)) {
            throw ApiException.conflict("CHECKOUT_INTENT_COMPLETED", "Bạn đã thanh toán cho lượt mua này.");
        }
        if (hasReview(intent, null)) {
            throw ApiException.conflict("PAYMENT_REVIEW_PENDING", "Khoản thanh toán đang được đối soát.");
        }
        if (exists("""
            SELECT EXISTS (SELECT 1 FROM payment_attempt a JOIN checkout_session c ON c.period_id = a.period_id
            WHERE c.checkout_intent_id = ? AND a.status IN ('CREATED', 'PENDING', 'VERIFYING')
            AND a.period_id IS DISTINCT FROM CAST(? AS uuid))
            """, intent, continuePeriod)) {
            throw ApiException.conflict("PREVIOUS_PAYMENT_UNRESOLVED", "Lần thanh toán trước đang được xác minh.");
        }
    }

    PaymentStatus paymentStatus(UUID customer, String txnRef) {
        var checkout = checkoutForPayment(txnRef).filter(c -> c.customerId().equals(customer)).orElseThrow(ApiException::notFound);
        var attempt = attempt(txnRef).orElseThrow(ApiException::notFound);
        var order = order(checkout.periodId()).orElse(null);
        String status = switch (attempt.status()) {
            case "SUCCEEDED" -> "PENDING".equals(attempt.reviewState()) || order == null ? "NEEDS_REVIEW" : "PAID";
            case "FAILED" -> checkout.status().equals("EXPIRED") ? "EXPIRED" : "FAILED";
            case "VERIFYING" -> "VERIFYING";
            default -> "PENDING";
        };
        boolean paid = status.equals("PAID");
        return new PaymentStatus(txnRef, attempt.status(), status, checkout.totalVnd(), checkout.id(), checkout.subscriptionId(),
            paid ? order.orderId() : null, paid ? order.promisedDeliveryOn() : null,
            paid ? order.documentNo() : null, paid ? order.verificationCode() : null);
    }

    @Transactional
    Map<String, String> receiveIpn(Map<String, String> fields) {
        if (!gateway.validSignature(fields) || !gateway.correctMerchant(fields.get("vnp_TmnCode"))) {
            return reject("97", "INVALID_SIGNATURE_OR_MERCHANT", null);
        }
        String txnRef = fields.getOrDefault("vnp_TxnRef", "");
        var located = checkoutForPayment(txnRef);
        if (located.isEmpty()) return reject("01", "ORDER_NOT_FOUND", null);
        lockCustomer(located.get().customerId());
        var checkout = owned(located.get().customerId(), located.get().id());
        var attempt = attempt(txnRef).orElseThrow();
        if (!Long.toString(Math.multiplyExact(attempt.expectedAmountVnd(), 100)).equals(fields.get("vnp_Amount"))) {
            return reject("04", "INVALID_AMOUNT", attempt.id());
        }
        String code = fields.getOrDefault("vnp_ResponseCode", "");
        String providerStatus = fields.getOrDefault("vnp_TransactionStatus", "");
        String providerTxn = fields.get("vnp_TransactionNo");
        boolean success = "00".equals(code) && "00".equals(providerStatus);
        if (!code.matches("[0-9]{2}") || !providerStatus.matches("[0-9]{2}")
            || (success && (providerTxn == null || !providerTxn.matches("[1-9][0-9]{0,14}")))) {
            return reject("99", "INVALID_PROVIDER_RESULT", attempt.id());
        }
        var receivedAt = now();
        String noticeKey = digest(VnpayGateway.canonical(fields));
        int notice = db.sql("""
            INSERT INTO payment_notice (attempt_id, source, notice_key, received_at, response_code, transaction_status, amount_vnd)
            VALUES (?, 'IPN', ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
            """).params(attempt.id(), noticeKey, receivedAt, code, providerStatus, attempt.expectedAmountVnd()).update();
        if (notice == 0) return response("02", "Order already confirmed");
        if (attempt.status().equals("SUCCEEDED")) {
            if (!success || !java.util.Objects.equals(providerTxn, attempt.providerTxnNo())) {
                audit("VNPAY_IPN_REVIEW", "CONFLICTING_PROVIDER_RESULT", attempt.id());
            }
            return response("02", "Order already confirmed");
        }
        if (checkout.status().equals("OPEN") && !checkout.expiresAt().isAfter(receivedAt)) {
            expire(checkout);
            checkout = owned(checkout.customerId(), checkout.id());
        }
        if (!success) {
            if (attempt.status().equals("FAILED")) return response("02", "Order already confirmed");
            recordNonSuccess(checkout, attempt, code, providerStatus, receivedAt);
            return response("00", "Confirm success");
        }
        String reviewReason = reviewReason(checkout, attempt);
        db.sql("""
            UPDATE payment_attempt SET status = 'SUCCEEDED', provider_txn_no = ?, resolved_at = ?, failure_code = NULL
            WHERE id = ?
            """).params(providerTxn, receivedAt, attempt.id()).update();
        if (reviewReason != null) {
            db.sql("""
                UPDATE payment_attempt SET review_state = 'PENDING', review_opened_at = ?,
                    review_reason = ?, review_version = review_version + 1 WHERE id = ?
                """).params(receivedAt, reviewReason, attempt.id()).update();
            if (order(checkout.periodId()).isEmpty()) {
                db.sql("UPDATE subscription_period SET status = 'NEEDS_REVIEW' WHERE id = ?").param(checkout.periodId()).update();
            }
            audit("VNPAY_IPN_REVIEW", reviewReason, attempt.id());
        } else {
            finalizeOrder(checkout, attempt, receivedAt);
        }
        return response("00", "Confirm success");
    }

    private void recordNonSuccess(Checkout checkout, Attempt attempt, String code, String providerStatus, OffsetDateTime now) {
        boolean failed = providerStatus.equals("02") && !code.equals("00") && !code.equals("07");
        db.sql("UPDATE payment_attempt SET status = ?, failure_code = ?, resolved_at = ? WHERE id = ?")
            .params(failed ? "FAILED" : "VERIFYING", code, failed ? now : null, attempt.id()).update();
        if (checkout.status().equals("OPEN") && !checkout.periodStatus().equals("NEEDS_REVIEW")) {
            db.sql("UPDATE subscription_period SET status = ? WHERE id = ?")
                .params(failed ? "PAYMENT_FAILED" : "VERIFYING", checkout.periodId()).update();
        }
    }

    private String reviewReason(Checkout checkout, Attempt attempt) {
        if (order(checkout.periodId()).isPresent()
            || exists("SELECT EXISTS (SELECT 1 FROM checkout_session WHERE checkout_intent_id = ? AND status = 'COMPLETED')",
                checkout.checkoutIntentId())) return "EXTRA_CAPTURE";
        if (!checkout.status().equals("OPEN")) return "LATE_SUCCESS";
        if (!exists("SELECT EXISTS (SELECT 1 FROM stock_reservation WHERE period_id = ? AND status = 'HELD')", checkout.periodId())) {
            return "STOCK_RELEASED";
        }
        if (attempt.status().equals("FAILED") || hasReview(checkout.checkoutIntentId(), attempt.id())
            || exists("""
                SELECT EXISTS (SELECT 1 FROM payment_attempt a JOIN checkout_session c ON c.period_id = a.period_id
                WHERE c.checkout_intent_id = ? AND a.id <> ? AND a.status IN ('CREATED', 'PENDING', 'VERIFYING'))
                """, checkout.checkoutIntentId(), attempt.id())) return "RESULT_UNKNOWN";
        if (checkout.promotionEligible() && !exists("""
            SELECT EXISTS (SELECT 1 FROM promotion_claim WHERE checkout_id = ? AND state = 'RESERVED')
            """, checkout.id())) return "PROMOTION_RELEASED";
        return null;
    }

    private void finalizeOrder(Checkout checkout, Attempt attempt, OffsetDateTime now) {
        var schedule = schedule(now.toLocalDate().plusDays(2), checkout.cycle());
        var nextCutoff = renewal.firstCutoff(schedule.nextDeliveryOn(), now);
        UUID method = UUID.randomUUID();
        db.sql("""
            INSERT INTO payment_method (id, subscription_id, token_ref, scenario, status, created_at)
            VALUES (?, ?, ?, ?, 'ACTIVE', ?)
            """).params(method, checkout.subscriptionId(), UUID.randomUUID(), renewal.firstScenario(), now).update();
        db.sql("""
            UPDATE subscription SET status = 'ACTIVE', activated_at = ?, anchor_delivery_on = ?,
                next_delivery_on = ?, next_cutoff_at = ?, active_payment_method_id = ? WHERE id = ?
            """).params(now, schedule.firstDeliveryOn(), schedule.nextDeliveryOn(), nextCutoff, method, checkout.subscriptionId()).update();
        db.sql("""
            UPDATE subscription_period SET status = 'PAID', scheduled_delivery_on = ?, next_cutoff_at_on_payment = ? WHERE id = ?
            """).params(schedule.firstDeliveryOn(), nextCutoff, checkout.periodId()).update();
        db.sql("""
            INSERT INTO subscription_event (subscription_id, type, phase, effective_at, new_plan_version_id, status_before, status_after)
            SELECT id, 'ACTIVATED', 'APPLIED', ?, plan_version_id, 'PENDING_ACTIVATION', 'ACTIVE'
            FROM subscription WHERE id = ?
            """).params(now, checkout.subscriptionId()).update();
        db.sql("UPDATE checkout_session SET status = 'COMPLETED' WHERE id = ?").param(checkout.id()).update();
        db.sql("UPDATE promotion_claim SET state = 'REDEEMED', redeemed_at = ? WHERE checkout_id = ? AND state = 'RESERVED'")
            .params(now, checkout.id()).update();
        UUID order = settlement.settle(checkout.periodId(), attempt.id(), checkout.browserSessionId(),
            schedule.firstDeliveryOn(), now, checkout.totalVnd(), false);
        recordAcquisition(checkout.customerId(), order, now);
    }

    private void recordAcquisition(UUID customer, UUID order, OffsetDateTime now) {
        if (exists("SELECT EXISTS (SELECT 1 FROM customer_acquisition WHERE customer_id = ?)", customer)) return;
        record Source(String utmSource, String utmMedium, String utmCampaign) {}
        var source = db.sql("""
            SELECT NULLIF(btrim(e.payload->>'utmSource'), '') AS utm_source,
                   COALESCE(e.payload->>'utmMedium', '') AS utm_medium,
                   COALESCE(e.payload->>'utmCampaign', '') AS utm_campaign
            FROM customer_browser_session s JOIN web_event e ON e.browser_session_id = s.browser_session_id
            WHERE s.customer_id = ? AND e.event_type = 'page_view' ORDER BY e.occurred_at, e.id LIMIT 1
            """).param(customer).query(Source.class).optional();
        UUID campaign = null;
        if (source.isPresent() && source.get().utmSource() != null) {
            var utm = source.get();
            db.sql("""
                INSERT INTO campaign (utm_source, utm_medium, utm_campaign) VALUES (?, ?, ?) ON CONFLICT DO NOTHING
                """).params(utm.utmSource(), utm.utmMedium(), utm.utmCampaign()).update();
            campaign = db.sql("SELECT id FROM campaign WHERE utm_source = ? AND utm_medium = ? AND utm_campaign = ?")
                .params(utm.utmSource(), utm.utmMedium(), utm.utmCampaign()).query(UUID.class).single();
        }
        db.sql("INSERT INTO customer_acquisition (customer_id, campaign_id, first_order_id, acquired_at) VALUES (?, ?, ?, ?)")
            .params(customer, campaign, order, now).update();
    }

    @Transactional
    void expireDue(UUID customer) {
        lockCustomer(customer);
        db.sql(CHECKOUT_QUERY + " WHERE s.customer_id = ? AND c.status = 'OPEN' AND c.expires_at <= ? ORDER BY c.id")
            .params(customer, now()).query(Checkout.class).list().forEach(this::expire);
    }

    List<UUID> dueCustomers() {
        return db.sql("""
            SELECT DISTINCT s.customer_id FROM checkout_session c JOIN subscription_period sp ON sp.id = c.period_id
            JOIN subscription s ON s.id = sp.subscription_id WHERE c.status = 'OPEN' AND c.expires_at <= ?
            ORDER BY s.customer_id LIMIT 100
            """).param(now()).query(UUID.class).list();
    }

    private void expire(Checkout checkout) {
        var at = now();
        db.sql("UPDATE checkout_session SET status = 'EXPIRED', expired_at = ? WHERE id = ?")
            .params(at, checkout.id()).update();
        db.sql("UPDATE subscription SET status = 'ABANDONED', abandoned_at = ? WHERE id = ? AND status = 'PENDING_ACTIVATION'")
            .params(at, checkout.subscriptionId()).update();
        db.sql("UPDATE subscription_period SET status = 'CLOSED' WHERE id = ? AND status <> 'NEEDS_REVIEW'")
            .param(checkout.periodId()).update();
        db.sql("DELETE FROM promotion_claim WHERE checkout_id = ? AND state = 'RESERVED'").param(checkout.id()).update();
        stock.release(checkout.periodId(), at);
    }

    private CheckoutView view(Checkout checkout) {
        var attempt = latestAttempt(checkout.periodId()).map(a -> new PaymentSummary(a.id(), a.txnRef(), a.status(), a.reviewState())).orElse(null);
        var price = new Price(checkout.boxVnd(), checkout.addonsVnd(), checkout.shippingVnd(), checkout.promotionEligible(),
            checkout.promotionReason(), checkout.discountVnd(), checkout.totalVnd(), checkout.boxVnd());
        return new CheckoutView(checkout.id(), checkout.subscriptionId(), checkout.status(), checkout.expiresAt(), checkout.cycle(),
            price, schedule(checkout.scheduledDeliveryOn(), checkout.cycle()), attempt, order(checkout.periodId()).map(OrderRef::orderId).orElse(null));
    }

    static Schedule schedule(LocalDate first, String cycle) {
        LocalDate next = RenewalSettings.nextDelivery(first, first, cycle);
        return new Schedule(first, next, RenewalSettings.cutoff(next));
    }

    private Checkout owned(UUID customer, UUID id) {
        return db.sql(CHECKOUT_QUERY + " WHERE s.customer_id = ? AND c.id = ?")
            .params(customer, id).query(Checkout.class).optional().orElseThrow(ApiException::notFound);
    }

    private Optional<Checkout> checkoutForPayment(String txnRef) {
        return db.sql(CHECKOUT_QUERY + " JOIN payment_attempt a ON a.period_id = sp.id WHERE a.txn_ref = ?")
            .param(txnRef).query(Checkout.class).optional();
    }

    private Optional<Attempt> attempt(String txnRef) {
        return db.sql(ATTEMPT_QUERY + " WHERE txn_ref = ?").param(txnRef).query(Attempt.class).optional();
    }

    private Optional<Attempt> latestAttempt(UUID period) {
        return db.sql(ATTEMPT_QUERY + " WHERE period_id = ? ORDER BY attempt_no DESC LIMIT 1")
            .param(period).query(Attempt.class).optional();
    }

    private Optional<OrderRef> order(UUID period) {
        return db.sql("""
            SELECT o.id AS order_id, o.promised_delivery_on, d.document_no, d.verification_code
            FROM delivery_order o JOIN invoice_document d ON d.order_id = o.id WHERE o.period_id = ?
            """).param(period).query(OrderRef.class).optional();
    }

    private boolean hasReview(UUID intent, UUID excludedAttempt) {
        return exists("""
            SELECT EXISTS (SELECT 1 FROM payment_attempt a JOIN checkout_session c ON c.period_id = a.period_id
            WHERE c.checkout_intent_id = ? AND a.review_state IN ('PENDING', 'REFUND_PENDING')
            AND a.id IS DISTINCT FROM CAST(? AS uuid))
            """, intent, excludedAttempt);
    }

    private void lockCustomer(UUID customer) {
        db.sql("SELECT id FROM app_user WHERE id = ? FOR UPDATE").param(customer).query(UUID.class)
            .optional().orElseThrow(ApiException::notFound);
    }

    private boolean exists(String query, Object... params) {
        return db.sql(query).params(params).query(Boolean.class).single();
    }

    <T> T idempotent(UUID actor, String operation, String key, Object input, Class<T> responseType, Supplier<T> action) {
        if (key == null || !key.matches("[A-Za-z0-9._-]{1,100}")) {
            throw ApiException.invalid("INVALID_IDEMPOTENCY_KEY", "Idempotency-Key không hợp lệ.");
        }
        record StoredResponse(String requestFingerprint, String response) {}
        String fingerprint = digest(write(input));
        var stored = db.sql("""
            SELECT request_fingerprint, response::text AS response FROM api_idempotency
            WHERE actor_id = ? AND operation = ? AND idempotency_key = ?
            """).params(actor, operation, key).query(StoredResponse.class).optional();
        if (stored.isPresent()) {
            if (!stored.get().requestFingerprint().equals(fingerprint)) {
                throw ApiException.conflict("IDEMPOTENCY_CONFLICT", "Idempotency-Key đã được dùng với dữ liệu khác.");
            }
            return read(stored.get().response(), responseType);
        }
        T result = action.get();
        db.sql("""
            INSERT INTO api_idempotency (actor_id, operation, idempotency_key, request_fingerprint, response)
            VALUES (?, ?, ?, ?, CAST(? AS jsonb))
            """).params(actor, operation, key, fingerprint, write(result)).update();
        return result;
    }

    private Map<String, String> reject(String code, String reason, UUID attempt) {
        audit("VNPAY_IPN_REJECTED", reason, attempt);
        return response(code, switch (code) {
            case "97" -> "Invalid signature";
            case "01" -> "Order not found";
            case "04" -> "Invalid amount";
            default -> "Invalid payment result";
        });
    }

    static Map<String, String> response(String code, String message) {
        return Map.of("RspCode", code, "Message", message);
    }

    private void audit(String action, String reason, UUID attempt) {
        db.sql("INSERT INTO audit_log (action, reason_code, attempt_id) VALUES (?, ?, ?)")
            .params(action, reason, attempt).update();
    }

    static String digest(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException error) {
            throw new IllegalStateException(error);
        }
    }

    private OffsetDateTime now() {
        return OffsetDateTime.ofInstant(clock.instant(), VnpayGateway.VIETNAM).truncatedTo(ChronoUnit.SECONDS);
    }

    String write(Object value) {
        try {
            return json.writeValueAsString(value);
        } catch (JsonProcessingException error) {
            throw new IllegalStateException(error);
        }
    }

    <T> T read(String value, Class<T> type) {
        try {
            return json.readValue(value, type);
        } catch (JsonProcessingException error) {
            throw new IllegalStateException(error);
        }
    }
}
