package vn.roastleaf.d1;

import static vn.roastleaf.d1.CheckoutModels.*;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.Authentication;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;

@RestController
class CheckoutController {
    private static final Logger log = LoggerFactory.getLogger(CheckoutController.class);
    private final CheckoutService checkout;

    CheckoutController(CheckoutService checkout) {
        this.checkout = checkout;
    }

    @PostMapping("/api/v1/checkouts")
    @ResponseStatus(HttpStatus.CREATED)
    CheckoutView create(Authentication auth, HttpServletRequest request, @RequestHeader("Idempotency-Key") String key,
                        @Valid @RequestBody CreateCheckout input) {
        UUID customer = AuthController.customerId(auth);
        checkout.expireDue(customer);
        return checkout.create(customer, EventController.browserSession(request), key, input);
    }

    @GetMapping("/api/v1/checkouts/{checkoutId}")
    CheckoutView get(Authentication auth, @PathVariable UUID checkoutId) {
        UUID customer = AuthController.customerId(auth);
        checkout.expireDue(customer);
        return checkout.get(customer, checkoutId);
    }

    @PostMapping("/api/v1/checkouts/{checkoutId}/payments/vnpay")
    PaymentRequest pay(Authentication auth, @PathVariable UUID checkoutId, HttpServletRequest request,
                       @RequestHeader("Idempotency-Key") String key) {
        UUID customer = AuthController.customerId(auth);
        checkout.expireDue(customer);
        return checkout.startPayment(customer, checkoutId, key, request.getRemoteAddr());
    }

    @GetMapping("/api/v1/payments/vnpay/{txnRef}/status")
    PaymentStatus status(Authentication auth, @PathVariable String txnRef) {
        UUID customer = AuthController.customerId(auth);
        checkout.expireDue(customer);
        return checkout.paymentStatus(customer, txnRef);
    }

    @GetMapping("/api/payments/vnpay/ipn")
    Map<String, String> ipn(@RequestParam MultiValueMap<String, String> query) {
        var fields = new HashMap<String, String>();
        for (var parameter : query.entrySet()) {
            if (!parameter.getKey().startsWith("vnp_")) continue;
            if (parameter.getValue().size() != 1 || parameter.getKey().length() > 64
                || parameter.getValue().getFirst().length() > 1024) {
                return CheckoutService.response("97", "Invalid payment parameters");
            }
            fields.put(parameter.getKey(), parameter.getValue().getFirst());
        }
        try {
            return checkout.receiveIpn(fields);
        } catch (RuntimeException error) {
            // Database/transaction errors can carry request values. Keep only the error class in this callback log.
            log.error("VNPAY IPN transaction failed: {}", error.getClass().getSimpleName());
            return CheckoutService.response("99", "Unknown error");
        }
    }

    @Scheduled(fixedDelay = 30_000)
    void expireCheckouts() {
        for (UUID customer : checkout.dueCustomers()) {
            try {
                checkout.expireDue(customer);
            } catch (RuntimeException error) {
                log.error("Checkout expiry failed: {}", error.getClass().getSimpleName());
            }
        }
    }
}
