package vn.roastleaf.d1;

import com.fasterxml.jackson.annotation.JsonUnwrapped;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
class AdminHistoryController {
    record Subscription(UUID subscriptionId, UUID planId, String planName, String cycle, String status, OffsetDateTime activatedAt,
                        LocalDate nextDeliveryOn, OffsetDateTime nextCutoffAt, OffsetDateTime pausedUntil,
                        OffsetDateTime cancelRequestedAt, OffsetDateTime cancelledAt, long paidPeriodCount, OffsetDateTime segmentAt) {}
    record Period(UUID periodId, int sequenceNo, String kind, String status, LocalDate scheduledDeliveryOn, String skipReason,
                  long totalVnd, UUID orderId, String orderNo) {}
    record Attempt(UUID attemptId, int attemptNo, String trigger, String autoSlot, OffsetDateTime startedAt,
                   long expectedAmountVnd, String status, String reviewState, String failureCode) {}
    record PeriodData(UUID periodId, String planName, String cycle, String status, long boxVnd, long addonsVnd, long shippingVnd,
                      long discountVnd, long totalVnd, OffsetDateTime d0At, OffsetDateTime nextActionAt, OffsetDateTime pastDueUntil,
                      UUID appliedAttemptId, UUID orderId) {}
    record PeriodDetail(@JsonUnwrapped PeriodData period, List<Attempt> attempts, String noOrderReason) {}
    record Order(UUID orderId, String orderNo, UUID subscriptionId, UUID periodId, int sequenceNo, String kind, OffsetDateTime appliedAt,
                 long totalVnd, String status, boolean recovered) {}
    record OrderData(UUID orderId, String orderNo, UUID subscriptionId, UUID periodId, int sequenceNo, OffsetDateTime appliedAt,
                     long totalVnd, long boxVnd, long addonsVnd, long shippingVnd, long discountVnd, String status,
                     LocalDate promisedDeliveryOn, OffsetDateTime deliveredAt, String planName, String cycle, String documentNo) {}
    record OrderItem(String name, String kind, int quantity, Integer weightGrams, long unitPriceVnd) {}
    record OrderDetail(@JsonUnwrapped OrderData order, List<OrderItem> items) {}

    private final JdbcClient db;
    private final Clock clock;

    AdminHistoryController(ReportingDatabase reports, Clock clock) {
        db = reports.client();
        this.clock = clock;
    }

    @GetMapping("/dashboard/drill-down/subscriptions")
    ReportPage<Subscription> subscriptionDrillDown(@ModelAttribute ReportFilter filter,
        @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "15") int size) {
        return ReportPage.query(db, segment(filter) + " SELECT s.*, m.segment_at", """
            FROM reporting.v_dashboard_subscriptions s JOIN members m USING (subscription_id)
            WHERE (CAST(:subscription AS uuid) IS NULL OR s.subscription_id = :subscription)
            """, " ORDER BY m.segment_at DESC NULLS LAST, s.subscription_id", filter.bindings(clock), page, size, Subscription.class);
    }

    @GetMapping("/dashboard/drill-down/orders")
    ReportPage<Order> orderDrillDown(@ModelAttribute ReportFilter filter,
        @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "15") int size) {
        String scope = filter.segmentType() == null || filter.segmentType() == ReportFilter.Segment.RENEWAL_PAID
            || filter.segmentType() == ReportFilter.Segment.RENEWAL_RECOVERED ? ReportFilter.scope("o") : "";
        return ReportPage.query(db, segment(filter) + " SELECT o.*", """
            FROM reporting.v_dashboard_orders o CROSS JOIN bounds b
            WHERE o.applied_at >= b.start_at AND o.applied_at < b.end_at
              AND (CAST(:subscription AS uuid) IS NULL OR o.subscription_id = :subscription)
            """ + (filter.segmentType() == null ? "" : " AND EXISTS (SELECT 1 FROM members m WHERE m.subscription_id = o.subscription_id) ")
            + ReportQueries.renewalOrders(filter.segmentType()) + scope, " ORDER BY o.applied_at DESC, o.order_id",
            filter.bindings(clock), page, size, Order.class);
    }

    @GetMapping("/subscriptions")
    ReportPage<Subscription> subscriptions(@ModelAttribute ReportFilter filter, @RequestParam(required = false) String status,
        @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "15") int size) {
        var params = new LinkedHashMap<String, Object>(filter.bindings(clock));
        params.put("status", status);
        return ReportPage.query(db, "SELECT s.*, NULL::timestamptz AS segment_at", """
            FROM reporting.v_dashboard_subscriptions s
            WHERE (CAST(:subscription AS uuid) IS NULL OR s.subscription_id = :subscription)
              AND CASE WHEN CAST(:status AS text) IS NULL THEN s.activated_at IS NOT NULL ELSE s.status = :status END
            """ + ReportFilter.scope("s"), " ORDER BY s.activated_at DESC NULLS LAST, s.subscription_id",
            params, page, size, Subscription.class);
    }

    @GetMapping("/subscriptions/{id}")
    Subscription subscription(@PathVariable UUID id) {
        return db.sql("""
            SELECT s.*, NULL::timestamptz AS segment_at FROM reporting.v_dashboard_subscriptions s WHERE s.subscription_id = ?
            """).param(id).query(Subscription.class).optional().orElseThrow(ApiException::notFound);
    }

    @GetMapping("/subscriptions/{id}/periods")
    ReportPage<Period> periods(@PathVariable UUID id, @RequestParam(defaultValue = "0") int page,
                               @RequestParam(defaultValue = "10") int size) {
        subscription(id);
        return ReportPage.query(db, "SELECT p.*", "FROM reporting.v_subscription_periods p WHERE p.subscription_id = :id",
            " ORDER BY p.sequence_no DESC", java.util.Map.of("id", id), page, size, Period.class);
    }

    @GetMapping("/subscriptions/{id}/periods/{sequence}")
    PeriodDetail period(@PathVariable UUID id, @PathVariable int sequence) {
        var period = db.sql("SELECT * FROM reporting.v_subscription_periods WHERE subscription_id = ? AND sequence_no = ?")
            .params(id, sequence).query(PeriodData.class).optional().orElseThrow(ApiException::notFound);
        var attempts = db.sql("SELECT * FROM reporting.v_payment_attempts WHERE period_id = ? ORDER BY attempt_no")
            .param(period.periodId()).query(Attempt.class).list();
        String reason = period.orderId() == null ? period.status() : null;
        return new PeriodDetail(period, attempts, reason);
    }

    @GetMapping("/orders")
    ReportPage<Order> orders(@ModelAttribute ReportFilter filter, @RequestParam(required = false) String orderNo,
        @RequestParam(required = false) String status, @RequestParam(defaultValue = "0") int page,
        @RequestParam(defaultValue = "15") int size) {
        var params = new LinkedHashMap<String, Object>(filter.bindings(clock));
        params.put("orderNo", orderNo);
        params.put("status", status);
        params.put("hasStart", filter.from() != null);
        params.put("hasEnd", filter.to() != null);
        return ReportPage.query(db, ReportQueries.BOUNDS + " SELECT o.*", """
            FROM reporting.v_dashboard_orders o CROSS JOIN bounds b
            WHERE (NOT :hasStart OR o.applied_at >= b.start_at) AND (NOT :hasEnd OR o.applied_at < b.end_at)
              AND (CAST(:subscription AS uuid) IS NULL OR o.subscription_id = :subscription)
              AND (CAST(:orderNo AS text) IS NULL OR o.order_no = :orderNo)
              AND (CAST(:status AS text) IS NULL OR o.status = :status)
            """ + ReportFilter.scope("o"), " ORDER BY o.applied_at DESC, o.order_id", params, page, size, Order.class);
    }

    @GetMapping("/orders/{id}")
    OrderDetail order(@PathVariable UUID id) {
        var order = db.sql("SELECT * FROM reporting.v_dashboard_orders WHERE order_id = ?")
            .param(id).query(OrderData.class).optional().orElseThrow(ApiException::notFound);
        var items = db.sql("SELECT * FROM reporting.v_order_items WHERE order_id = ? ORDER BY kind, name, sku_id")
            .param(id).query(OrderItem.class).list();
        return new OrderDetail(order, items);
    }

    private String segment(ReportFilter filter) {
        return ReportQueries.BOUNDS + (filter.segmentType() == ReportFilter.Segment.CHURN_COHORT ? ReportQueries.OBSERVATIONS : "")
            + ", members AS (" + ReportQueries.membership(filter.segmentType()) + ") ";
    }
}
