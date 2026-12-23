package vn.roastleaf.d1;

import java.net.URI;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("d1")
public record D1Settings(URI storefrontUrl, String goongKey, boolean localTestMode, Vnpay vnpay) {
    public record Vnpay(String merchantCode, String hashSecret, URI payUrl, URI returnUrl) {
        boolean configured() {
            return merchantCode != null && !merchantCode.isBlank() && hashSecret != null && !hashSecret.isBlank();
        }
    }
}
