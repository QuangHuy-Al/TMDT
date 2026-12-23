package vn.roastleaf.d1;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.util.Optional;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
class QuizResultController {
    record Answers(
        @NotNull @Pattern(regexp = "COFFEE|TEA|MIX") String drink,
        @NotNull @Pattern(regexp = "PHIN|POUROVER|ESPRESSO") String brew,
        @NotNull @Pattern(regexp = "LIGHT|MEDIUM|DARK") String strength,
        @NotNull @Pattern(regexp = "CHOCO|CITRUS|FLORAL|NOMATCH") String flavor) {}
    record Submission(int quizVersion, @Valid @NotNull Answers answers) {}
    record Plan(UUID planVersionId, String slug) {}
    record Result(UUID resultId, UUID planVersionId, String planSlug, Answers profile) {}

    private final JdbcClient db;
    private final CheckoutService checkout;

    QuizResultController(JdbcClient db, CheckoutService checkout) {
        this.db = db;
        this.checkout = checkout;
    }

    @PostMapping("/api/v1/quiz-results")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    Result submit(@Valid @RequestBody Submission input, HttpServletRequest request) {
        if (input.quizVersion() != 1) throw ApiException.invalid("INVALID_QUIZ_VERSION", "Phiên bản trắc nghiệm đã thay đổi.");
        var answers = input.answers();
        String slug = switch (answers.drink()) {
            case "COFFEE" -> "hop-ca-phe-dac-san";
            case "TEA" -> "hop-tra-thu-cong";
            case "MIX" -> "hop-mix-ca-phe-tra";
            default -> throw new IllegalStateException("Unsupported quiz preference");
        };
        var plan = "NOMATCH".equals(answers.flavor()) ? Optional.<Plan>empty() : db.sql("""
            SELECT pv.id AS plan_version_id, p.slug FROM plan p JOIN plan_version pv ON pv.plan_id = p.id
            WHERE p.slug = ? AND p.active AND pv.active ORDER BY pv.cycle LIMIT 1
            """).param(slug).query(Plan.class).optional();
        UUID session = EventController.browserSession(request);
        UUID version = plan.map(Plan::planVersionId).orElse(null);
        UUID result = db.sql("""
            INSERT INTO quiz_result (browser_session_id, quiz_version, answers, recommended_plan_version_id)
            VALUES (?, ?, CAST(? AS jsonb), ?) RETURNING id
            """).params(session, input.quizVersion(), checkout.write(answers), version).query(UUID.class).single();
        db.sql("""
            INSERT INTO web_event (id, event_type, browser_session_id, payload)
            VALUES (?, 'quiz_completed', ?, jsonb_build_object('resultId', CAST(? AS uuid), 'planSlug', CAST(? AS text)))
            """).params(UUID.randomUUID(), session, result, plan.map(Plan::slug).orElse(null)).update();
        return new Result(result, version, plan.map(Plan::slug).orElse(null), answers);
    }
}
