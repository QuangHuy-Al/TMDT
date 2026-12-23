package vn.roastleaf.d1;

import com.zaxxer.hikari.HikariDataSource;
import jakarta.annotation.PreDestroy;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class ReportingDatabase {
    private final HikariDataSource pool = new HikariDataSource();
    private final JdbcClient client;

    ReportingDatabase(@Value("${D1_REPORT_DATASOURCE_URL:${spring.datasource.url}}") String url,
                      @Value("${D1_REPORT_DATASOURCE_USERNAME:d1_report}") String username,
                      @Value("${D1_REPORT_DATASOURCE_PASSWORD:}") String password) {
        pool.setPoolName("d1-report");
        pool.setJdbcUrl(url);
        pool.setUsername(username);
        pool.setPassword(password);
        pool.setReadOnly(true);
        pool.setMaximumPoolSize(4);
        pool.setMinimumIdle(0);
        pool.setConnectionTimeout(5000);
        client = JdbcClient.create(pool);
    }

    JdbcClient client() {
        return client;
    }

    @PreDestroy
    void close() {
        pool.close();
    }
}
