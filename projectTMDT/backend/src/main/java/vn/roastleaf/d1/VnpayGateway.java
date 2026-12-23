package vn.roastleaf.d1;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.HexFormat;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

@Component
class VnpayGateway {
    static final ZoneId VIETNAM = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter VNPAY_DATE = DateTimeFormatter.ofPattern("yyyyMMddHHmmss");
    private static final String ALGORITHM = "HmacSHA512";
    private final D1Settings settings;

    VnpayGateway(D1Settings settings) {
        this.settings = settings;
    }

    String paymentUrl(String txnRef, long totalVnd, String ip, OffsetDateTime createdAt, OffsetDateTime expiresAt) {
        var config = settings.vnpay();
        if (!config.configured() || !allowedPayUrl(config.payUrl()) || !allowedReturnUrl(config.returnUrl())) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "VNPAY_UNAVAILABLE",
                "Cổng thanh toán VNPAY Sandbox chưa sẵn sàng.");
        }
        var fields = Map.ofEntries(
            Map.entry("vnp_Version", "2.1.0"), Map.entry("vnp_Command", "pay"),
            Map.entry("vnp_TmnCode", config.merchantCode()),
            Map.entry("vnp_Amount", Long.toString(Math.multiplyExact(totalVnd, 100))),
            Map.entry("vnp_CurrCode", "VND"), Map.entry("vnp_TxnRef", txnRef),
            Map.entry("vnp_OrderInfo", "Thanh toan hop dau " + txnRef),
            Map.entry("vnp_OrderType", "other"), Map.entry("vnp_Locale", "vn"),
            Map.entry("vnp_ReturnUrl", config.returnUrl().toASCIIString()), Map.entry("vnp_IpAddr", ip),
            Map.entry("vnp_CreateDate", VNPAY_DATE.format(createdAt.atZoneSameInstant(VIETNAM))),
            Map.entry("vnp_ExpireDate", VNPAY_DATE.format(expiresAt.atZoneSameInstant(VIETNAM)))
        );
        String query = canonical(fields);
        return config.payUrl().toASCIIString() + "?" + query + "&vnp_SecureHash=" + hmac(config.hashSecret(), query);
    }

    boolean validSignature(Map<String, String> fields) {
        var config = settings.vnpay();
        String supplied = fields.get("vnp_SecureHash");
        if (!config.configured() || supplied == null || !supplied.matches("[0-9a-fA-F]{128}")) return false;
        return MessageDigest.isEqual(HexFormat.of().parseHex(supplied),
            HexFormat.of().parseHex(hmac(config.hashSecret(), canonical(fields))));
    }

    boolean correctMerchant(String merchantCode) {
        return settings.vnpay().configured() && settings.vnpay().merchantCode().equals(merchantCode);
    }

    private boolean allowedPayUrl(URI url) {
        if (url == null || url.getRawQuery() != null || url.getFragment() != null || url.getUserInfo() != null) return false;
        if ("https".equals(url.getScheme()) && "sandbox.vnpayment.vn".equalsIgnoreCase(url.getHost())) return true;
        return settings.localTestMode() && loopbackHttp(url);
    }

    private boolean allowedReturnUrl(URI url) {
        return url != null && url.getHost() != null && url.getUserInfo() == null && url.getFragment() == null
            && ("https".equals(url.getScheme()) || (settings.localTestMode() && loopbackHttp(url)));
    }

    private static boolean loopbackHttp(URI url) {
        return "http".equals(url.getScheme()) && ("localhost".equals(url.getHost()) || "127.0.0.1".equals(url.getHost()));
    }

    static String canonical(Map<String, String> fields) {
        return new TreeMap<>(fields).entrySet().stream()
            .filter(field -> field.getKey().startsWith("vnp_"))
            .filter(field -> !field.getKey().equals("vnp_SecureHash") && !field.getKey().equals("vnp_SecureHashType"))
            .filter(field -> field.getValue() != null && !field.getValue().isEmpty())
            .map(field -> encode(field.getKey()) + "=" + encode(field.getValue()))
            .collect(Collectors.joining("&"));
    }

    static String hmac(String secret, String content) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), ALGORITHM));
            return HexFormat.of().formatHex(mac.doFinal(content.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException error) {
            throw new IllegalStateException("HMAC-SHA512 unavailable", error);
        }
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8);
    }
}
