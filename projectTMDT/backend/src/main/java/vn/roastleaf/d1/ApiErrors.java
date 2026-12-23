package vn.roastleaf.d1;

import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingRequestHeaderException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
class ApiErrors {
    @ExceptionHandler(ApiException.class)
    ResponseEntity<Map<String, String>> business(ApiException error) {
        return ResponseEntity.status(error.status).body(body(error.code, error.getMessage()));
    }

    @ExceptionHandler({
        MethodArgumentNotValidException.class, MethodArgumentTypeMismatchException.class,
        MissingRequestHeaderException.class, HttpMessageNotReadableException.class
    })
    ResponseEntity<Map<String, String>> invalid(Exception error) {
        return ResponseEntity.status(HttpStatus.UNPROCESSABLE_ENTITY)
            .body(body("INVALID_INPUT", "Vui lòng kiểm tra các trường dữ liệu đã nhập."));
    }

    static Map<String, String> body(String code, String message) {
        return Map.of("code", code, "message", message);
    }
}
