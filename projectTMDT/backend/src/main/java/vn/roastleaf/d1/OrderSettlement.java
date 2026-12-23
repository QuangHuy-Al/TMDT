package vn.roastleaf.d1;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
class OrderSettlement {
    private final JdbcClient db;
    private final StockReservations stock;

    OrderSettlement(JdbcClient db, StockReservations stock) {
        this.db = db;
        this.stock = stock;
    }

    @Transactional(propagation = Propagation.MANDATORY)
    UUID settle(UUID period, UUID attempt, UUID browserSession, LocalDate promisedDelivery, OffsetDateTime now,
                long totalVnd, boolean renewal) {
        UUID order = UUID.randomUUID();
        UUID invoice = UUID.randomUUID();
        db.sql("INSERT INTO period_payment (period_id, attempt_id, applied_at) VALUES (?, ?, ?)")
            .params(period, attempt, now).update();
        db.sql("""
            INSERT INTO delivery_order (id, order_no, period_id, status, promised_delivery_on, created_at)
            VALUES (?, ?, ?, 'PREPARING', ?, ?)
            """).params(order, "ORD-" + order, period, promisedDelivery, now).update();
        db.sql("""
            INSERT INTO invoice_document (id, order_id, document_no, verification_code, status, issued_at)
            VALUES (?, ?, ?, ?, 'VALID', ?)
            """).params(invoice, order, "CT-" + invoice, UUID.randomUUID(), now).update();
        stock.consume(period, order, now);
        db.sql("""
            INSERT INTO web_event (id, event_type, browser_session_id, order_id, payload, occurred_at)
            VALUES (?, ?, ?, ?, jsonb_build_object('orderId', CAST(? AS uuid), 'totalVnd', CAST(? AS bigint)), ?)
            """).params(UUID.randomUUID(), renewal ? "renewal_paid" : "purchase", browserSession, order, order, totalVnd, now).update();
        db.sql("""
            INSERT INTO outbox_event (event_type, dedupe_key, payload)
            VALUES ('ORDER_CONFIRMED', ?, jsonb_build_object('orderId', CAST(? AS uuid)))
            """).params("order-confirmed:" + order, order).update();
        return order;
    }
}
