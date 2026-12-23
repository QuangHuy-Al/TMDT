package vn.roastleaf.d1;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import vn.roastleaf.d1.CheckoutModels.Item;

@Service
class RenewalService {
    record Subscription(UUID id, UUID customerId, UUID planVersionId, UUID deliveryAddressId, UUID activePaymentMethodId,
                        String status, String cycle, long recurringPriceVnd, String preferences,
                        LocalDate anchorDeliveryOn, LocalDate nextDeliveryOn, OffsetDateTime nextCutoffAt,
                        OffsetDateTime pausedUntil, OffsetDateTime cancelRequestedAt) {}
    record Period(UUID id, int sequenceNo, String status, LocalDate scheduledDeliveryOn, long totalVnd, OffsetDateTime d0At,
                  OffsetDateTime nextActionAt, String nextActionType, OffsetDateTime pastDueUntil) {}
    record Method(UUID id, String scenario) {}
    record Delivery(LocalDate scheduledDeliveryOn, OffsetDateTime deliveredAt) {}
    record RetryQueued(UUID periodId, String status) {}
    record MethodChanged(UUID paymentMethodId, String scenario, String status) {}

    private static final Logger log = LoggerFactory.getLogger(RenewalService.class);
    private static final String PERIODS = """
        SELECT id, sequence_no, status, scheduled_delivery_on, total_vnd, d0_at, next_action_at, next_action_type, past_due_until
        FROM subscription_period WHERE subscription_id = ?
        """;
    private final JdbcClient db;
    private final StockReservations stock;
    private final OrderSettlement settlement;
    private final RenewalSettings settings;
    private final CheckoutService checkout;
    private final TransactionTemplate transactions;
    private final Clock clock;

    RenewalService(JdbcClient db, StockReservations stock, OrderSettlement settlement, RenewalSettings settings,
                   CheckoutService checkout, PlatformTransactionManager transactionManager, Clock clock) {
        this.db = db;
        this.stock = stock;
        this.settlement = settlement;
        this.settings = settings;
        this.checkout = checkout;
        this.transactions = new TransactionTemplate(transactionManager);
        this.clock = clock;
    }

    void processDue(OffsetDateTime now, int batchSize) {
        var ids = db.sql("""
            SELECT id FROM (
                SELECT id, next_cutoff_at AS due FROM subscription
                WHERE status IN ('ACTIVE', 'PAUSED', 'PAST_DUE') AND next_cutoff_at <= ?
                UNION ALL
                SELECT s.id, p.next_action_at FROM subscription s JOIN subscription_period p ON p.subscription_id = s.id
                WHERE s.status IN ('ACTIVE', 'PAUSED', 'PAST_DUE') AND p.kind = 'RENEWAL' AND p.next_action_at <= ?
            ) work GROUP BY id ORDER BY min(due), id LIMIT ?
            """).params(now, now, batchSize).query(UUID.class).list();
        for (UUID id : ids) {
            try {
                transactions.executeWithoutResult(status -> processSubscription(id, now));
            } catch (RuntimeException error) {
                log.error("Renewal transaction failed for subscription {}", id, error);
            }
        }
    }

    private void processSubscription(UUID id, OffsetDateTime now) {
        var subscription = lock(id, null);
        if (!java.util.List.of("ACTIVE", "PAUSED", "PAST_DUE").contains(subscription.status())) return;

        if (subscription.cancelRequestedAt() != null) {
            if (!hasUnresolvedPayment(id)) cancel(subscription, "CUSTOMER_REQUESTED", now);
            else deferCancelledSubscription(subscription, now);
            return;
        }

        var action = db.sql(PERIODS + """
            AND kind = 'RENEWAL' AND next_action_at <= ? ORDER BY next_action_at, sequence_no LIMIT 1 FOR UPDATE
            """).params(id, now).query(Period.class).optional();
        var cutoff = subscription.nextCutoffAt();
        if (cutoff != null && !cutoff.isAfter(now) && (action.isEmpty() || cutoff.isBefore(action.get().nextActionAt()))) {
            closeCutoff(subscription, now);
        } else if (action.isPresent()) {
            processAction(subscription, action.get(), now);
        }
    }

    private void closeCutoff(Subscription subscription, OffsetDateTime now) {
        LocalDate delivery = subscription.nextDeliveryOn();
        LocalDate anchor = subscription.anchorDeliveryOn();
        var nextDelivery = RenewalSettings.nextDelivery(delivery, anchor, subscription.cycle());
        var nextCutoff = RenewalSettings.cutoff(nextDelivery);

        if (subscription.status().equals("PAUSED") && subscription.pausedUntil() != null
            && !subscription.pausedUntil().isAfter(subscription.nextCutoffAt())) {
            OffsetDateTime resumedAt = subscription.pausedUntil();
            if (subscription.nextCutoffAt().isBefore(resumedAt.plusDays(3))) {
                insertPeriod(subscription, "SKIPPED", "RESUME_NOTICE_WINDOW", now);
                advance(subscription.id(), nextDelivery, nextCutoff);
                return;
            }
            db.sql("UPDATE subscription SET status = 'ACTIVE', paused_until = NULL WHERE id = ?")
                .param(subscription.id()).update();
            lifecycle(subscription, "RESUMED", "ACTIVE", now);
            subscription = lock(subscription.id(), subscription.customerId());
        }

        String reason = skipReason(subscription);
        var period = insertPeriod(subscription, reason == null ? "AWAITING_PAYMENT" : "SKIPPED", reason, now);
        advance(subscription.id(), nextDelivery, nextCutoff);
        if (reason == null) processAction(subscription, period, now);
    }

    private String skipReason(Subscription subscription) {
        if (subscription.status().equals("PAUSED")) return "SUBSCRIPTION_PAUSED";
        if (subscription.status().equals("PAST_DUE")) return "PREVIOUS_PERIOD_PAST_DUE";
        boolean previousPending = db.sql("""
            SELECT EXISTS (SELECT 1 FROM subscription_period WHERE subscription_id = ?
                AND status IN ('WAITING_STOCK', 'AWAITING_PAYMENT', 'VERIFYING', 'PAYMENT_FAILED', 'NEEDS_REVIEW', 'PAST_DUE'))
            """).param(subscription.id()).query(Boolean.class).single();
        if (previousPending || hasUnresolvedPayment(subscription.id())) return "PREVIOUS_PERIOD_UNRESOLVED";

        var previous = db.sql("""
            SELECT p.scheduled_delivery_on, o.delivered_at FROM delivery_order o
            JOIN subscription_period p ON p.id = o.period_id WHERE p.subscription_id = ?
            ORDER BY p.sequence_no DESC LIMIT 1
            """).param(subscription.id()).query(Delivery.class).optional();
        if (previous.isEmpty()) return null;
        var order = previous.get();
        var cutoff = subscription.nextCutoffAt();
        if (order.deliveredAt() == null || order.deliveredAt().isAfter(cutoff)) {
            return order.scheduledDeliveryOn().isBefore(cutoff.atZoneSameInstant(VnpayGateway.VIETNAM).toLocalDate())
                ? "PREVIOUS_BOX_NOT_DELIVERED" : null;
        }
        LocalDate delivered = order.deliveredAt().atZoneSameInstant(VnpayGateway.VIETNAM).toLocalDate();
        return delivered.isAfter(order.scheduledDeliveryOn()) && subscription.nextDeliveryOn().isBefore(delivered.plusDays(7))
            ? "PREVIOUS_BOX_DELIVERED_LATE" : null;
    }

    private void advance(UUID id, LocalDate nextDelivery, OffsetDateTime nextCutoff) {
        db.sql("UPDATE subscription SET next_delivery_on = ?, next_cutoff_at = ? WHERE id = ?")
            .params(nextDelivery, nextCutoff, id).update();
    }

    private Period insertPeriod(Subscription subscription, String status, String reason, OffsetDateTime now) {
        var address = db.sql(AddressController.ADDRESS_QUERY + " AND id = ?")
            .params(subscription.customerId(), subscription.deliveryAddressId()).query(AddressController.Address.class)
            .optional().orElseThrow(ApiException::notFound);
        int sequence = db.sql("SELECT COALESCE(max(sequence_no), 0) + 1 FROM subscription_period WHERE subscription_id = ?")
            .param(subscription.id()).query(Integer.class).single();
        UUID id = UUID.randomUUID();
        boolean skipped = reason != null;
        long box = skipped ? 0 : subscription.recurringPriceVnd();
        long shipping = skipped ? 0 : AddressController.fee(address.shippingZoneCode());
        String action = skipped ? null : "D0";
        OffsetDateTime actionAt = skipped ? null : now;
        db.sql("""
            INSERT INTO subscription_period (
                id, subscription_id, sequence_no, kind, status, address_snapshot, preferences_snapshot, plan_version_id,
                scheduled_delivery_on, cutoff_at, box_vnd, addons_vnd, shipping_vnd, discount_vnd, total_vnd,
                next_action_at, next_action_type, skip_reason)
            VALUES (?, ?, ?, 'RENEWAL', ?, CAST(? AS jsonb), CAST(? AS jsonb), ?, ?, ?, ?, 0, ?, 0, ?, ?, ?, ?)
            """).params(id, subscription.id(), sequence, status, checkout.write(address), subscription.preferences(),
                subscription.planVersionId(), subscription.nextDeliveryOn(), subscription.nextCutoffAt(),
                box, shipping, box + shipping, actionAt, action, reason).update();
        if (!skipped) {
            var items = db.sql("""
                SELECT s.id AS sku_id, s.code, s.name, 'BOX_COMPONENT' AS kind, s.weight_grams, pc.quantity,
                       0 AS unit_price_vnd
                FROM plan_component pc JOIN catalog_sku s ON s.id = pc.sku_id
                WHERE pc.plan_version_id = ? ORDER BY s.code
                """).param(subscription.planVersionId()).query(Item.class).list();
            stock.snapshot(id, items);
        }
        return new Period(id, sequence, status, subscription.nextDeliveryOn(), box + shipping, null, actionAt, action, null);
    }

    private void processAction(Subscription subscription, Period period, OffsetDateTime now) {
        if ("PAID".equals(period.status()) || "CLOSED".equals(period.status())) {
            setAction(period.id(), null, null);
            return;
        }
        boolean pending = paymentStillUnresolved(period.id()) || "NEEDS_REVIEW".equals(period.status());
        switch (period.nextActionType()) {
            case "PAST_DUE_END" -> {
                if (pending || hasUnresolvedPayment(subscription.id())) {
                    setAction(period.id(), "PAST_DUE_END", now.plus(settings.stockRecheck()));
                } else {
                    cancel(subscription, "PAYMENT_PAST_DUE", now);
                }
            }
            case "FINAL_CHECK" -> {
                if (pending) setAction(period.id(), "FINAL_CHECK", now.plus(settings.stockRecheck()));
                else enterPastDue(subscription, period, now);
            }
            case "D0" -> {
                if (pending) {
                    setAction(period.id(), "D0", now.plus(settings.stockRecheck()));
                } else if (!stock.hold(period.id(), null)) {
                    db.sql("UPDATE subscription_period SET status = 'WAITING_STOCK' WHERE id = ?").param(period.id()).update();
                    setAction(period.id(), "D0", now.plus(settings.stockRecheck()));
                } else {
                    db.sql("UPDATE subscription_period SET d0_at = ? WHERE id = ?").params(now, period.id()).update();
                    tryCharge(subscription, period, "D0", now, now);
                }
            }
            case "D2", "D5" -> {
                if (pending) {
                    if ("D2".equals(period.nextActionType())) {
                        setAction(period.id(), "D5", period.d0At().plus(settings.retryD5()));
                    } else {
                        setAction(period.id(), "FINAL_CHECK", now.plus(settings.stockRecheck()));
                    }
                } else {
                    tryCharge(subscription, period, period.nextActionType(), period.d0At(), now);
                }
            }
            case "MANUAL" -> {
                if (!period.pastDueUntil().isAfter(now) || pending || !stock.hold(period.id(), null)) {
                    setAction(period.id(), "PAST_DUE_END", period.pastDueUntil());
                } else {
                    tryCharge(subscription, period, null, period.d0At(), now);
                }
            }
            default -> throw new IllegalStateException("Unexpected renewal action " + period.nextActionType());
        }
    }

    private void tryCharge(Subscription subscription, Period period, String slot, OffsetDateTime d0, OffsetDateTime now) {
        var method = db.sql("SELECT id, scenario FROM payment_method WHERE id = ? AND subscription_id = ? AND status = 'ACTIVE'")
            .params(subscription.activePaymentMethodId(), subscription.id()).query(Method.class).optional()
            .orElseThrow(() -> new IllegalStateException("Active payment method missing"));
        int number = db.sql("SELECT COALESCE(max(attempt_no), 0) + 1 FROM payment_attempt WHERE period_id = ?")
            .param(period.id()).query(Integer.class).single();
        boolean success = switch (method.scenario()) {
            case "SUCCESS" -> true;
            case "RECOVER_ON_RETRY" -> number >= 2;
            case "DECLINE" -> false;
            default -> throw new IllegalStateException("Unknown payment scenario");
        };

        // The in-process simulator has no external debit. The attempt and all its effects commit together.
        UUID attempt = UUID.randomUUID();
        db.sql("""
            INSERT INTO payment_attempt (
                id, period_id, attempt_no, trigger, provider, txn_ref, expected_amount_vnd, status, failure_code,
                payment_method_id, auto_slot, created_at, started_at, resolved_at)
            VALUES (?, ?, ?, ?, 'SIMULATOR', ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """).params(attempt, period.id(), number, slot == null ? "MANUAL" : "AUTO",
                attempt.toString().replace("-", ""), period.totalVnd(), success ? "SUCCEEDED" : "FAILED",
                success ? null : "SIMULATED_DECLINE", method.id(), slot, now, now, now).update();
        if (success) {
            settleRenewal(subscription, period, attempt, now);
        } else if (slot == null) {
            stock.release(period.id(), now);
            setAction(period.id(), "PAST_DUE_END", period.pastDueUntil());
        } else if (slot.equals("D5")) {
            enterPastDue(subscription, period, now);
        } else {
            db.sql("UPDATE subscription_period SET status = 'PAYMENT_FAILED' WHERE id = ?").param(period.id()).update();
            if (slot.equals("D0")) setAction(period.id(), "D2", d0.plus(settings.retryD2()));
            else setAction(period.id(), "D5", d0.plus(settings.retryD5()));
        }
    }

    private void settleRenewal(Subscription subscription, Period period, UUID attempt, OffsetDateTime now) {
        LocalDate delivery = period.scheduledDeliveryOn();
        LocalDate promised = now.toLocalDate().isAfter(delivery) ? now.toLocalDate().plusDays(2) : delivery;
        var nextCutoff = db.sql("SELECT next_cutoff_at FROM subscription WHERE id = ?").param(subscription.id())
            .query(OffsetDateTime.class).single();
        db.sql("""
            UPDATE subscription_period SET status = 'PAID', next_action_at = NULL, next_action_type = NULL,
                next_cutoff_at_on_payment = ? WHERE id = ?
            """).params(nextCutoff, period.id()).update();
        settlement.settle(period.id(), attempt, null, promised, now, period.totalVnd(), true);
        if (subscription.status().equals("PAST_DUE")) {
            db.sql("UPDATE subscription SET status = 'ACTIVE' WHERE id = ?").param(subscription.id()).update();
            lifecycle(subscription, "PAYMENT_RECOVERED", "ACTIVE", now);
        }
    }

    private void enterPastDue(Subscription subscription, Period period, OffsetDateTime now) {
        OffsetDateTime until = now.plus(settings.pastDueWindow());
        stock.release(period.id(), now);
        db.sql("""
            UPDATE subscription_period SET status = 'PAST_DUE', past_due_at = ?, past_due_until = ?,
                next_action_type = 'PAST_DUE_END', next_action_at = ? WHERE id = ?
            """).params(now, until, until, period.id()).update();
        db.sql("UPDATE subscription SET status = 'PAST_DUE' WHERE id = ?").param(subscription.id()).update();
        lifecycle(subscription, "PAYMENT_PAST_DUE", "PAST_DUE", now);
    }

    private void cancel(Subscription subscription, String reason, OffsetDateTime now) {
        var pendingPeriods = db.sql(PERIODS + " AND kind = 'RENEWAL' AND next_action_at IS NOT NULL ORDER BY sequence_no")
            .param(subscription.id()).query(Period.class).list();
        for (var period : pendingPeriods) {
            stock.release(period.id(), now);
        }
        db.sql("""
            UPDATE subscription_period SET status = 'CLOSED', next_action_at = NULL, next_action_type = NULL
            WHERE subscription_id = ? AND kind = 'RENEWAL' AND next_action_at IS NOT NULL
            """).param(subscription.id()).update();
        db.sql("""
            UPDATE subscription SET status = 'CANCELLED', cancelled_at = ?, cancel_reason = ?, next_cutoff_at = NULL,
                next_delivery_on = NULL WHERE id = ?
            """).params(now, reason, subscription.id()).update();
        lifecycle(subscription, reason, "CANCELLED", now);
    }

    private void deferCancelledSubscription(Subscription subscription, OffsetDateTime now) {
        db.sql("UPDATE subscription SET next_cutoff_at = ? WHERE id = ?")
            .params(now.plus(settings.stockRecheck()), subscription.id()).update();
        db.sql("""
            UPDATE subscription_period SET next_action_at = ? WHERE subscription_id = ? AND kind = 'RENEWAL' AND next_action_at <= ?
            """).params(now.plus(settings.stockRecheck()), subscription.id(), now).update();
    }

    private void lifecycle(Subscription subscription, String type, String after, OffsetDateTime now) {
        db.sql("""
            INSERT INTO subscription_event (subscription_id, type, phase, effective_at, new_plan_version_id, status_before, status_after)
            VALUES (?, ?, 'APPLIED', ?, ?, ?, ?)
            """).params(subscription.id(), type, now, subscription.planVersionId(), subscription.status(), after).update();
    }

    private void setAction(UUID period, String action, OffsetDateTime at) {
        db.sql("UPDATE subscription_period SET next_action_type = ?, next_action_at = ? WHERE id = ?")
            .params(action, at, period).update();
    }

    private boolean hasUnresolvedPayment(UUID subscription) {
        return db.sql("""
            SELECT EXISTS (SELECT 1 FROM subscription_period p JOIN payment_attempt a ON a.period_id = p.id
                WHERE p.subscription_id = ? AND (a.status IN ('CREATED', 'PENDING', 'VERIFYING')
                OR a.review_state IN ('PENDING', 'REFUND_PENDING')))
            """).param(subscription).query(Boolean.class).single();
    }

    private boolean paymentStillUnresolved(UUID period) {
        return db.sql("""
            SELECT EXISTS (SELECT 1 FROM payment_attempt WHERE period_id = ?
                AND (status IN ('CREATED', 'PENDING', 'VERIFYING') OR review_state IN ('PENDING', 'REFUND_PENDING')))
            """).param(period).query(Boolean.class).single();
    }

    String retryBlockedReason(UUID periodId, String status, OffsetDateTime pastDueUntil, boolean cancelRequested, String nextAction) {
        if (cancelRequested) return "CANCEL_REQUESTED";
        if ("PAID".equals(status)) return "PERIOD_ALREADY_PAID";
        if ("NEEDS_REVIEW".equals(status) || db.sql("""
            SELECT EXISTS (SELECT 1 FROM payment_attempt WHERE period_id = ? AND review_state IN ('PENDING', 'REFUND_PENDING'))
            """).param(periodId).query(Boolean.class).single()) return "PAYMENT_REVIEW_PENDING";
        if (paymentStillUnresolved(periodId)) return "PAYMENT_VERIFYING";
        if ("MANUAL".equals(nextAction)) return "RETRY_QUEUED";
        if (!"PAST_DUE".equals(status) || pastDueUntil == null || !pastDueUntil.isAfter(now())) return "RETRY_WINDOW_CLOSED";
        return null;
    }

    @Transactional
    RetryQueued retry(UUID customer, UUID id, int sequence, String key) {
        var subscription = lock(id, customer);
        return checkout.idempotent(customer, "renewal-retry:" + id + ":" + sequence, key, sequence, RetryQueued.class, () -> {
            var period = db.sql(PERIODS + " AND sequence_no = ? FOR UPDATE")
                .params(id, sequence).query(Period.class).optional().orElseThrow(ApiException::notFound);
            String blocked = retryBlockedReason(period.id(), period.status(), period.pastDueUntil(),
                subscription.cancelRequestedAt() != null, period.nextActionType());
            if (blocked != null) throw ApiException.conflict(blocked, "Kỳ này chưa thể thử lại thanh toán.");
            if (!stock.canHold(period.id())) throw ApiException.conflict("OUT_OF_STOCK", "Sản phẩm cho kỳ này đang hết hàng.");
            setAction(period.id(), "MANUAL", now());
            return new RetryQueued(period.id(), "QUEUED");
        });
    }

    @Transactional
    MethodChanged changeMethod(UUID customer, UUID id, String scenario, String key) {
        var subscription = lock(id, customer);
        return checkout.idempotent(customer, "renewal-method:" + id, key, scenario, MethodChanged.class, () -> {
            if (subscription.activePaymentMethodId() == null || subscription.status().equals("CANCELLED")) {
                throw ApiException.conflict("SUBSCRIPTION_TRANSITION_BLOCKED", "Thuê bao chưa sẵn sàng đổi phương thức.");
            }
            var now = now();
            UUID method = UUID.randomUUID();
            db.sql("UPDATE payment_method SET status = 'REVOKED', revoked_at = ? WHERE id = ? AND status = 'ACTIVE'")
                .params(now, subscription.activePaymentMethodId()).update();
            db.sql("""
                INSERT INTO payment_method (id, subscription_id, token_ref, scenario, status, created_at)
                VALUES (?, ?, ?, ?, 'ACTIVE', ?)
                """).params(method, subscription.id(), UUID.randomUUID(), scenario, now).update();
            db.sql("UPDATE subscription SET active_payment_method_id = ? WHERE id = ?").params(method, id).update();
            return new MethodChanged(method, scenario, "ACTIVE");
        });
    }

    private Subscription lock(UUID subscription, UUID owner) {
        Optional<UUID> customer = db.sql("SELECT customer_id FROM subscription WHERE id = ?")
            .param(subscription).query(UUID.class).optional();
        UUID lockedCustomer = customer.filter(id -> owner == null || id.equals(owner)).orElseThrow(ApiException::notFound);
        db.sql("SELECT id FROM app_user WHERE id = ? FOR UPDATE").param(lockedCustomer).query(UUID.class).single();
        return db.sql("""
            SELECT s.id, s.customer_id, s.plan_version_id, s.delivery_address_id, s.active_payment_method_id,
                   s.status, pv.cycle, pv.recurring_price_vnd, s.preferences::text AS preferences,
                   s.anchor_delivery_on, s.next_delivery_on, s.next_cutoff_at, s.paused_until, s.cancel_requested_at
            FROM subscription s JOIN plan_version pv ON pv.id = s.plan_version_id
            WHERE s.id = ? AND s.customer_id = ? FOR UPDATE OF s
            """).params(subscription, lockedCustomer).query(Subscription.class).optional().orElseThrow(ApiException::notFound);
    }

    private OffsetDateTime now() {
        return OffsetDateTime.ofInstant(clock.instant(), VnpayGateway.VIETNAM).truncatedTo(ChronoUnit.SECONDS);
    }
}
