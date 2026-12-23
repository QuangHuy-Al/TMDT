package vn.roastleaf.d1;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRepository;
import org.springframework.web.bind.annotation.*;

@RestController
class AuthController {
    record Register(
        @NotBlank @Email @Size(max = 254) String email,
        @NotBlank @Size(max = 80) String displayName,
        @NotBlank @Size(min = 8, max = 72) String password
    ) {}
    record Login(@NotBlank @Email @Size(max = 254) String email, @NotBlank @Size(max = 72) String password) {}
    record User(UUID id, String email, String displayName, String role) {}
    record LoginUser(UUID id, String email, String displayName, String role, String passwordHash) {}

    private final JdbcClient db;
    private final PasswordEncoder passwords;
    private final HttpSessionSecurityContextRepository contexts;
    private final CsrfTokenRepository tokens;
    private final String dummyHash;
    private final String logKey;

    AuthController(JdbcClient db, PasswordEncoder passwords, HttpSessionSecurityContextRepository contexts,
                   CsrfTokenRepository tokens, @Value("${D1_AUTH_EVENT_SECRET:}") String logKey) {
        this.db = db;
        this.passwords = passwords;
        this.contexts = contexts;
        this.tokens = tokens;
        this.dummyHash = passwords.encode(UUID.randomUUID().toString());
        this.logKey = logKey.isBlank() ? UUID.randomUUID().toString() : logKey;
    }

    @GetMapping("/health")
    Map<String, String> health() {
        return Map.of("status", "UP");
    }

    @GetMapping("/api/v1/auth/csrf")
    Map<String, String> csrf(CsrfToken token) {
        return Map.of("headerName", token.getHeaderName(), "token", token.getToken());
    }

    @PostMapping("/api/v1/auth/register")
    Map<String, String> register(@Valid @RequestBody Register input) {
        validatePasswordLength(input.password());
        db.sql("""
            INSERT INTO app_user (email_normalized, display_name, password_hash)
            VALUES (?, ?, ?) ON CONFLICT (email_normalized) DO NOTHING
            """).params(normalize(input.email()), input.displayName().strip(), passwords.encode(input.password())).update();
        return Map.of("message", "Bạn có thể đăng nhập nếu tài khoản đã được tạo.");
    }

    @PostMapping("/api/v1/auth/login")
    User login(@Valid @RequestBody Login input, HttpServletRequest request, HttpServletResponse response) {
        validatePasswordLength(input.password());
        String email = normalize(input.email());
        String principalKey = VnpayGateway.hmac(logKey, email);
        String ip = request.getRemoteAddr();
        int failed = db.sql("""
            SELECT count(*) FROM auth_event WHERE NOT success AND occurred_at >= now() - interval '15 minutes'
            AND (principal_key = ? OR client_ip = ?)
            """).params(principalKey, ip).query(Integer.class).single();
        if (failed >= 10) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "LOGIN_RATE_LIMIT", "Vui lòng thử đăng nhập lại sau.");
        }
        var user = db.sql("""
            SELECT id, email_normalized AS email, display_name, role, password_hash
            FROM app_user WHERE email_normalized = ?
            """).param(email).query(LoginUser.class).optional();
        boolean passwordMatches = passwords.matches(input.password(), user.map(LoginUser::passwordHash).orElse(dummyHash));
        boolean success = user.isPresent() && passwordMatches;
        db.sql("INSERT INTO auth_event (principal_key, client_ip, success) VALUES (?, ?, ?)")
            .params(principalKey, ip, success).update();
        if (!success) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng.");
        }

        var account = user.orElseThrow();
        UUID browserSession = EventController.browserSession(request);
        db.sql("INSERT INTO customer_browser_session (customer_id, browser_session_id) VALUES (?, ?) ON CONFLICT DO NOTHING")
            .params(account.id(), browserSession).update();
        request.changeSessionId();
        tokens.saveToken(null, request, response);
        var auth = UsernamePasswordAuthenticationToken.authenticated(account.id().toString(), null,
            List.of(new SimpleGrantedAuthority("ROLE_" + account.role())));
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(auth);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
        return new User(account.id(), account.email(), account.displayName(), account.role());
    }

    @GetMapping("/api/v1/auth/me")
    User currentUser(Authentication authentication) {
        return db.sql("SELECT id, email_normalized AS email, display_name, role FROM app_user WHERE id = ?")
            .param(customerId(authentication)).query(User.class).optional().orElseThrow(ApiException::notFound);
    }

    static UUID customerId(Authentication authentication) {
        return UUID.fromString(authentication.getName());
    }

    private static String normalize(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private static void validatePasswordLength(String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw ApiException.invalid("INVALID_PASSWORD", "Mật khẩu vượt quá độ dài hỗ trợ.");
        }
    }
}
