package vn.roastleaf.d1;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("d1.renewal")
record RenewalSettings(boolean demo, Duration scanInterval, Duration stockRecheck, Duration firstCutoffDelay,
                       Duration retryD2, Duration retryD5, Duration pastDueWindow) {
    RenewalSettings {
        if (!positive(scanInterval) || !positive(stockRecheck) || !positive(retryD2)
            || !positive(retryD5) || retryD5.compareTo(retryD2) <= 0 || !positive(pastDueWindow)
            || (demo && !positive(firstCutoffDelay))) {
            throw new IllegalArgumentException("Invalid renewal scheduling durations");
        }
    }

    private static boolean positive(Duration duration) {
        return duration != null && !duration.isNegative() && !duration.isZero();
    }

    String firstScenario() {
        return demo ? "RECOVER_ON_RETRY" : "SUCCESS";
    }

    OffsetDateTime firstCutoff(LocalDate delivery, OffsetDateTime activatedAt) {
        return demo ? activatedAt.plus(firstCutoffDelay) : cutoff(delivery);
    }

    static OffsetDateTime cutoff(LocalDate delivery) {
        return delivery.minusDays(2).atTime(LocalTime.of(9, 0)).atZone(VnpayGateway.VIETNAM).toOffsetDateTime();
    }

    static LocalDate nextDelivery(LocalDate delivery, LocalDate anchor, String cycle) {
        if (cycle.equals("BIWEEKLY")) return delivery.plusDays(14);
        var nextMonth = YearMonth.from(delivery).plusMonths(1);
        return nextMonth.atDay(Math.min(anchor.getDayOfMonth(), nextMonth.lengthOfMonth()));
    }
}
