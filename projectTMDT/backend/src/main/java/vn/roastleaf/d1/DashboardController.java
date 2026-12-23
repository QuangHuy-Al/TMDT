package vn.roastleaf.d1;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/dashboard")
class DashboardController {
    record Renewal(long paidCount, long recoveredCount, long failedAttempts, long totalVnd) {}
    record MonthlyMrr(LocalDate month, LocalDate asOf, long mrrVnd, long activeCount) {}
    record Churn(String cycle, Integer paidPeriodNo, LocalDate month, long eligibleCount, long voluntaryCount,
                 long involuntaryCount, BigDecimal churnRate, long pendingCount, long pausedCount, LocalDate asOf) {}
    enum ChurnGroup { CYCLE, PAID_PERIOD }
    record TransitionRow(UUID fromPlanVersionId, UUID toPlanVersionId, String fromLabel, String toLabel,
                         long changeCount, long subscriptionCount) {}
    record TransitionFilter(String segmentType, UUID fromPlanVersionId, UUID toPlanVersionId, LocalDate transitionFrom,
                            LocalDate transitionTo, ReportFilter.Cycle segmentCycle, UUID segmentPlanId, String segmentSource) {}
    record Transition(long changeCount, long subscriptionCount, TransitionFilter drilldownFilter) {}
    record Node(UUID planVersionId, String label) {}
    record Sankey(List<Node> nodes, List<Transition> links) {}
    record Funnel(String source, String medium, String campaign, String device, long landingCount, long quizCount,
                  long cartCount, long checkoutCount, long purchaseCount) {}
    record Cohort(LocalDate month, String source, String medium, String campaign, Long costVnd, long newCustomers,
                  BigDecimal cacVnd, BigDecimal ltv90Vnd, BigDecimal shipping90Vnd, long cacSampleSize, long ltvSampleSize,
                  boolean observationComplete) {}
    record Sku(String code, String name, int availableQty, long issuedQty) {}
    record Stock(List<Sku> items, long waitingPeriods) {}
    record Alert(String alertId, String kind, OffsetDateTime occurredAt, long eventCount, UUID subscriptionId, UUID orderId,
                 Integer sequenceNo, String reasonCode) {}
    record PlanChoice(UUID planId, String name) {}
    record Options(List<PlanChoice> plans, List<String> sources) {}

    private final JdbcClient db;
    private final Clock clock;

    DashboardController(ReportingDatabase reports, Clock clock) {
        this.db = reports.client();
        this.clock = clock;
    }

    @GetMapping("/options")
    Options options() {
        return new Options(db.sql("SELECT plan_id, name FROM reporting.v_report_plans ORDER BY name").query(PlanChoice.class).list(),
            db.sql("""
                SELECT source FROM reporting.v_dashboard_subscriptions WHERE activated_at IS NOT NULL
                UNION SELECT source FROM reporting.v_traffic_funnel WHERE source IS NOT NULL
                UNION SELECT source FROM reporting.v_campaign_spend ORDER BY source
                """).query(String.class).list());
    }

    @GetMapping("/renewals")
    Renewal renewals(@ModelAttribute ReportFilter filter) {
        return db.sql(ReportQueries.BOUNDS + """
            , paid AS (
                SELECT count(*) AS paid_count, count(*) FILTER (WHERE o.recovered) AS recovered_count,
                       COALESCE(sum(o.total_vnd), 0) AS total_vnd
                FROM reporting.v_dashboard_orders o CROSS JOIN bounds b
                WHERE o.kind = 'RENEWAL' AND o.applied_at >= b.start_at AND o.applied_at < b.end_at
            """ + ReportFilter.scope("o") + """
            ), failed AS (
                SELECT count(*) AS failed_attempts FROM reporting.v_payment_attempts a CROSS JOIN bounds b
                WHERE a.kind = 'RENEWAL' AND a.status = 'FAILED' AND a.started_at >= b.start_at AND a.started_at < b.end_at
            """ + ReportFilter.scope("a") + """
            ) SELECT paid.*, failed.* FROM paid CROSS JOIN failed
            """).params(filter.bindings(clock)).query(Renewal.class).single();
    }

    @GetMapping("/mrr")
    List<MonthlyMrr> mrr(@ModelAttribute ReportFilter filter) {
        var parameters = filter.bindings(clock);
        boolean byTransition = filter.segmentType() == ReportFilter.Segment.PLAN_TRANSITION;
        var segment = byTransition ? ", members AS (" + ReportQueries.TRANSITION_MEMBERS + ") " : "";
        var memberCheck = byTransition ? " AND EXISTS (SELECT 1 FROM members m WHERE m.subscription_id = s.subscription_id) " : "";
        return db.sql(ReportQueries.BOUNDS + segment + """
            , months AS (
                SELECT month::date AS month, LEAST((month + interval '1 month - 1 day')::date, b.as_of) AS as_of,
                       LEAST((month + interval '1 month') AT TIME ZONE 'Asia/Ho_Chi_Minh', b.observed_until) AS cutoff
                FROM bounds b CROSS JOIN LATERAL generate_series(
                    date_trunc('month', b.report_from::timestamp), date_trunc('month', b.as_of::timestamp), interval '1 month'
                ) month WHERE b.report_from <= b.as_of
            )
            SELECT m.month, m.as_of, count(s.subscription_id) AS active_count,
                   round(COALESCE(sum(s.recurring_price_vnd * CASE WHEN s.cycle = 'BIWEEKLY' THEN 26.0 / 12 ELSE 1 END), 0)) AS mrr_vnd
            FROM months m LEFT JOIN reporting.v_subscription_state s ON s.status = 'ACTIVE'
               AND s.effective_at < m.cutoff AND (s.until_at IS NULL OR s.until_at >= m.cutoff)
            """ + ReportFilter.scope("s") + memberCheck + " GROUP BY m.month, m.as_of ORDER BY m.month")
            .params(parameters).query(MonthlyMrr.class).list();
    }

    @GetMapping("/churn")
    List<Churn> churn(@ModelAttribute ReportFilter filter, @RequestParam(defaultValue = "PAID_PERIOD") ChurnGroup groupBy) {
        var parameters = filter.bindings(clock);
        if (groupBy == ChurnGroup.PAID_PERIOD) {
            return db.sql(ReportQueries.BOUNDS + ReportQueries.OBSERVATIONS + """
                SELECT NULL::text AS cycle, paid_period_no, NULL::date AS month, as_of,
                       count(*) FILTER (WHERE eligible) AS eligible_count,
                       count(*) FILTER (WHERE NOT eligible) AS pending_count,
                       count(*) FILTER (WHERE paused) AS paused_count,
                       count(*) FILTER (WHERE churned AND cancel_reason IS DISTINCT FROM 'PAYMENT_PAST_DUE') AS voluntary_count,
                       count(*) FILTER (WHERE churned AND cancel_reason = 'PAYMENT_PAST_DUE') AS involuntary_count,
                       count(*) FILTER (WHERE churned)::numeric / NULLIF(count(*) FILTER (WHERE eligible), 0) AS churn_rate
                FROM classified GROUP BY paid_period_no, as_of ORDER BY paid_period_no
                """).params(parameters).query(Churn.class).list();
        }
        return db.sql(ReportQueries.BOUNDS + """
            , months AS (
                SELECT month::date AS month, month AT TIME ZONE 'Asia/Ho_Chi_Minh' AS opened,
                       LEAST((month + interval '1 month - 1 day')::date, b.as_of) AS as_of,
                       LEAST((month + interval '1 month') AT TIME ZONE 'Asia/Ho_Chi_Minh', b.observed_until) AS closed
                FROM bounds b CROSS JOIN LATERAL generate_series(date_trunc('month', b.report_from::timestamp),
                    date_trunc('month', b.as_of::timestamp), interval '1 month') month
                WHERE b.report_from <= b.as_of
            ), members AS (
                SELECT m.month, m.as_of, s.cycle, s.cancel_reason,
                       s.cancelled_at >= m.opened AND s.cancelled_at < m.closed AS churned,
                       COALESCE(end_state.status = 'PAUSED', false) AS paused
                FROM months m JOIN reporting.v_subscription_state s ON s.status = 'ACTIVE' AND s.effective_at <= m.opened
                  AND (s.until_at IS NULL OR s.until_at > m.opened)
                LEFT JOIN reporting.v_subscription_state end_state ON end_state.subscription_id = s.subscription_id
                  AND end_state.effective_at < m.closed AND (end_state.until_at IS NULL OR end_state.until_at >= m.closed)
                WHERE true
            """ + ReportFilter.scope("s") + """
            )
            SELECT cycle, NULL::integer AS paid_period_no, month, as_of, count(*) AS eligible_count, 0 AS pending_count,
                   count(*) FILTER (WHERE paused) AS paused_count,
                   count(*) FILTER (WHERE churned AND cancel_reason IS DISTINCT FROM 'PAYMENT_PAST_DUE') AS voluntary_count,
                   count(*) FILTER (WHERE churned AND cancel_reason = 'PAYMENT_PAST_DUE') AS involuntary_count,
                   count(*) FILTER (WHERE churned)::numeric / NULLIF(count(*), 0) AS churn_rate
            FROM members GROUP BY month, as_of, cycle ORDER BY month, cycle
            """).params(parameters).query(Churn.class).list();
    }

    @GetMapping("/plan-transitions")
    Sankey transitions(@ModelAttribute ReportFilter filter) {
        var params = filter.bindings(clock);
        var rows = db.sql(ReportQueries.BOUNDS + """
            SELECT t.from_plan_version_id, t.to_plan_version_id, t.from_label, t.to_label,
                   count(*) AS change_count, count(DISTINCT t.subscription_id) AS subscription_count
            FROM reporting.v_plan_transitions t CROSS JOIN bounds b WHERE t.effective_at >= b.start_at AND t.effective_at < b.end_at
            """ + ReportFilter.scope("t") + " GROUP BY 1, 2, 3, 4 ORDER BY 5 DESC, 1, 2")
            .params(params).query(TransitionRow.class).list();
        var nodes = new java.util.LinkedHashMap<UUID, Node>();
        for (var row : rows) {
            nodes.putIfAbsent(row.fromPlanVersionId(), new Node(row.fromPlanVersionId(), row.fromLabel()));
            nodes.putIfAbsent(row.toPlanVersionId(), new Node(row.toPlanVersionId(), row.toLabel()));
        }
        return new Sankey(List.copyOf(nodes.values()), rows.stream().map(row -> new Transition(row.changeCount(),
            row.subscriptionCount(), new TransitionFilter("PLAN_TRANSITION", row.fromPlanVersionId(), row.toPlanVersionId(),
                (LocalDate) params.get("from"), (LocalDate) params.get("to"), filter.cycle(), filter.planId(), filter.source()))).toList());
    }

    @GetMapping("/funnel")
    List<Funnel> funnel(@ModelAttribute ReportFilter filter) {
        return db.sql(ReportQueries.BOUNDS + """
            , sessions AS (
                SELECT f.browser_session_id,
                       (array_agg(f.source ORDER BY f.occurred_at) FILTER (WHERE f.device_type IS NOT NULL))[1] AS source,
                       (array_agg(f.medium ORDER BY f.occurred_at) FILTER (WHERE f.device_type IS NOT NULL))[1] AS medium,
                       (array_agg(f.campaign ORDER BY f.occurred_at) FILTER (WHERE f.device_type IS NOT NULL))[1] AS campaign,
                       (array_agg(f.device_type ORDER BY f.occurred_at) FILTER (WHERE f.device_type IS NOT NULL))[1] AS device,
                       bool_or(f.event_type = 'page_view' AND f.path = '/') AS landed,
                       bool_or(f.event_type = 'quiz_completed') AS quiz,
                       bool_or(f.event_type = 'add_to_cart') AS cart,
                       bool_or(f.event_type = 'begin_checkout') AS checkout,
                       bool_or(f.event_type = 'purchase') AS purchased
                FROM reporting.v_traffic_funnel f CROSS JOIN bounds b
                WHERE f.occurred_at >= b.start_at AND f.occurred_at < b.end_at GROUP BY f.browser_session_id
                HAVING bool_or((CAST(:plan AS uuid) IS NULL OR f.plan_id = :plan)
                    AND (CAST(:cycle AS text) IS NULL OR f.cycle = :cycle))
            )
            SELECT COALESCE(source, 'Direct/Unattributed') AS source, medium, campaign, COALESCE(device, 'UNKNOWN') AS device,
                   count(*) FILTER (WHERE landed) AS landing_count, count(*) FILTER (WHERE quiz) AS quiz_count,
                   count(*) FILTER (WHERE cart) AS cart_count, count(*) FILTER (WHERE checkout) AS checkout_count,
                   count(*) FILTER (WHERE purchased) AS purchase_count
            FROM sessions WHERE (CAST(:source AS text) IS NULL OR COALESCE(source, 'Direct/Unattributed') = :source)
              AND (CAST(:device AS text) IS NULL OR COALESCE(device, 'UNKNOWN') = :device)
            GROUP BY 1, 2, 3, 4 ORDER BY 1, 2, 3, 4
            """).params(filter.bindings(clock)).query(Funnel.class).list();
    }

    @GetMapping("/cac-ltv")
    List<Cohort> cohorts(@ModelAttribute ReportFilter filter) {
        return db.sql(ReportQueries.BOUNDS + """
            , customers AS (
                SELECT c.month, c.source, c.medium, c.campaign, c.campaign_id, count(*) AS customers,
                       count(*) FILTER (WHERE c.observation_until <= b.observed_until) AS mature,
                       avg(c.net_vnd) FILTER (WHERE c.observation_until <= b.observed_until) AS ltv,
                       avg(c.shipping_net_vnd) FILTER (WHERE c.observation_until <= b.observed_until) AS shipping
                FROM reporting.v_campaign_cohort c CROSS JOIN bounds b
                WHERE c.acquired_at >= b.start_at AND c.acquired_at < b.end_at
            """ + ReportFilter.scope("c") + """
                GROUP BY 1, 2, 3, 4, 5
            ), costs AS (
                SELECT date_trunc('month', c.spend_on::timestamp)::date AS month, c.source, c.medium, c.campaign, c.campaign_id,
                       sum(c.amount_vnd) AS cost
                FROM reporting.v_campaign_spend c CROSS JOIN bounds b
                WHERE c.spend_on BETWEEN b.report_from AND b.report_to
                  AND (CAST(:source AS text) IS NULL OR c.source = :source)
                GROUP BY 1, 2, 3, 4, 5
            )
            SELECT COALESCE(c.month, s.month) AS month, COALESCE(c.source, s.source) AS source,
                   COALESCE(c.medium, s.medium) AS medium, COALESCE(c.campaign, s.campaign) AS campaign,
                   s.cost AS cost_vnd, COALESCE(c.customers, 0) AS new_customers,
                   CASE WHEN CAST(:plan AS uuid) IS NULL AND CAST(:cycle AS text) IS NULL
                        THEN s.cost / NULLIF(c.customers, 0) END AS cac_vnd,
                   c.ltv AS ltv90_vnd, c.shipping AS shipping90_vnd,
                   CASE WHEN CAST(:plan AS uuid) IS NULL AND CAST(:cycle AS text) IS NULL
                        THEN COALESCE(c.customers, 0) ELSE 0 END AS cac_sample_size,
                   COALESCE(c.mature, 0) AS ltv_sample_size, COALESCE(c.mature > 0, false) AS observation_complete
            FROM customers c FULL JOIN costs s ON s.month = c.month AND s.campaign_id = c.campaign_id
            WHERE c.month IS NOT NULL OR (CAST(:plan AS uuid) IS NULL AND CAST(:cycle AS text) IS NULL)
            ORDER BY 1, 2, 3, 4
            """).params(filter.bindings(clock)).query(Cohort.class).list();
    }

    @GetMapping("/inventory")
    Stock inventory(@ModelAttribute ReportFilter filter) {
        var params = filter.bindings(clock);
        var items = db.sql(ReportQueries.BOUNDS + """
            , demand AS (
                SELECT m.sku_id, sum(m.quantity) AS issued_qty FROM reporting.v_sku_demand m CROSS JOIN bounds b
                WHERE m.created_at >= b.start_at AND m.created_at < b.end_at
            """ + ReportFilter.scope("m") + """
                GROUP BY m.sku_id
            ) SELECT s.code, s.name, s.available_qty, COALESCE(d.issued_qty, 0) AS issued_qty
            FROM reporting.v_sku_stock s LEFT JOIN demand d USING (sku_id) ORDER BY issued_qty DESC, s.code
            """).params(params).query(Sku.class).list();
        long waiting = db.sql("""
            SELECT count(*) FROM reporting.v_subscription_periods p
            JOIN reporting.v_dashboard_subscriptions s USING (subscription_id)
            WHERE p.status = 'WAITING_STOCK'
            """ + ReportFilter.scope("s")).params(params).query(Long.class).single();
        return new Stock(items, waiting);
    }

    @GetMapping("/alerts")
    ReportPage<Alert> alerts(@ModelAttribute ReportFilter filter, @RequestParam(defaultValue = "0") int page,
                             @RequestParam(defaultValue = "8") int size) {
        return ReportPage.query(db, ReportQueries.BOUNDS + " SELECT a.*", """
            FROM reporting.v_security_alerts a CROSS JOIN bounds b WHERE a.occurred_at >= b.start_at AND a.occurred_at < b.end_at
            """, " ORDER BY occurred_at DESC, alert_id", filter.bindings(clock), page, size, Alert.class);
    }
}
