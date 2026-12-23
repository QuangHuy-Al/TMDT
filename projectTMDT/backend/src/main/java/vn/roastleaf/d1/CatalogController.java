package vn.roastleaf.d1;

import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
class CatalogController {
    record PlanVersion(UUID planVersionId, UUID planId, String slug, String name, String cycle, long recurringPriceVnd) {}
    record PlanHeader(UUID id, String name, String summary) {}
    record Component(String skuCode, String skuName, Integer weightGrams, int quantity) {}
    record VersionWithComponents(UUID planVersionId, String cycle, long recurringPriceVnd, List<Component> components) {}
    record Sku(UUID skuId, String code, String slug, String name, String category, Integer weightGrams,
               Long addonPriceVnd, int availableQty) {}

    static final List<String> ROAST_LEVELS = List.of("Nhẹ", "Vừa", "Đậm");
    static final List<String> BREW_METHODS = List.of("Phin truyền thống", "Pour-over V60", "Espresso");
    static final List<String> TEA_STYLES = List.of("Ô Long", "Shan Tuyết", "Trà Xanh", "Hồng Trà", "Trà Hoa Lài", "Trà Sen");
    private static final String SKU_COLUMNS = """
        SELECT s.id AS sku_id, s.code, s.slug, s.name, s.category, s.weight_grams, s.addon_price_vnd,
        i.on_hand_qty - i.reserved_qty AS available_qty
        FROM catalog_sku s JOIN inventory i ON i.sku_id = s.id WHERE s.active
        """;
    private final JdbcClient db;

    CatalogController(JdbcClient db) {
        this.db = db;
    }

    @GetMapping("/plans")
    List<PlanVersion> plans() {
        return db.sql("""
            SELECT pv.id AS plan_version_id, p.id AS plan_id, p.slug, p.name, pv.cycle, pv.recurring_price_vnd
            FROM plan_version pv JOIN plan p ON p.id = pv.plan_id
            WHERE pv.active AND p.active ORDER BY p.name, pv.cycle
            """).query(PlanVersion.class).list();
    }

    @GetMapping("/plans/{slug}")
    Map<String, Object> plan(@PathVariable String slug) {
        var record = db.sql("SELECT id, name, summary FROM plan WHERE slug = ? AND active")
            .param(slug).query(PlanHeader.class).optional().orElseThrow(ApiException::notFound);
        var versions = plans().stream().filter(plan -> plan.slug().equals(slug)).map(plan -> {
            var components = db.sql("""
                SELECT s.code AS sku_code, s.name AS sku_name, s.weight_grams, pc.quantity FROM plan_component pc
                JOIN catalog_sku s ON s.id = pc.sku_id WHERE pc.plan_version_id = ? ORDER BY s.code
                """).param(plan.planVersionId()).query(Component.class).list();
            return new VersionWithComponents(plan.planVersionId(), plan.cycle(), plan.recurringPriceVnd(), components);
        }).toList();
        return Map.of("planId", record.id(), "slug", slug, "name", record.name(), "summary", record.summary(),
            "versions", versions, "preferences", Map.of("roastLevels", ROAST_LEVELS, "brewMethods", BREW_METHODS, "teaStyles", TEA_STYLES));
    }

    @GetMapping("/addons")
    List<Sku> addons() {
        return db.sql(SKU_COLUMNS + " AND s.addon_price_vnd IS NOT NULL ORDER BY s.code").query(Sku.class).list();
    }

    @GetMapping("/catalog/skus")
    Map<String, Object> catalog(@RequestParam(defaultValue = "") String q, @RequestParam(defaultValue = "") String category,
                                @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        if (page < 0 || size < 1 || size > 100 || q.length() > 120
            || (!category.isEmpty() && !List.of("COFFEE", "TEA", "ACCESSORY").contains(category))) {
            throw ApiException.invalid("INVALID_FILTER", "Bộ lọc hoặc phân trang không hợp lệ.");
        }
        String term = q.strip().toLowerCase(Locale.ROOT);
        String filter = " AND (? = '' OR s.category = ?) AND (strpos(lower(s.name), ?) > 0 OR strpos(lower(s.code), ?) > 0)";
        long count = db.sql("SELECT count(*) FROM catalog_sku s WHERE s.active" + filter)
            .params(category, category, term, term).query(Long.class).single();
        var records = db.sql(SKU_COLUMNS + filter + " ORDER BY s.name, s.id LIMIT ? OFFSET ?")
            .params(category, category, term, term, size, (long) page * size).query(Sku.class).list();
        return Map.of("items", records, "page", page, "size", size, "total", count);
    }

    @GetMapping("/catalog/skus/{slug}")
    Sku sku(@PathVariable String slug) {
        return db.sql(SKU_COLUMNS + " AND s.slug = ?").param(slug).query(Sku.class).optional().orElseThrow(ApiException::notFound);
    }
}
