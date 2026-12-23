package vn.roastleaf.d1;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.csrf.InvalidCsrfTokenException;
import org.springframework.security.web.csrf.MissingCsrfTokenException;
import org.springframework.session.web.http.DefaultCookieSerializer;

@Configuration
class SecurityConfig {
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    HttpSessionSecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    CsrfTokenRepository csrfTokenRepository() {
        return new HttpSessionCsrfTokenRepository();
    }

    @Bean
    DefaultCookieSerializer cookieSerializer(@Value("${server.servlet.session.cookie.secure}") boolean secure) {
        var cookies = new DefaultCookieSerializer();
        cookies.setCookieName("D1SESSION");
        cookies.setUseHttpOnlyCookie(true);
        cookies.setUseSecureCookie(secure);
        cookies.setSameSite("Lax");
        cookies.setCookiePath("/");
        return cookies;
    }

    @Bean
    SecurityFilterChain apiSecurity(
        HttpSecurity http, CsrfTokenRepository csrf, HttpSessionSecurityContextRepository contexts, ObjectMapper json
    ) throws Exception {
        return http
            .securityContext(config -> config.securityContextRepository(contexts))
            .csrf(config -> config.csrfTokenRepository(csrf))
            .requestCache(config -> config.disable())
            .authorizeHttpRequests(auth -> auth
                .requestMatchers(HttpMethod.GET, "/health", "/api/v1/auth/csrf", "/api/v1/plans",
                    "/api/v1/plans/*", "/api/v1/addons", "/api/v1/catalog/skus", "/api/v1/catalog/skus/*",
                    "/api/v1/invoices/verify/*", "/api/payments/vnpay/ipn").permitAll()
                .requestMatchers(HttpMethod.POST, "/api/v1/auth/register", "/api/v1/auth/login", "/api/v1/events",
                    "/api/v1/quiz-results").permitAll()
                .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                .anyRequest().authenticated()
            )
            .exceptionHandling(config -> config
                .authenticationEntryPoint((request, response, error) ->
                    writeError(response, json, 401, "AUTH_REQUIRED", "Vui lòng đăng nhập."))
                .accessDeniedHandler((request, response, error) -> {
                    boolean csrfError = error instanceof MissingCsrfTokenException || error instanceof InvalidCsrfTokenException;
                    writeError(response, json, 403, csrfError ? "CSRF_INVALID" : "FORBIDDEN",
                        csrfError ? "Mã xác thực phiên đã hết hạn." : "Bạn không có quyền thực hiện thao tác này.");
                })
            )
            .logout(config -> config.logoutUrl("/api/v1/auth/logout").deleteCookies("D1SESSION")
                .logoutSuccessHandler((request, response, authentication) -> response.setStatus(204)))
            .build();
    }

    private void writeError(HttpServletResponse response, ObjectMapper json, int status, String code, String message)
        throws IOException {
        response.setStatus(status);
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        json.writeValue(response.getOutputStream(), ApiErrors.body(code, message));
    }
}
