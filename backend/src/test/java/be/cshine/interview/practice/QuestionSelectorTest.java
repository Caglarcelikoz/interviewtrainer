package be.cshine.interview.practice;

import static org.assertj.core.api.Assertions.assertThat;

import be.cshine.interview.practice.domain.QuestionSelector;
import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.practice.domain.RoundMode;
import be.cshine.interview.practice.domain.StudyProgress;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class QuestionSelectorTest {

    private static final Instant NOW = Instant.parse("2027-01-10T09:00:00Z");

    private final Map<UUID, StudyProgress> progress = new HashMap<>();

    private final UUID newOne = UUID.randomUUID();
    private final UUID newTwo = UUID.randomUUID();
    private final UUID dueLong = reviewed(Rating.HARD, Duration.ofDays(5));
    private final UUID dueShort = reviewed(Rating.GOOD, Duration.ofDays(2));
    private final UUID weakNotDue = reviewed(Rating.HARD, Duration.ofHours(1));
    private final UUID goodNotDue = reviewed(Rating.EASY, Duration.ofHours(1));

    private final List<UUID> all = List.of(goodNotDue, newOne, dueShort, weakNotDue, newTwo, dueLong);

    @Test
    void mixedTakesDueThenNewThenPlannedQuestions() {
        List<UUID> selected = select(RoundMode.MIXED);

        assertThat(selected.subList(0, 2)).containsExactly(dueLong, dueShort);
        assertThat(selected.subList(2, 4)).containsExactlyInAnyOrder(newOne, newTwo);
        assertThat(selected.subList(4, 6)).containsExactly(weakNotDue, goodNotDue);
    }

    @Test
    void dueTakesOnlyQuestionsWhoseTimeHasCome() {
        assertThat(select(RoundMode.DUE)).containsExactly(dueLong, dueShort);
    }

    @Test
    void weakIncludesQuestionsThatAreNotDueYet() {
        assertThat(select(RoundMode.WEAK)).containsExactly(dueLong, weakNotDue);
    }

    @Test
    void randomReturnsEveryQuestionOnce() {
        assertThat(select(RoundMode.RANDOM)).containsExactlyInAnyOrderElementsOf(all);
    }

    @Test
    void ignoresReviewedQuestionsThatAreFilteredOut() {
        var selector = new QuestionSelector(progress, NOW, new Random(1));

        assertThat(selector.select(RoundMode.MIXED, List.of(newOne))).containsExactly(newOne);
    }

    @Test
    void aQuestionRatedAgainIsDueAfterExactlyTenMinutes() {
        var question = new StudyProgress(UUID.randomUUID());
        question.record(Rating.AGAIN, NOW);

        assertThat(question.isDue(NOW.plus(Duration.ofMinutes(10)).minusMillis(1))).isFalse();
        assertThat(question.isDue(NOW.plus(Duration.ofMinutes(10)))).isTrue();
    }

    private List<UUID> select(RoundMode mode) {
        return new QuestionSelector(progress, NOW, new Random(1)).select(mode, all);
    }

    private UUID reviewed(Rating rating, Duration ago) {
        var question = new StudyProgress(UUID.randomUUID());
        question.record(rating, NOW.minus(ago));
        progress.put(question.getQuestionId(), question);
        return question.getQuestionId();
    }
}
