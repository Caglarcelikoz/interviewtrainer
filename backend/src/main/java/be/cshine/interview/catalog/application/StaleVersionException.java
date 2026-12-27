package be.cshine.interview.catalog.application;

import java.util.UUID;

/** The question was changed after the candidate opened it. Saving would silently undo that change. */
public class StaleVersionException extends RuntimeException {

    StaleVersionException(UUID questionId) {
        super("Question " + questionId + " was changed in the meantime");
    }
}
