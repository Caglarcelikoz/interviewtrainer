package be.cshine.interview.practice.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/** A review given while reading a question, outside a round. Can be corrected for a short while. */
@Entity
public class DirectReview {

    /** Shorter than or equal to the shortest wait, so a question that is due again always gets a new review. */
    static final Duration CORRECTION_WINDOW = Duration.ofMinutes(10);

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID questionId;

    @Enumerated(EnumType.STRING)
    private Rating rating;

    /** The streak before this review, needed to plan again after a correction. */
    private int previousStreak;

    private Instant reviewedAt;
    private Instant nextDueAt;

    protected DirectReview() {}

    /** Counts as one attempt in the given progress. */
    public DirectReview(StudyProgress progress, Rating rating, Instant now) {
        this.questionId = progress.getQuestionId();
        this.previousStreak = progress.getStreak();
        this.rating = rating;
        this.reviewedAt = now;
        this.nextDueAt = progress.record(rating, now);
    }

    /** Only the latest review of a question can be corrected, also when that one was given in a round. */
    public boolean canBeCorrected(StudyProgress progress, Instant now) {
        return reviewedAt.equals(progress.getLastReviewedAt())
                && now.isBefore(reviewedAt.plus(CORRECTION_WINDOW));
    }

    /** Replaces the rating as if it had been this one from the start. The number of attempts stays the same. */
    public void correct(StudyProgress progress, Rating newRating) {
        rating = newRating;
        nextDueAt = progress.correctLast(newRating, previousStreak);
    }

    public Rating getRating() {
        return rating;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }

    public Instant getNextDueAt() {
        return nextDueAt;
    }
}
