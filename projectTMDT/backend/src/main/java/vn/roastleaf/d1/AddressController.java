package vn.roastleaf.d1;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

@RestController
@RequestMapping("/api/v1/addresses")
class AddressController {
    record AddressInput(
        @NotBlank @Size(max = 80) String recipientName,
        @NotBlank @Pattern(regexp = "[+0-9 .-]{8,24}") String phone,
        @NotBlank @Size(max = 240) String addressLine
    ) {}
    record Address(UUID addressId, String recipientName, String phone, String addressLine, String shippingZoneCode,
                   double latitude, double longitude) {}
    record PublicAddress(UUID addressId, String recipientName, String phone, String addressLine, String shippingZoneCode,
                         long shippingVnd, boolean serviceable, double distanceKm) {}
    record Coordinate(double lat, double lng) {}
    record Geometry(Coordinate location) {}
    record Result(Geometry geometry) {}
    record Geocoding(List<Result> results) {}

    static final String ADDRESS_QUERY = """
        SELECT id AS address_id, recipient_name, phone, address_line, shipping_zone_code, latitude, longitude
        FROM customer_address WHERE customer_id = ?
        """;
    private static final double WAREHOUSE_LAT = 10.7769;
    private static final double WAREHOUSE_LON = 106.7009;
    private final JdbcClient db;
    private final D1Settings settings;
    private final RestClient goong;

    AddressController(JdbcClient db, D1Settings settings) {
        this.db = db;
        this.settings = settings;
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(3));
        factory.setReadTimeout(Duration.ofSeconds(5));
        this.goong = RestClient.builder().baseUrl("https://rsapi.goong.io").requestFactory(factory).build();
    }

    @GetMapping
    Map<String, List<PublicAddress>> addresses(Authentication session) {
        var addresses = db.sql(ADDRESS_QUERY + " ORDER BY created_at DESC, id")
            .param(AuthController.customerId(session)).query(Address.class).list();
        return Map.of("items", addresses.stream().map(AddressController::publicAddress).toList());
    }

    @GetMapping("/{addressId}")
    PublicAddress address(Authentication session, @PathVariable UUID addressId) {
        return db.sql(ADDRESS_QUERY + " AND id = ?").params(AuthController.customerId(session), addressId)
            .query(Address.class).optional().map(AddressController::publicAddress).orElseThrow(ApiException::notFound);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    PublicAddress create(Authentication session, @Valid @RequestBody AddressInput input) {
        var coords = geocode(input.addressLine().strip());
        double distance = distanceKm(coords.lat(), coords.lng());
        if (distance > 10) {
            throw ApiException.invalid("OUTSIDE_SERVICE_AREA", "Địa chỉ vượt quá phạm vi giao hàng 10 km.");
        }
        String zone = distance <= 5 ? "ZONE_A" : "ZONE_B";
        UUID id = db.sql("""
            INSERT INTO customer_address (customer_id, recipient_name, phone, address_line, latitude, longitude, shipping_zone_code)
            VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id
            """).params(AuthController.customerId(session), input.recipientName().strip(), input.phone().strip(),
                input.addressLine().strip(), coords.lat(), coords.lng(), zone).query(UUID.class).single();
        return new PublicAddress(id, input.recipientName().strip(), input.phone().strip(), input.addressLine().strip(),
            zone, fee(zone), true, Math.round(distance * 100.0) / 100.0);
    }

    private Coordinate geocode(String address) {
        if (settings.localTestMode() && settings.goongKey().isBlank()) {
            String normalized = address.toLowerCase(Locale.ROOT);
            if (normalized.startsWith("123 lê lợi")) return new Coordinate(10.7735, 106.7025);
            if (normalized.startsWith("456 võ văn kiệt")) return new Coordinate(10.7400, 106.6590);
            if (normalized.startsWith("1 đường test ngoài vùng")) return new Coordinate(10.9500, 106.7009);
            throw ApiException.invalid("ADDRESS_NOT_FOUND", "Chưa tìm thấy địa chỉ. Hãy kiểm tra và thử lại.");
        }
        if (settings.goongKey().isBlank()) throw lookupUnavailable();
        try {
            var response = goong.get().uri(uri -> uri.path("/geocode")
                .queryParam("address", "{address}").queryParam("api_key", "{key}").build(address, settings.goongKey()))
                .retrieve().body(Geocoding.class);
            if (response == null || response.results() == null || response.results().isEmpty()) {
                throw ApiException.invalid("ADDRESS_NOT_FOUND", "Chưa tìm thấy địa chỉ. Hãy kiểm tra và thử lại.");
            }
            var result = response.results().getFirst();
            if (result.geometry() == null || result.geometry().location() == null) throw lookupUnavailable();
            return result.geometry().location();
        } catch (RestClientException error) {
            throw lookupUnavailable();
        }
    }

    private static ApiException lookupUnavailable() {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "ADDRESS_LOOKUP_UNAVAILABLE",
            "Dịch vụ định vị tạm gián đoạn. Vui lòng thử lại.");
    }

    static long fee(String zone) {
        return switch (zone) {
            case "ZONE_A" -> 20_000;
            case "ZONE_B" -> 35_000;
            default -> throw new IllegalArgumentException("Unknown shipping zone");
        };
    }

    private static PublicAddress publicAddress(Address address) {
        double distance = distanceKm(address.latitude(), address.longitude());
        return new PublicAddress(address.addressId(), address.recipientName(), address.phone(), address.addressLine(),
            address.shippingZoneCode(), fee(address.shippingZoneCode()), true, Math.round(distance * 100.0) / 100.0);
    }

    static double distanceKm(double lat, double lon) {
        double deltaLat = Math.toRadians(lat - WAREHOUSE_LAT);
        double deltaLon = Math.toRadians(lon - WAREHOUSE_LON);
        double a = Math.pow(Math.sin(deltaLat / 2), 2) + Math.cos(Math.toRadians(WAREHOUSE_LAT))
            * Math.cos(Math.toRadians(lat)) * Math.pow(Math.sin(deltaLon / 2), 2);
        return 6371 * 2 * Math.asin(Math.min(1, Math.sqrt(a)));
    }
}
