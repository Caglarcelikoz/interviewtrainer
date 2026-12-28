package be.cshine.interview.practice;

import static be.cshine.interview.practice.domain.Rating.AGAIN;
import static be.cshine.interview.practice.domain.Rating.EASY;
import static be.cshine.interview.practice.domain.Rating.GOOD;
import static be.cshine.interview.practice.domain.Rating.HARD;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.awaitility.Awaitility.await;

import be.cshine.interview.IntegrationTest;
import be.cshine.interview.TestClock;
import be.cshine.interview.catalog.application.SeedImporter;
import be.cshine.interview.practice.application.PracticeRoundService;
import be.cshine.interview.practice.domain.PracticeRound;
import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.practice.domain.Review;
import be.cshine.interview.practice.domain.RoundConflictException;
import be.cshine.interview.practice.domain.RoundConflictException.Code;
import be.cshine.interview.practice.domain.RoundFilters;
import be.cshine.interview.practice.domain.RoundItem;
import be.cshine.interview.practice.domain.RoundMode;
import be.cshine.interview.practice.domain.RoundStatus;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.support.TransactionTemplate;

@IntegrationTest
class ReviewRoundTest {

    @Autowired MockMvcTester mvc;
    @Autowired PracticeRoundService rounds;
    @Autowired SeedImporter importer;
    @Autowired JdbcTemplate jdbc;
    @Autowired TestClock clock;
    @Autowired TransactionTemplate transaction;

    @BeforeEach
    void sampleQuestionsOnly() {
        jdbc.execute("TRUNCATE topic, practice_round, deleted_source_key CASCADE");
        importer.importFrom(Path.of("../seed/sample/questions.jsonl"));
        clock.reset();
    }

    @Test
    void showsTheExplanationAfterTheRevealAndAfterAReload() {
        PracticeRound round = start(RoundMode.MIXED, 2);
        String item = path(round) + "/items/" + current(round).getId();

        MvcTestResult first = mvc.put().uri(item + "/reveal").exchange();
        clock.advance(Duration.ofMinutes(1));
        MvcTestResult second = mvc.put().uri(item + "/reveal").exchange();
        MvcTestResult reload = mvc.get().uri(path(round)).exchange();

        assertThat(first).hasStatusOk();
        assertThat(first).bodyJson().extractingPath("$.explanation.blocks").asArray().isNotEmpty();
        assertThat(first).bodyJson().extractingPath("$.revealedAt").isEqualTo("2027-01-01T09:00:00Z");
        assertThat(second).bodyJson().extractingPath("$.revealedAt").isEqualTo("2027-01-01T09:00:00Z");
        assertThat(reload).bodyJson().extractingPath("$.currentItem.explanation.blocks").asArray().isNotEmpty();
    }

    @Test
    void aReviewLeadsToTheNextQuestion() {
        PracticeRound round = start(RoundMode.MIXED, 2);
        UUID item = current(round).getId();
        rounds.reveal(round.getId(), item);

        MvcTestResult review = put(path(round) + "/items/" + item + "/review", "{\"rating\":\"HARD\",\"note\":\"  \"}");
        MvcTestResult reload = mvc.get().uri(path(round)).exchange();

        assertThat(review).hasStatusOk();
        assertThat(review).bodyJson().extractingPath("$.note").isNull();
        assertThat(review).bodyJson().extractingPath("$.nextDueAt").isEqualTo("2027-01-02T09:00:00Z");
        assertThat(reload).bodyJson().extractingPath("$.reviewedCount").isEqualTo(1);
        assertThat(reload).bodyJson().extractingPath("$.currentItem.position").isEqualTo(2);
        assertThat(reload).bodyJson().extractingPath("$.currentItem.explanation").isNull();
    }

    @Test
    void refusesAReviewBeforeTheReveal() {
        PracticeRound round = start(RoundMode.MIXED, 2);

        MvcTestResult result =
                put(path(round) + "/items/" + current(round).getId() + "/review", "{\"rating\":\"GOOD\"}");

        assertThat(result).hasStatus(409);
        assertThat(result).bodyJson().extractingPath("$.code").isEqualTo("NOT_REVEALED");
    }

    @Test
    void refusesToSkipAhead() {
        PracticeRound round = start(RoundMode.MIXED, 2);
        UUID last = round.getItems().getLast().getId();

        assertConflict(Code.ITEM_OUT_OF_ORDER, () -> rounds.reveal(round.getId(), last));
        assertConflict(Code.ITEM_OUT_OF_ORDER, () -> rounds.review(round.getId(), last, GOOD, null));
    }

    @Test
    void countsARepeatedReviewOnceAlsoAfterTheRoundEnded() {
        PracticeRound round = start(RoundMode.MIXED, 1);
        UUID item = current(round).getId();
        rounds.reveal(round.getId(), item);

        var first = rounds.review(round.getId(), item, GOOD, " Ging vlot ");
        clock.advance(Duration.ofSeconds(5));
        var second = rounds.review(round.getId(), item, GOOD, "Ging vlot");

        assertThat(second.getReviewedAt()).isEqualTo(first.getReviewedAt());
        assertThat(count("review")).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT attempts FROM study_progress", Integer.class)).isEqualTo(1);
        assertConflict(Code.ALREADY_REVIEWED, () -> rounds.review(round.getId(), item, AGAIN, "Ging vlot"));
    }

    /** The first review stays uncommitted until the second one is really waiting for it. */
    @Test
    void aSimultaneousReviewWaitsAndIsCountedOnce() throws Exception {
        PracticeRound round = start(RoundMode.MIXED, 2);
        UUID item = current(round).getId();
        rounds.reveal(round.getId(), item);

        try (var thread = Executors.newSingleThreadExecutor()) {
            Future<Review> second = transaction.execute(status -> {
                rounds.review(round.getId(), item, GOOD, null);
                Future<Review> waiting = thread.submit(() -> rounds.review(round.getId(), item, GOOD, null));
                waitUntilBlockedByAnotherTransaction();
                return waiting;
            });

            assertThat(second.get().getRating()).isEqualTo(GOOD);
        }
        assertThat(count("review")).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT attempts FROM study_progress", Integer.class)).isEqualTo(1);
    }

    @Test
    void savesNothingWhenTheProgressCannotBeSaved() {
        PracticeRound round = start(RoundMode.MIXED, 1);
        UUID item = current(round).getId();
        rounds.reveal(round.getId(), item);

        jdbc.execute("ALTER TABLE study_progress ADD CONSTRAINT always_fails CHECK (attempts < 0)");
        try {
            assertThatThrownBy(() -> rounds.review(round.getId(), item, GOOD, null))
                    .hasMessageContaining("always_fails");
        } finally {
            jdbc.execute("ALTER TABLE study_progress DROP CONSTRAINT always_fails");
        }

        assertThat(count("review")).isZero();
        assertThat(count("study_progress")).isZero();
        assertThat(rounds.get(round.getId()).getStatus()).isEqualTo(RoundStatus.ACTIVE);
    }

    @Test
    void endsWithAResultAndBringsWeakQuestionsBack() {
        PracticeRound round = start(RoundMode.MIXED, 4);
        assertConflictOverHttp(path(round) + "/result", "ROUND_NOT_FINISHED");
        List<UUID> asked = answerAll(round, AGAIN, GOOD, HARD, EASY);

        MvcTestResult result = mvc.get().uri(path(round) + "/result").exchange();
        assertThat(result).bodyJson().extractingPath("$.status").isEqualTo("COMPLETED");
        assertThat(result).bodyJson().extractingPath("$.counts.AGAIN").isEqualTo(1);
        assertThat(result).bodyJson().extractingPath("$.counts.EASY").isEqualTo(1);
        assertThat(result).bodyJson().extractingPath("$.items.length()").isEqualTo(4);

        PracticeRound weak = start(RoundMode.WEAK, 10);
        assertThat(questions(weak)).containsExactly(asked.get(0), asked.get(2));
        rounds.abandon(weak.getId());

        PracticeRound retry = rounds.start(
                RoundMode.RETRY, new RoundFilters(List.of(), List.of(), List.of(), false, round.getId()), 10);
        assertThat(questions(retry)).containsExactly(asked.get(0), asked.get(2));
    }

    @Test
    void aStoppedRoundKeepsItsReviewsAndAcceptsNoNewOnes() {
        PracticeRound round = start(RoundMode.MIXED, 3);
        UUID item = current(round).getId();
        rounds.reveal(round.getId(), item);
        rounds.review(round.getId(), item, GOOD, null);

        rounds.abandon(round.getId());
        PracticeRound again = rounds.abandon(round.getId());

        assertThat(again.getStatus()).isEqualTo(RoundStatus.ABANDONED);
        assertThat(count("review")).isEqualTo(1);
        UUID next = round.getItems().get(1).getId();
        assertConflict(Code.ROUND_CLOSED, () -> rounds.reveal(round.getId(), next));
    }

    @Test
    void anEditDoesNotChangeARunningRound() {
        PracticeRound round = start(RoundMode.MIXED, 1);
        String original = current(round).getSnapshot().prompt();

        jdbc.update("UPDATE question SET prompt = 'Nieuwe tekst', version = version + 1");

        assertThat(current(rounds.get(round.getId())).getSnapshot().prompt()).isEqualTo(original);
        rounds.abandon(round.getId());
        assertThat(current(start(RoundMode.MIXED, 1)).getSnapshot().prompt()).isEqualTo("Nieuwe tekst");
    }

    @Test
    void refusesAnUnknownRating() {
        PracticeRound round = start(RoundMode.MIXED, 1);
        String uri = path(round) + "/items/" + current(round).getId() + "/review";

        assertThat(put(uri, "{\"rating\":\"PERFECT\"}")).hasStatus(400);
        assertThat(put(uri, "{}")).hasStatus(400);
    }

    private void waitUntilBlockedByAnotherTransaction() {
        await().atMost(Duration.ofSeconds(10))
                .until(() -> jdbc.queryForObject(
                                "SELECT count(*) FROM pg_stat_activity WHERE cardinality(pg_blocking_pids(pid)) > 0",
                                Integer.class)
                        == 1);
    }

    private PracticeRound start(RoundMode mode, int size) {
        return rounds.start(mode, new RoundFilters(List.of(), List.of(), List.of(), false, null), size);
    }

    private List<UUID> answerAll(PracticeRound round, Rating... ratings) {
        for (Rating rating : ratings) {
            UUID item = current(rounds.get(round.getId())).getId();
            rounds.reveal(round.getId(), item);
            rounds.review(round.getId(), item, rating, null);
        }
        return questions(round);
    }

    private static List<UUID> questions(PracticeRound round) {
        return round.getItems().stream().map(RoundItem::getQuestionId).toList();
    }

    private static RoundItem current(PracticeRound round) {
        return round.currentItem().orElseThrow();
    }

    private static String path(PracticeRound round) {
        return "/api/v1/rounds/" + round.getId();
    }

    private Integer count(String table) {
        return jdbc.queryForObject("SELECT count(*) FROM " + table, Integer.class);
    }

    private MvcTestResult put(String uri, String body) {
        return mvc.put().uri(uri).contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }

    private void assertConflictOverHttp(String uri, String code) {
        MvcTestResult result = mvc.get().uri(uri).exchange();
        assertThat(result).hasStatus(409);
        assertThat(result).bodyJson().extractingPath("$.code").isEqualTo(code);
    }

    private static void assertConflict(Code code, Runnable action) {
        assertThatThrownBy(action::run)
                .isInstanceOfSatisfying(
                        RoundConflictException.class, e -> assertThat(e.getCode()).isEqualTo(code));
    }
}
