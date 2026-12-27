package be.cshine.interview.practice.domain;

/** The request is valid, but not in the current state of the round. */
public class RoundConflictException extends RuntimeException {

    public enum Code {
        ROUND_CLOSED("The round has already ended"),
        ROUND_NOT_FINISHED("The round is still active"),
        ITEM_OUT_OF_ORDER("Another question is up now"),
        NOT_REVEALED("Open the explanation before rating the answer"),
        ALREADY_REVIEWED("This question already has a different rating in this round");

        private final String message;

        Code(String message) {
            this.message = message;
        }
    }

    private final Code code;

    public RoundConflictException(Code code) {
        super(code.message);
        this.code = code;
    }

    public Code getCode() {
        return code;
    }
}
