package vn.roastleaf.d1;

import static vn.roastleaf.d1.CheckoutModels.*;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

@Component
class StockReservations {
    private record Stock(UUID skuId, int quantity, Integer available) {}
    private final JdbcClient db;

    StockReservations(JdbcClient db) {
        this.db = db;
    }

    void snapshot(UUID period, List<Item> items) {
        for (var item : items) {
            db.sql("""
                INSERT INTO period_item (period_id, sku_id, sku_name_snapshot, kind, weight_grams, quantity, unit_price_vnd)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """).params(period, item.skuId(), item.name(), item.kind(), item.weightGrams(), item.quantity(), item.unitPriceVnd()).update();
        }
    }

    boolean hold(UUID period, OffsetDateTime expiresAt) {
        if (db.sql("""
            SELECT EXISTS (SELECT 1 FROM stock_reservation WHERE period_id = ? AND status = 'HELD')
            """).param(period).query(Boolean.class).single()) return true;

        var items = lockedStock(period);
        if (!available(items)) return false;

        UUID hold = UUID.randomUUID();
        db.sql("INSERT INTO stock_reservation (id, period_id, status, expires_at) VALUES (?, ?, 'HELD', ?)")
            .params(hold, period, expiresAt).update();
        for (var item : items) {
            db.sql("UPDATE inventory SET reserved_qty = reserved_qty + ? WHERE sku_id = ?")
                .params(item.quantity(), item.skuId()).update();
            db.sql("INSERT INTO stock_reservation_item (reservation_id, sku_id, quantity) VALUES (?, ?, ?)")
                .params(hold, item.skuId(), item.quantity()).update();
        }
        return true;
    }

    boolean canHold(UUID period) {
        return available(lockedStock(period));
    }

    private List<Stock> lockedStock(UUID period) {
        // Lock inventory before reading all requirements, including any SKU without an inventory row.
        return db.sql("""
            WITH locked AS (
                SELECT i.sku_id, i.on_hand_qty - i.reserved_qty AS available
                FROM inventory i JOIN period_item p ON p.sku_id = i.sku_id
                JOIN catalog_sku s ON s.id = i.sku_id
                WHERE p.period_id = ? ORDER BY s.code FOR UPDATE OF i
            )
            SELECT p.sku_id, p.quantity, l.available
            FROM period_item p JOIN catalog_sku s ON s.id = p.sku_id LEFT JOIN locked l ON l.sku_id = p.sku_id
            WHERE p.period_id = ? ORDER BY s.code
            """).params(period, period).query(Stock.class).list();
    }

    private boolean available(List<Stock> items) {
        return !items.isEmpty() && items.stream().allMatch(item -> item.available() != null && item.quantity() <= item.available());
    }

    void release(UUID period, OffsetDateTime now) {
        finish(period, null, now);
    }

    void consume(UUID period, UUID order, OffsetDateTime now) {
        finish(period, order, now);
    }

    private void finish(UUID period, UUID order, OffsetDateTime now) {
        var hold = db.sql("""
            UPDATE stock_reservation SET status = ? WHERE period_id = ? AND status = 'HELD' RETURNING id
            """).params(order == null ? "RELEASED" : "CONSUMED", period).query(UUID.class).optional();
        if (hold.isEmpty()) {
            if (order != null) throw new IllegalStateException("Missing order reservation");
            return;
        }
        var items = db.sql("""
            SELECT r.sku_id, r.quantity FROM stock_reservation_item r JOIN catalog_sku s ON s.id = r.sku_id
            WHERE r.reservation_id = ? ORDER BY s.code
            """).param(hold.get()).query(ReservedItem.class).list();
        for (var item : items) {
            int count = db.sql("""
                UPDATE inventory SET reserved_qty = reserved_qty - ?, on_hand_qty = on_hand_qty - ?
                WHERE sku_id = ? AND reserved_qty >= ?
                """).params(item.quantity(), order == null ? 0 : item.quantity(), item.skuId(), item.quantity()).update();
            if (count != 1) throw new IllegalStateException("Inconsistent reservation quantity");
            if (order != null) {
                db.sql("INSERT INTO inventory_movement (sku_id, order_id, delta_qty, created_at) VALUES (?, ?, ?, ?)")
                    .params(item.skuId(), order, -item.quantity(), now).update();
            }
        }
    }
}
