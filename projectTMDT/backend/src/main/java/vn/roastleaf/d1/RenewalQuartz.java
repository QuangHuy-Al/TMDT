package vn.roastleaf.d1;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import org.quartz.DisallowConcurrentExecution;
import org.quartz.Job;
import org.quartz.JobBuilder;
import org.quartz.JobDetail;
import org.quartz.JobExecutionContext;
import org.quartz.SimpleScheduleBuilder;
import org.quartz.Trigger;
import org.quartz.TriggerBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
class RenewalQuartz {
    @Bean
    JobDetail renewalJob() {
        return JobBuilder.newJob(Scan.class).withIdentity("renewal-scan", "subscriptions")
            .storeDurably().requestRecovery().build();
    }

    @Bean
    Trigger renewalTrigger(JobDetail renewalJob, RenewalSettings settings) {
        return TriggerBuilder.newTrigger().withIdentity("renewal-scan-trigger", "subscriptions").forJob(renewalJob)
            .startNow().withSchedule(SimpleScheduleBuilder.simpleSchedule()
                .withIntervalInMilliseconds(settings.scanInterval().toMillis()).repeatForever()
                .withMisfireHandlingInstructionNowWithRemainingCount())
            .build();
    }

    @DisallowConcurrentExecution
    public static class Scan implements Job {
        private final RenewalService service;
        private final Clock clock;

        public Scan(RenewalService service, Clock clock) {
            this.service = service;
            this.clock = clock;
        }

        @Override
        public void execute(JobExecutionContext context) {
            var now = OffsetDateTime.ofInstant(clock.instant(), VnpayGateway.VIETNAM).truncatedTo(ChronoUnit.SECONDS);
            service.processDue(now, 100);
        }
    }
}
