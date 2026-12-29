package be.cshine.interview.practice;

import static org.assertj.core.api.Assertions.assertThat;

import be.cshine.interview.IntegrationTest;
import be.cshine.interview.TestClock;
import be.cshine.interview.catalog.application.SeedImporter;
import be.cshine.interview.practice.application.PracticeRoundService;
import be.cshine.interview.practice.domain.PracticeRound;
import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.practice.domain.RoundFilters;
import be.cshine.interview.practice.domain.RoundItem;
import be.cshine.interview.practice.domain.RoundMode;
import be.cshine.interview.practice.domain.StudyProgress;
import be.cshine.interview.practice.infrastructure.StudyProgressRepository;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@IntegrationTest
class DirectReviewTest {

    @Autowired MockMvcTester mvc;
    @Autowired PracticeRoundService rounds;
    @Autowired StudyProgressRepository progress;
    @Autowired SeedImporter importer;
    @Autowired JdbcTemplate jdbc;
    @Autowired TestClock clock;

    private UUID questionId;

    @BeforeEach
    void oneQuestion(@TempDir Path folder) throws Exception {
        jdbc.execute("TRUNCATE topic, practice_round, deleted_source_key CASCADE");
        Path file = folder.resolve("seed.jsonl");
        Files.writeString(
                file,
                """
                {"key":"q","chapter":"java","topic":"Java","topicOrder":1,"question":"Vraag","hint":"h",\
                "blocks":[{"kind":"text","text":"A"}],"tags":[]}""");
        importer.importFrom(file);
        clock.reset();
        questionId = jdbc.queryForObject("SELECT id FROM question", UUID.class);
    }

    @Test
    void countsLikeAReviewInARoundWithoutStartingOne() {
        assertThat(rate("GOOD")).hasStatusOk().bodyJson().extractingPath("$.rating").isEqualTo("GOOD");

        assertProgress(1, 1, Rating.GOOD, Duration.ofDays(1));
        assertThat(rounds.findActive()).isEmpty();
    }

    @Test
    void anotherRatingShortlyAfterReplacesTheFirst() {
        rate("GOOD");
        clock.advance(Duration.ofDays(1));
        rate("EASY");
        clock.advance(Duration.ofMinutes(9));
        rate("HARD");

        assertProgress(2, 0, Rating.HARD, Duration.ofHours(24).minusMinutes(9));

        // Back to a good rating: the streak goes on from before the correction.
        rate("GOOD");
        assertProgress(2, 2, Rating.GOOD, Duration.ofDays(3).minusMinutes(9));
        assertThat(history()).bodyJson().extractingPath("$[*].rating").isEqualTo(List.of("GOOD", "GOOD"));
    }

    @Test
    void aRepeatedRequestCountsOnce() {
        rate("GOOD");
        rate("GOOD");

        assertProgress(1, 1, Rating.GOOD, Duration.ofDays(1));
    }

    @Test
    void afterTenMinutesARatingIsANewAttempt() {
        rate("AGAIN");
        clock.advance(Duration.ofMinutes(10));
        rate("GOOD");

        assertProgress(2, 1, Rating.GOOD, Duration.ofDays(1));
        assertThat(history()).bodyJson().extractingPath("$[*].rating").isEqualTo(List.of("GOOD", "AGAIN"));
    }

    @Test
    void neverReplacesAReviewFromARound() {
        rate("AGAIN");
        clock.advance(Duration.ofMinutes(1));
        PracticeRound round = rounds.start(
                RoundMode.MIXED, new RoundFilters(List.of(), List.of(), List.of(), false, null), 1);
        RoundItem item = round.getItems().getFirst();
        rounds.reveal(round.getId(), item.getId());
        rounds.review(round.getId(), item.getId(), Rating.GOOD, "Notitie");
        clock.advance(Duration.ofMinutes(1));
        rate("EASY");

        assertProgress(3, 2, Rating.EASY, Duration.ofDays(7));
        MvcTestResult history = history();
        assertThat(history).bodyJson().extractingPath("$[*].rating").isEqualTo(List.of("EASY", "GOOD", "AGAIN"));
        assertThat(history).bodyJson().extractingPath("$[0].roundId").isNull();
        assertThat(history).bodyJson().extractingPath("$[1].roundId").isEqualTo(round.getId().toString());
    }

    @Test
    void refusesAnUnknownQuestionOrRating() {
        questionId = UUID.randomUUID();
        assertThat(rate("GOOD")).hasStatus(HttpStatus.NOT_FOUND);
        assertThat(rate("PERFECT")).hasStatus(HttpStatus.BAD_REQUEST);
    }

    @Test
    void disappearsWithItsQuestion() {
        rate("GOOD");

        assertThat(mvc.delete().uri("/api/v1/questions/{id}", questionId)).hasStatus(HttpStatus.NO_CONTENT);

        assertThat(jdbc.queryForObject("SELECT count(*) FROM direct_review", Integer.class)).isZero();
    }

    private MvcTestResult rate(String rating) {
        return mvc.post()
                .uri("/api/v1/questions/{id}/reviews", questionId)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"rating\":\"%s\"}".formatted(rating))
                .exchange();
    }

    private MvcTestResult history() {
        return mvc.get().uri("/api/v1/progress/questions/{id}/reviews", questionId).exchange();
    }

    private void assertProgress(int attempts, int streak, Rating rating, Duration dueIn) {
        StudyProgress current = progress.findById(questionId).orElseThrow();
        assertThat(current.getAttempts()).isEqualTo(attempts);
        assertThat(current.getStreak()).isEqualTo(streak);
        assertThat(current.getLastRating()).isEqualTo(rating);
        assertThat(current.getNextDueAt()).isEqualTo(clock.instant().plus(dueIn));
    }
}
