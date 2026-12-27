package be.cshine.interview.practice.application;

import java.util.UUID;

/** There is already an active round. Its id lets the candidate continue there. */
public class RoundActiveException extends RuntimeException {

    private final UUID activeRoundId;

    RoundActiveException(UUID activeRoundId) {
        super("There is already an active round");
        this.activeRoundId = activeRoundId;
    }

    public UUID getActiveRoundId() {
        return activeRoundId;
    }
}
