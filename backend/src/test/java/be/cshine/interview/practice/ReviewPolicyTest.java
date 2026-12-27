package be.cshine.interview.practice;

import static be.cshine.interview.practice.domain.Rating.AGAIN;
import static be.cshine.interview.practice.domain.Rating.EASY;
import static be.cshine.interview.practice.domain.Rating.GOOD;
import static be.cshine.interview.practice.domain.Rating.HARD;
import static org.assertj.core.api.Assertions.assertThat;

import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.practice.domain.ReviewPolicy;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class ReviewPolicyTest {

    private static final Instant NOW = Instant.parse("2027-01-01T09:00:00Z");

    @Test
    void againComesBackAfterTenMinutesAndHardAfterADay() {
        assertThat(ReviewPolicy.plan(AGAIN, 4, NOW))
                .isEqualTo(new ReviewPolicy.Plan(0, NOW.plus(Duration.ofMinutes(10))));
        assertThat(ReviewPolicy.plan(HARD, 4, NOW)).isEqualTo(new ReviewPolicy.Plan(0, NOW.plus(Duration.ofDays(1))));
    }

    @Test
    void goodWaitsLongerEveryTimeAndStopsAtThirtyDays() {
        assertThat(waitingDays(GOOD, GOOD, GOOD, GOOD, GOOD, GOOD)).containsExactly(1L, 3L, 7L, 14L, 30L, 30L);
    }

    @Test
    void easySkipsTheFirstInterval() {
        assertThat(waitingDays(EASY, EASY, EASY, EASY, EASY)).containsExactly(3L, 7L, 14L, 30L, 30L);
    }

    @Test
    void hardStartsTheStreakOver() {
        assertThat(waitingDays(GOOD, GOOD, HARD, GOOD)).containsExactly(1L, 3L, 1L, 1L);
    }

    private static List<Long> waitingDays(Rating... ratings) {
        List<Long> days = new ArrayList<>();
        int streak = 0;
        for (Rating rating : ratings) {
            var plan = ReviewPolicy.plan(rating, streak, NOW);
            streak = plan.streak();
            days.add(Duration.between(NOW, plan.nextDueAt()).toDays());
        }
        return days;
    }
}
