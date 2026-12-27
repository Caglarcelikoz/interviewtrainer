package be.cshine.interview.practice.api;

import be.cshine.interview.practice.application.NoEligibleQuestionsException;
import be.cshine.interview.practice.application.RoundActiveException;
import be.cshine.interview.practice.domain.RoundConflictException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(basePackageClasses = PracticeErrorHandler.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
class PracticeErrorHandler {

    @ExceptionHandler
    ProblemDetail roundActive(RoundActiveException e) {
        ProblemDetail problem = problem(HttpStatus.CONFLICT, "ROUND_ACTIVE", e);
        problem.setProperty("activeRoundId", e.getActiveRoundId());
        return problem;
    }

    @ExceptionHandler
    ProblemDetail conflict(RoundConflictException e) {
        return problem(HttpStatus.CONFLICT, e.getCode().name(), e);
    }

    @ExceptionHandler
    ProblemDetail noQuestions(NoEligibleQuestionsException e) {
        return problem(HttpStatus.UNPROCESSABLE_CONTENT, "NO_ELIGIBLE_QUESTIONS", e);
    }

    private static ProblemDetail problem(HttpStatus status, String code, Exception e) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(status, e.getMessage());
        problem.setProperty("code", code);
        return problem;
    }
}
