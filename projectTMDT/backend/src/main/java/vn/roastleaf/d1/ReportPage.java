package vn.roastleaf.d1;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;

record ReportPage<T>(long total, int page, int size, List<T> items) {
    static <T> ReportPage<T> query(JdbcClient db, String selection, String relation, String sort, Map<String, ?> parameters,
                                   int page, int size, Class<T> type) {
        if (page < 0 || size < 1 || size > 50) {
            throw ApiException.invalid("INVALID_PAGE", "Trang hoặc kích thước trang không hợp lệ.");
        }
        long total = db.sql("SELECT count(*) FROM (" + selection + " " + relation + ") as report_rows")
            .params(parameters).query(Long.class).single();
        var pageParams = new LinkedHashMap<String, Object>(parameters);
        pageParams.put("limit", size);
        pageParams.put("offset", (long) page * size);
        var items = db.sql(selection + " " + relation + sort + " LIMIT :limit OFFSET :offset")
            .params(pageParams).query(type).list();
        return new ReportPage<>(total, page, size, items);
    }
}
