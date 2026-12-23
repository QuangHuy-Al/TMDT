package vn.roastleaf.d1;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/subscriptions")
class SubscriptionController {
    record Subscription(UUID subscriptionId, String planName, String cycle, String status, long recurringBoxVnd,
                        OffsetDateTime cancelRequestedAt, OffsetDateTime cancelledAt, LocalDate nextDeliveryOn,
                        OffsetDateTime nextCutoffAt, UUID paymentMethodId, String paymentMethodStatus, String paymentScenario) {}
    record Summary(UUID periodId, int sequenceNo, String kind, String status, LocalDate scheduledDeliveryOn,
                   OffsetDateTime cutoffAt, String skipReason, long totalVnd, UUID orderId, String orderStatus) {}
    record PeriodPage(List<Summary> items, int page, int size, boolean hasNext) {}
    record Timing(OffsetDateTime d0At, OffsetDateTime nextActionAt, String nextActionType, OffsetDateTime pastDueAt,
                  OffsetDateTime pastDueUntil) {}
    record Totals(long boxVnd, long addonsVnd, long shippingVnd, long discountVnd, long totalVnd) {}
    record Attempt(UUID attemptId, int attemptNo, String trigger, String provider, String autoSlot, OffsetDateTime startedAt,
                   String status, String reviewState, String failureCode, long expectedAmountVnd, UUID paymentMethodId) {}
    record PeriodDetail(Summary period, OffsetDateTime d0At, OffsetDateTime nextActionAt, String nextActionType,
                        OffsetDateTime pastDueAt, OffsetDateTime pastDueUntil, boolean retryAllowed, String retryBlockedReason,
                        List<Attempt> attempts, UUID appliedAttemptId, UUID orderId, String orderNo, String documentNo,
                        LocalDate promisedDeliveryOn, Totals price) {}
    record Order(UUID appliedAttemptId, UUID orderId, String orderNo, String documentNo, LocalDate promisedDeliveryOn) {}
    record ChangeMethod(@NotNull @Pattern(regexp = "SUCCESS|RECOVER_ON_RETRY|DECLINE") String scenario) {}

    private static final String SUBSCRIPTIONS = """
        SELECT s.id AS subscription_id, p.name AS plan_name, pv.cycle, pv.recurring_price_vnd AS recurring_box_vnd,
            CASE WHEN s.cancel_requested_at IS NOT NULL AND s.cancelled_at IS NULL THEN 'CANCEL_REQUESTED'
                 ELSE s.status END AS status,
            s.cancel_requested_at, s.cancelled_at, s.next_delivery_on, s.next_cutoff_at,
            m.id AS payment_method_id, m.status AS payment_method_status, m.scenario AS payment_scenario
        FROM subscription s JOIN plan_version pv ON pv.id = s.plan_version_id JOIN plan p ON p.id = pv.plan_id
        LEFT JOIN payment_method m ON m.id = s.active_payment_method_id
        WHERE s.customer_id = ? AND s.activated_at IS NOT NULL
        """;
    private static final String PERIODS = """
        SELECT p.id AS period_id, p.sequence_no, p.kind, p.status, p.scheduled_delivery_on, p.cutoff_at,
               p.skip_reason, p.total_vnd, o.id AS order_id, o.status AS order_status
        FROM subscription_period p LEFT JOIN delivery_order o ON o.period_id = p.id WHERE p.subscription_id = ?
        """;

    private final JdbcClient db;
    private final RenewalService renewals;

    SubscriptionController(JdbcClient db, RenewalService renewals) {
        this.db = db;
        this.renewals = renewals;
    }

    @GetMapping
    List<Subscription> list(Authentication auth) {
        return db.sql(SUBSCRIPTIONS + " ORDER BY s.activated_at DESC, s.id")
            .param(AuthController.customerId(auth)).query(Subscription.class).list();
    }

    @GetMapping("/{id}")
    Subscription subscription(Authentication auth, @PathVariable UUID id) {
        return db.sql(SUBSCRIPTIONS + " AND s.id = ?").params(AuthController.customerId(auth), id)
            .query(Subscription.class).optional().orElseThrow(ApiException::notFound);
    }

    @GetMapping("/{id}/periods")
    PeriodPage periods(Authentication auth, @PathVariable UUID id, @RequestParam(defaultValue = "0") @Min(0) int page,
                       @RequestParam(defaultValue = "8") @Min(1) @Max(50) int size) {
        subscription(auth, id);
        var items = db.sql(PERIODS + " ORDER BY p.sequence_no DESC LIMIT ? OFFSET ?")
            .params(id, size + 1, (long) page * size).query(Summary.class).list();
        return new PeriodPage(items.stream().limit(size).toList(), page, size, items.size() > size);
    }

    @GetMapping("/{id}/periods/{sequence}")
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    PeriodDetail period(Authentication auth, @PathVariable UUID id, @PathVariable int sequence) {
        var subscription = subscription(auth, id);
        var period = db.sql(PERIODS + " AND p.sequence_no = ?").params(id, sequence)
            .query(Summary.class).optional().orElseThrow(ApiException::notFound);
        UUID periodId = period.periodId();
        var timing = db.sql("""
            SELECT d0_at, next_action_at, next_action_type, past_due_at, past_due_until FROM subscription_period WHERE id = ?
            """).param(periodId).query(Timing.class).single();
        var price = db.sql("""
            SELECT box_vnd, addons_vnd, shipping_vnd, discount_vnd, total_vnd FROM subscription_period WHERE id = ?
            """).param(periodId).query(Totals.class).single();
        var attempts = db.sql("""
            SELECT id AS attempt_id, attempt_no, trigger, provider, auto_slot, COALESCE(started_at, created_at) AS started_at,
                   status, review_state, failure_code, expected_amount_vnd, payment_method_id
            FROM payment_attempt WHERE period_id = ? ORDER BY attempt_no
            """).param(periodId).query(Attempt.class).list();
        var order = db.sql("""
            SELECT pp.attempt_id AS applied_attempt_id, o.id AS order_id, o.order_no, d.document_no, o.promised_delivery_on
            FROM period_payment pp JOIN delivery_order o ON o.period_id = pp.period_id
            JOIN invoice_document d ON d.order_id = o.id WHERE pp.period_id = ?
            """).param(periodId).query(Order.class).optional().orElse(new Order(null, null, null, null, null));
        String blocked = renewals.retryBlockedReason(periodId, period.status(), timing.pastDueUntil(),
            "CANCEL_REQUESTED".equals(subscription.status()), timing.nextActionType());
        return new PeriodDetail(period, timing.d0At(), timing.nextActionAt(), timing.nextActionType(), timing.pastDueAt(),
            timing.pastDueUntil(), blocked == null, blocked, attempts, order.appliedAttemptId(), order.orderId(), order.orderNo(),
            order.documentNo(), order.promisedDeliveryOn(), price);
    }

    @PostMapping("/{id}/payment-methods")
    @ResponseStatus(HttpStatus.CREATED)
    RenewalService.MethodChanged changeMethod(Authentication auth, @PathVariable UUID id,
                                              @RequestHeader("Idempotency-Key") String key, @Valid @RequestBody ChangeMethod input) {
        return renewals.changeMethod(AuthController.customerId(auth), id, input.scenario(), key);
    }

    @PostMapping("/{id}/periods/{sequence}/retry")
    @ResponseStatus(HttpStatus.ACCEPTED)
    RenewalService.RetryQueued retry(Authentication auth, @PathVariable UUID id, @PathVariable int sequence,
                                    @RequestHeader("Idempotency-Key") String key) {
        return renewals.retry(AuthController.customerId(auth), id, sequence, key);
    }
}
