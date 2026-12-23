package vn.roastleaf.d1;

final class ReportQueries {
    private ReportQueries() {}

    static final String BOUNDS = "WITH bounds AS (" + ReportFilter.DATES + ") ";
    static final String OBSERVATIONS = """
        , observations AS (
          SELECT q.subscription_id, q.paid_period_no, q.cycle, b.as_of,
                 COALESCE(snapshot.status = 'PAUSED', false) AS paused,
                 q.cancelled_at, q.cancel_reason,
                 CASE WHEN q.review_pending_since < b.observed_until
                           OR (q.review_opened_at < b.observed_until AND q.latest_review_resolution >= b.observed_until)
                      THEN NULL
                      WHEN q.d0_at < b.observed_until THEN greatest(q.d0_at + interval '288 hours',
                          CASE WHEN q.past_due_at < b.observed_until THEN q.past_due_until END,
                          CASE WHEN q.latest_review_resolution < b.observed_until THEN q.latest_review_resolution END)
                      WHEN q.cancelled_at < b.observed_until AND q.cancel_reason IS DISTINCT FROM 'PAYMENT_PAST_DUE'
                      THEN q.next_cutoff_at_on_payment + interval '288 hours'
                 END AS eligible_at,
                 q.cancelled_at < b.observed_until AND (q.next_paid_at IS NULL OR q.cancelled_at < q.next_paid_at)
                    AS cancelled_before_next_paid
          FROM reporting.v_period_churn_observation q CROSS JOIN bounds b
          LEFT JOIN LATERAL (
              SELECT status FROM reporting.v_subscription_state s WHERE s.subscription_id = q.subscription_id
                AND s.effective_at < b.observed_until AND (s.until_at IS NULL OR s.until_at >= b.observed_until)
          ) snapshot ON true
          WHERE q.applied_at >= b.start_at AND q.applied_at < b.end_at AND q.applied_at < b.observed_until
        """ + ReportFilter.scope("q") + """
        ), classified AS (
          SELECT o.*, COALESCE(o.eligible_at < b.observed_until, false) AS eligible,
                 COALESCE(o.cancelled_before_next_paid AND o.cancelled_at <= o.eligible_at
                    AND o.eligible_at < b.observed_until, false) AS churned
          FROM observations o CROSS JOIN bounds b
        )
        """;

    static final String TRANSITION_MEMBERS = """
        SELECT DISTINCT ON (t.subscription_id) t.subscription_id, t.effective_at AS segment_at
        FROM reporting.v_plan_transitions t
        WHERE t.from_plan_version_id = :fromPlan AND t.to_plan_version_id = :toPlan
          AND t.effective_at >= :transitionStart AND t.effective_at < :transitionEnd
          AND (CAST(:segmentCycle AS text) IS NULL OR t.cycle = :segmentCycle)
          AND (CAST(:segmentPlan AS uuid) IS NULL OR t.plan_id = :segmentPlan)
          AND (CAST(:segmentSource AS text) IS NULL OR t.source = :segmentSource)
        ORDER BY t.subscription_id, t.effective_at DESC, t.event_id DESC
        """;

    static String membership(ReportFilter.Segment segment) {
        if (segment == null) {
            return """
                SELECT s.subscription_id, s.activated_at AS segment_at FROM reporting.v_dashboard_subscriptions s
                WHERE s.activated_at IS NOT NULL
                """ + ReportFilter.scope("s");
        }
        return switch (segment) {
            case PLAN_TRANSITION -> TRANSITION_MEMBERS;
            case CHURN_COHORT -> """
                SELECT c.subscription_id, CASE WHEN c.churned THEN c.cancelled_at END AS segment_at FROM classified c
                WHERE c.paid_period_no = :paidPeriod
                  AND CASE CAST(:observation AS text)
                    WHEN 'ELIGIBLE' THEN c.eligible
                    WHEN 'VOLUNTARY' THEN c.churned AND c.cancel_reason IS DISTINCT FROM 'PAYMENT_PAST_DUE'
                    WHEN 'INVOLUNTARY' THEN c.churned AND c.cancel_reason = 'PAYMENT_PAST_DUE'
                    WHEN 'PENDING' THEN NOT c.eligible
                    WHEN 'PAUSED' THEN c.paused
                  END
                """;
            case RENEWAL_PAID, RENEWAL_RECOVERED -> """
                SELECT o.subscription_id, max(o.applied_at) AS segment_at
                FROM reporting.v_dashboard_orders o CROSS JOIN bounds b
                WHERE o.applied_at >= b.start_at AND o.applied_at < b.end_at
                """ + renewalOrders(segment) + ReportFilter.scope("o") + " GROUP BY o.subscription_id";
        };
    }

    static String renewalOrders(ReportFilter.Segment segment) {
        if (segment == ReportFilter.Segment.RENEWAL_RECOVERED) return " AND o.kind = 'RENEWAL' AND o.recovered ";
        if (segment == ReportFilter.Segment.RENEWAL_PAID) return " AND o.kind = 'RENEWAL' ";
        return "";
    }
}
