package vn.roastleaf.d1;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.web.bind.annotation.*;

@RestController
class EventController {
    record TrackingEvent(
        @NotNull UUID eventId,
        @NotNull @Pattern(regexp = "page_view|product_view|add_to_cart|begin_checkout") String eventType,
        @NotNull @Pattern(regexp = "MOBILE|DESKTOP") String deviceType,
        @NotBlank @Size(max = 250) String path,
        @Size(max = 80) String skuId, @Size(max = 100) String planSlug,
        @Size(max = 100) String utmSource, @Size(max = 100) String utmMedium, @Size(max = 100) String utmCampaign
    ) {}

    private final JdbcClient db;
    private final CheckoutService checkout;

    EventController(JdbcClient db, CheckoutService checkout) {
        this.db = db;
        this.checkout = checkout;
    }

    @PostMapping("/api/v1/events")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void event(HttpServletRequest request, @Valid @RequestBody TrackingEvent event) {
        db.sql("""
            INSERT INTO web_event (id, event_type, browser_session_id, payload)
            VALUES (?, ?, ?, CAST(? AS jsonb)) ON CONFLICT (id) DO NOTHING
            """).params(event.eventId(), event.eventType(), browserSession(request), checkout.write(event)).update();
    }

    static UUID browserSession(HttpServletRequest request) {
        var session = request.getSession();
        var previous = session.getAttribute("d1BrowserSession");
        if (previous instanceof UUID id) return id;
        UUID id = UUID.randomUUID();
        session.setAttribute("d1BrowserSession", id);
        return id;
    }
}
