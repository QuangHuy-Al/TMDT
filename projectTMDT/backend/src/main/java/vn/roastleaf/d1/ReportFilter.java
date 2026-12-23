package vn.roastleaf.d1;

import java.time.Clock;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.format.annotation.DateTimeFormat;
import static org.springframework.format.annotation.DateTimeFormat.ISO.DATE;

record ReportFilter(@DateTimeFormat(iso = DATE) LocalDate from, @DateTimeFormat(iso = DATE) LocalDate to,
                    Cycle cycle, UUID planId, String source, Segment segmentType, UUID fromPlanVersionId, UUID toPlanVersionId,
                    @DateTimeFormat(iso = DATE) LocalDate transitionFrom, @DateTimeFormat(iso = DATE) LocalDate transitionTo,
                    Cycle segmentCycle, UUID segmentPlanId, String segmentSource, Integer paidPeriodNo,
                    Observation observation, UUID subscriptionId, String device) {
    enum Cycle { BIWEEKLY, MONTHLY }
    enum Segment { PLAN_TRANSITION, CHURN_COHORT, RENEWAL_PAID, RENEWAL_RECOVERED }
    enum Observation { ELIGIBLE, VOLUNTARY, INVOLUNTARY, PENDING, PAUSED }

    static final String DATES = """
        SELECT CAST(:from AS date) AS report_from, CAST(:to AS date) AS report_to,
               CAST(:asOf AS date) AS as_of, CAST(:from AS timestamp) AT TIME ZONE 'Asia/Ho_Chi_Minh' AS start_at,
               (CAST(:to AS date) + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh' AS end_at,
               LEAST(CAST(:now AS timestamptz),
                   (CAST(:asOf AS date) + 1)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') AS observed_until
        """;

    static String scope(String alias) {
        return """
             AND (CAST(:cycle AS text) IS NULL OR %1$s.cycle = :cycle)
             AND (CAST(:plan AS uuid) IS NULL OR %1$s.plan_id = :plan)
             AND (CAST(:source AS text) IS NULL OR %1$s.source = :source)
            """.formatted(alias);
    }

    Map<String, ?> bindings(Clock clock) {
        var now = clock.instant().atZone(VnpayGateway.VIETNAM);
        var end = to == null ? now.toLocalDate() : to;
        var start = from == null ? end.withDayOfMonth(1) : from;
        if (start.isAfter(end)) throw invalid();
        if (segmentType == Segment.PLAN_TRANSITION && (fromPlanVersionId == null || toPlanVersionId == null
            || transitionFrom == null || transitionTo == null || transitionFrom.isAfter(transitionTo)
            || fromPlanVersionId.equals(toPlanVersionId))) throw invalid();
        if (segmentType == Segment.CHURN_COHORT && (paidPeriodNo == null || paidPeriodNo < 1 || observation == null)) throw invalid();
        if (device != null && !device.equals("MOBILE") && !device.equals("DESKTOP") && !device.equals("UNKNOWN")) throw invalid();
        var values = new LinkedHashMap<String, Object>();
        values.put("from", start);
        values.put("to", end);
        values.put("asOf", end.isBefore(now.toLocalDate()) ? end : now.toLocalDate());
        values.put("now", now.toOffsetDateTime());
        values.put("cycle", cycle == null ? null : cycle.name());
        values.put("plan", planId);
        values.put("source", source);
        values.put("fromPlan", fromPlanVersionId);
        values.put("toPlan", toPlanVersionId);
        values.put("transitionStart", transitionFrom == null ? null : transitionFrom.atStartOfDay(VnpayGateway.VIETNAM).toOffsetDateTime());
        values.put("transitionEnd", transitionTo == null ? null : transitionTo.plusDays(1).atStartOfDay(VnpayGateway.VIETNAM).toOffsetDateTime());
        values.put("segmentCycle", segmentCycle == null ? null : segmentCycle.name());
        values.put("segmentPlan", segmentPlanId);
        values.put("segmentSource", segmentSource);
        values.put("paidPeriod", paidPeriodNo);
        values.put("observation", observation == null ? null : observation.name());
        values.put("subscription", subscriptionId);
        values.put("device", device);
        return values;
    }

    private static ApiException invalid() {
        return ApiException.invalid("INVALID_REPORT_FILTER", "Bộ lọc báo cáo không hợp lệ.");
    }
}
