package be.cshine.interview.practice.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import java.time.Instant;
import java.util.UUID;

/** Where the candidate stands with one question. Exists only after the first review. */
@Entity
public class StudyProgress {

    @Id private UUID questionId;

    private int attempts;
    private int streak;

    @Enumerated(EnumType.STRING)
    private Rating lastRating;

    private Instant lastReviewedAt;
    private Instant nextDueAt;

    protected StudyProgress() {}

    public StudyProgress(UUID questionId) {
        this.questionId = questionId;
    }

    /** Counts the review and returns the moment the question is due again. */
    public Instant record(Rating rating, Instant reviewedAt) {
        attempts++;
        lastReviewedAt = reviewedAt;
        return apply(rating, streak);
    }

    /** Replaces the latest rating. Needs the streak from before it. */
    Instant correctLast(Rating rating, int previousStreak) {
        return apply(rating, previousStreak);
    }

    private Instant apply(Rating rating, int previousStreak) {
        ReviewPolicy.Plan plan = ReviewPolicy.plan(rating, previousStreak, lastReviewedAt);
        streak = plan.streak();
        lastRating = rating;
        nextDueAt = plan.nextDueAt();
        return nextDueAt;
    }

    public boolean isDue(Instant now) {
        return !nextDueAt.isAfter(now);
    }

    public boolean isWeak() {
        return lastRating.isWeak();
    }

    public UUID getQuestionId() {
        return questionId;
    }

    public int getAttempts() {
        return attempts;
    }

    public int getStreak() {
        return streak;
    }

    public Rating getLastRating() {
        return lastRating;
    }

    public Instant getLastReviewedAt() {
        return lastReviewedAt;
    }

    public Instant getNextDueAt() {
        return nextDueAt;
    }
}
