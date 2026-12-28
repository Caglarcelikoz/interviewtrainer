package be.cshine.interview.practice;

import static org.assertj.core.api.Assertions.assertThat;

import be.cshine.interview.IntegrationTest;
import be.cshine.interview.TestClock;
import be.cshine.interview.catalog.application.SeedImporter;
import be.cshine.interview.practice.application.PracticeRoundService;
import be.cshine.interview.practice.application.RoundActiveException;
import be.cshine.interview.practice.domain.PracticeRound;
import be.cshine.interview.practice.domain.RoundFilters;
import be.cshine.interview.practice.domain.RoundMode;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@IntegrationTest
class StartRoundTest {

    private static final RoundFilters NO_FILTERS = new RoundFilters(List.of(), List.of(), List.of(), false, null);

    @Autowired MockMvcTester mvc;
    @Autowired PracticeRoundService rounds;
    @Autowired SeedImporter importer;
    @Autowired JdbcTemplate jdbc;
    @Autowired TestClock clock;

    @BeforeEach
    void sampleQuestionsOnly() {
        jdbc.execute("TRUNCATE topic, practice_round, deleted_source_key CASCADE");
        importer.importFrom(Path.of("../seed/sample/questions.jsonl"));
        clock.reset();
    }

    @Test
    void startsWithOneQuestionAndHidesTheExplanation() {
        MvcTestResult result = post("/api/v1/rounds", "{\"mode\":\"MIXED\",\"size\":5}");

        assertThat(result).hasStatus(201);
        assertThat(result).bodyJson().extractingPath("$.size").isEqualTo(5);
        assertThat(result).bodyJson().extractingPath("$.currentItem.position").isEqualTo(1);
        assertThat(result).bodyJson().extractingPath("$.currentItem.explanation").isNull();
        assertThat(result).bodyText().doesNotContain("blocks");
        assertThat(result.getResponse().getHeader("Location")).startsWith("/api/v1/rounds/");
    }

    @Test
    void offersADesignExerciseWithoutShowingTheDiagram() {
        MvcTestResult result = post("/api/v1/rounds", "{\"mode\":\"RANDOM\",\"size\":1,\"tags\":[\"classic-case\"]}");

        assertThat(result).bodyJson().extractingPath("$.currentItem.designExercise").isEqualTo(true);
        assertThat(result).bodyText().doesNotContain("nodes", "decision");
    }

    @Test
    void theSameRoundIsThereAfterAReload() {
        PracticeRound round = rounds.start(RoundMode.MIXED, NO_FILTERS, 5);

        MvcTestResult result = mvc.get().uri("/api/v1/rounds/active").exchange();

        assertThat(result).hasStatusOk();
        assertThat(result).bodyJson().extractingPath("$.id").isEqualTo(round.getId().toString());
    }

    @Test
    void thereIsNoContentWithoutAnActiveRound() {
        assertThat(mvc.get().uri("/api/v1/rounds/active")).hasStatus(204);
    }

    @Test
    void filtersOnTagAndTellsHowManyAreAvailable() {
        String body = "{\"mode\":\"RANDOM\",\"size\":10,\"tags\":[\"react\"]}";

        MvcTestResult preview = post("/api/v1/rounds/preview", body);
        assertThat(preview).bodyJson().extractingPath("$.eligibleCount").isEqualTo(6);
        assertThat(preview).bodyJson().extractingPath("$.actualSize").isEqualTo(6);

        post("/api/v1/rounds", body);
        assertThat(jdbc.queryForObject(
                        """
                        SELECT count(DISTINCT q.id) FROM round_item i JOIN question q ON q.id = i.question_id
                        WHERE 'react' = ANY (q.tags)
                        """,
                        Integer.class))
                .isEqualTo(6);
    }

    @Test
    void combinesTopicAndTagFilters() {
        UUID topic = jdbc.queryForObject("SELECT id FROM topic WHERE name = 'JPA en Hibernate'", UUID.class);

        assertThat(eligible(List.of(topic), List.of())).isEqualTo(2);
        assertThat(eligible(List.of(topic), List.of("spring", "react"))).isEqualTo(1);
        assertThat(eligible(List.of(topic), List.of("react"))).isZero();
    }

    @Test
    void neverSelectsArchivedQuestions() {
        jdbc.update("UPDATE question SET archived_at = now() WHERE 'react' = ANY (tags)");

        assertThat(eligible(List.of(), List.of("react"))).isZero();
        assertThat(eligible(List.of(), List.of())).isEqualTo(42);
    }

    @Test
    void refusesAnEmptySelection() {
        MvcTestResult result = post("/api/v1/rounds", "{\"mode\":\"DUE\",\"size\":5}");

        assertThat(result).hasStatus(422);
        assertThat(result).bodyJson().extractingPath("$.code").isEqualTo("NO_ELIGIBLE_QUESTIONS");
    }

    @Test
    void pointsToTheActiveRoundWhenThereAlreadyIsOne() {
        PracticeRound round = rounds.start(RoundMode.MIXED, NO_FILTERS, 5);

        MvcTestResult result = post("/api/v1/rounds", "{\"mode\":\"MIXED\",\"size\":5}");

        assertThat(result).hasStatus(409);
        assertThat(result).bodyJson().extractingPath("$.code").isEqualTo("ROUND_ACTIVE");
        assertThat(result).bodyJson().extractingPath("$.activeRoundId").isEqualTo(round.getId().toString());
    }

    @Test
    void onlyOneOfTwoSimultaneousStartsWins() throws Exception {
        var bothReady = new CyclicBarrier(2);
        Callable<Object> start = () -> {
            bothReady.await();
            try {
                return rounds.start(RoundMode.MIXED, NO_FILTERS, 5).getId();
            } catch (RoundActiveException e) {
                return e;
            }
        };

        try (var threads = Executors.newFixedThreadPool(2)) {
            var first = threads.submit(start);
            var second = threads.submit(start);
            List<Object> outcomes = List.of(first.get(), second.get());

            UUID winner = (UUID) outcomes.stream().filter(UUID.class::isInstance).findFirst().orElseThrow();
            assertThat(outcomes)
                    .filteredOn(RoundActiveException.class::isInstance)
                    .singleElement()
                    .extracting(e -> ((RoundActiveException) e).getActiveRoundId())
                    .isEqualTo(winner);
        }
        assertThat(jdbc.queryForObject("SELECT count(*) FROM practice_round", Integer.class)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM round_item", Integer.class)).isEqualTo(5);
    }

    @Test
    void explainsInvalidInput() {
        MvcTestResult size = post("/api/v1/rounds", "{\"mode\":\"MIXED\",\"size\":51}");
        assertThat(size).hasStatus(400);
        assertThat(size).bodyJson().extractingPath("$.code").isEqualTo("INVALID_INPUT");
        assertThat(size).bodyJson().extractingPath("$.fieldErrors.size").asString().contains("50");

        MvcTestResult source = post("/api/v1/rounds", "{\"mode\":\"RETRY\",\"size\":5}");
        assertThat(source).hasStatus(400);
        assertThat(source).bodyJson().extractingPath("$.fieldErrors.sourceRoundIdValid").asString().isNotBlank();
    }

    @Test
    void listsTopicsInTheirOwnOrder() {
        MvcTestResult result = mvc.get().uri("/api/v1/topics").exchange();

        assertThat(result).bodyJson().extractingPath("$.length()").isEqualTo(12);
        assertThat(result).bodyJson().extractingPath("$[0].name").isEqualTo("JPA en Hibernate");
        assertThat(result).bodyJson().extractingPath("$[0].activeQuestionCount").isEqualTo(2);
    }

    @Test
    void returnsNotFoundForAnUnknownRound() {
        assertThat(mvc.get().uri("/api/v1/rounds/" + UUID.randomUUID())).hasStatus(404);
    }

    private int eligible(List<UUID> topics, List<String> tags) {
        return rounds.countEligible(RoundMode.RANDOM, new RoundFilters(topics, tags, List.of(), false, null));
    }

    private MvcTestResult post(String uri, String body) {
        return mvc.post().uri(uri).contentType(MediaType.APPLICATION_JSON).content(body).exchange();
    }
}
