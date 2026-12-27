package be.cshine.interview.catalog.api;

import be.cshine.interview.catalog.application.StaleVersionException;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

@RestControllerAdvice(basePackageClasses = CatalogErrorHandler.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
class CatalogErrorHandler {

    /** The second exception comes from the database, when two edits run at the same moment. */
    @ExceptionHandler({StaleVersionException.class, OptimisticLockingFailureException.class})
    ProblemDetail staleVersion() {
        ProblemDetail problem =
                ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "The question was changed in the meantime");
        problem.setProperty("code", "STALE_VERSION");
        return problem;
    }
}
