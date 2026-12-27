package be.cshine.interview.catalog.application;

public class SeedImportException extends RuntimeException {

    SeedImportException(String message) {
        super(message);
    }

    SeedImportException(String message, Throwable cause) {
        super(message, cause);
    }
}
