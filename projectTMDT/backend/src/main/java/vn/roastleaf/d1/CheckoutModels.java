package vn.roastleaf.d1;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

final class CheckoutModels {
    private CheckoutModels() {}

    record Preferences(@Size(max = 40) String roastLevel, @Size(max = 40) String brewMethod, @Size(max = 40) String teaStyle) {}
    record Addon(@NotNull UUID skuId, @Min(1) @Max(20) int quantity) {}
    record CreateCheckout(
        @NotNull UUID planVersionId, @NotNull UUID addressId, @NotNull @Valid Preferences preferences,
        @NotNull @Size(max = 12) List<@NotNull @Valid Addon> addons, boolean consentToSimulatedRenewal,
        UUID replacesCheckoutId
    ) {}
    record Price(long boxVnd, long addonsVnd, long shippingVnd, boolean promotionEligible,
                 String promotionReason, long discountVnd, long totalVnd, long recurringBoxVnd) {}
    record Schedule(LocalDate firstDeliveryOn, LocalDate nextDeliveryOn, OffsetDateTime nextCutoffAt) {}
    record PaymentRequest(UUID paymentAttemptId, String txnRef, String redirectUrl) {}
    record PaymentSummary(UUID paymentAttemptId, String txnRef, String attemptStatus, String reviewState) {}
    record CheckoutView(UUID checkoutId, UUID subscriptionId, String status, OffsetDateTime expiresAt,
                        String cycle, Price price, Schedule schedule, PaymentSummary payment, UUID orderId) {}
    record PaymentStatus(String txnRef, String attemptStatus, String status, long totalVnd, UUID checkoutId,
                         UUID subscriptionId, UUID orderId, LocalDate promisedDeliveryOn, String documentNo, UUID verificationCode) {}
    record Checkout(
        UUID id, UUID periodId, UUID subscriptionId, UUID customerId, UUID checkoutIntentId, UUID browserSessionId,
        String status, OffsetDateTime expiresAt, String periodStatus, String cycle, LocalDate scheduledDeliveryOn,
        long boxVnd, long addonsVnd, long shippingVnd, boolean promotionEligible, String promotionReason,
        long discountVnd, long totalVnd
    ) {}
    record Attempt(UUID id, UUID periodId, int attemptNo, String txnRef, long expectedAmountVnd, String status,
                   String reviewState, String redirectUrl, String providerTxnNo) {}
    record PlanChoice(UUID id, String cycle, long recurringPriceVnd, String slug) {}
    record Item(UUID skuId, String code, String name, String kind, Integer weightGrams, int quantity, long unitPriceVnd) {}
    record ReservedItem(UUID skuId, int quantity) {}
    record OrderRef(UUID orderId, LocalDate promisedDeliveryOn, String documentNo, UUID verificationCode) {}
}
