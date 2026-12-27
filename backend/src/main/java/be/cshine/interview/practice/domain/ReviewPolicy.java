package be.cshine.interview.practice.domain;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

/** Decides when a question comes back. Pure: the same input always gives the same plan. */
public final class ReviewPolicy {

    public record Plan(int streak, Instant nextDueAt) {}

    private static final List<Integer> GOOD_DAYS = List.of(1, 3, 7, 14, 30);
    private static final List<Integer> EASY_DAYS = List.of(3, 7, 14, 30);

    private ReviewPolicy() {}

    public static Plan plan(Rating rating, int previousStreak, Instant reviewedAt) {
        int streak = rating.isWeak() ? 0 : previousStreak + 1;
        Duration wait =
                switch (rating) {
                    case AGAIN -> Duration.ofMinutes(10);
                    case HARD -> Duration.ofHours(24);
                    case GOOD -> daysFor(streak, GOOD_DAYS);
                    case EASY -> daysFor(streak, EASY_DAYS);
                };
        return new Plan(streak, reviewedAt.plus(wait));
    }

    /** The first streak takes the first interval. Longer streaks stay at the last one. */
    private static Duration daysFor(int streak, List<Integer> intervals) {
        return Duration.ofDays(intervals.get(Math.min(streak, intervals.size()) - 1));
    }
}
