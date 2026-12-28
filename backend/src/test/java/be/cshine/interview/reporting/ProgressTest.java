package be.cshine.interview.reporting;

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
import be.cshine.interview.reporting.application.TopicProgress;
import be.cshine.interview.reporting.infrastructure.ProgressQueries;
import be.cshine.interview.reporting.infrastructure.ProgressQueries.PlannedDay;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

/** The test clock starts at 1 January 2027, 10:00 in Brussels. */
@IntegrationTest
class ProgressTest {

    @Autowired MockMvcTester mvc;
    @Autowired PracticeRoundService rounds;
    @Autowired ProgressQueries queries;
    @Autowired SeedImporter importer;
    @Autowired JdbcTemplate jdbc;
    @Autowired TestClock clock;

    @BeforeEach
    void tenQuestionsAboutJavaAndTwoAboutSql(@TempDir Path folder) throws Exception {
        jdbc.execute("TRUNCATE topic, practice_round, deleted_source_key CASCADE");
        Path file = folder.resolve("seed.jsonl");
        Files.write(file, IntStream.range(0, 12).mapToObj(ProgressTest::seedLine).toList());
        importer.importFrom(file);
        clock.reset();
    }

    @Test
    void showsMasteryTogetherWithCoverage() {
        practise("Java", Rating.GOOD, Rating.EASY, Rating.GOOD, Rating.HARD);

        MvcTestResult result = mvc.get().uri("/api/v1/progress/topics").exchange();

        assertThat(result).bodyJson().extractingPath("$[0].name").isEqualTo("Java");
        assertThat(result).bodyJson().extractingPath("$[0].practiced").isEqualTo(4);
        assertThat(result).bodyJson().extractingPath("$[0].active").isEqualTo(10);
        assertThat(result).bodyJson().extractingPath("$[0].masteryPercent").isEqualTo(75.0);
        assertThat(result).bodyJson().extractingPath("$[0].counts.GOOD").isEqualTo(2);
        assertThat(result).bodyJson().extractingPath("$[1].masteryPercent").isNull();
    }

    @Test
    void onlyTheLatestRatingOfAQuestionCounts() {
        practise("SQL", Rating.AGAIN, Rating.AGAIN);
        clock.advance(Duration.ofHours(1));
        practise("SQL", Rating.GOOD, Rating.AGAIN);

        TopicProgress sql = topic("SQL");

        assertThat(sql.practiced()).isEqualTo(2);
        assertThat(sql.masteryPercent()).isEqualTo(50.0);
        assertThat(mvc.get().uri("/api/v1/progress/questions"))
                .bodyJson()
                .extractingPath("$[*].attempts")
                .isEqualTo(List.of(2, 2));
    }

    @Test
    void aQuestionIsDueFromTheExactMoment() {
        practise("SQL", Rating.AGAIN);

        clock.advance(Duration.ofMinutes(10).minusMillis(1));
        assertThat(topic("SQL").dueNow()).isZero();
        clock.advance(Duration.ofMillis(1));
        assertThat(topic("SQL").dueNow()).isEqualTo(1);
        assertThat(queries.planned(clock.instant())).isEmpty();
    }

    @Test
    void plansRepetitionsOnTheCalendarOfTheCandidate() {
        clock.advance(Duration.ofHours(13).plusMinutes(30));
        practise("SQL", Rating.HARD);
        clock.advance(Duration.ofHours(1));
        practise("Java", Rating.HARD);

        // Reviewed at 23:30 on 1 January and at 0:30 on 2 January in Brussels, both on 1 January in UTC.
        assertThat(queries.planned(clock.instant()))
                .containsExactly(
                        new PlannedDay(LocalDate.of(2027, 1, 2), 1), new PlannedDay(LocalDate.of(2027, 1, 3), 1));
    }

    @Test
    void archivedQuestionsLeaveTheTotalsButNotTheHistory() {
        practise("SQL", Rating.GOOD, Rating.AGAIN);
        jdbc.update("UPDATE question SET archived_at = now() WHERE id IN (SELECT question_id FROM study_progress)");

        MvcTestResult summary = mvc.get().uri("/api/v1/progress/summary").exchange();

        assertThat(summary).bodyJson().extractingPath("$.active").isEqualTo(10);
        assertThat(summary).bodyJson().extractingPath("$.practiced").isEqualTo(0);
        assertThat(summary).bodyJson().extractingPath("$.weak").isEqualTo(0);
        assertThat(summary).bodyJson().extractingPath("$.planned").asArray().isEmpty();
        assertThat(summary).bodyJson().extractingPath("$.recentRounds[0].size").isEqualTo(2);
        assertThat(summary).bodyJson().extractingPath("$.recentRounds[0].counts.AGAIN").isEqualTo(1);
    }

    @Test
    void showsTheLatestFinishedRoundsFirst() {
        for (int i = 0; i < 6; i++) {
            practise("Java", Rating.EASY);
            clock.advance(Duration.ofMinutes(1));
        }
        UUID last = practise("SQL", Rating.EASY);
        rounds.abandon(start("Java", 1).getId());

        assertThat(queries.recentRounds(5)).hasSize(5).first().extracting("id").isEqualTo(last);
    }

    @Test
    void topicsWithTheMostWeakQuestionsNeedAttentionFirst() {
        practise("Java", Rating.AGAIN);
        practise("SQL", Rating.HARD, Rating.AGAIN);

        assertThat(mvc.get().uri("/api/v1/progress/summary"))
                .bodyJson()
                .extractingPath("$.attention[*].name")
                .isEqualTo(List.of("SQL", "Java"));
    }

    @Test
    void aGoodTopicNeedsNoAttention() {
        practise("SQL", Rating.EASY, Rating.GOOD);

        assertThat(TopicProgress.needingAttention(queries.topics(clock.instant()), 3)).isEmpty();
    }

    private TopicProgress topic(String name) {
        return queries.topics(clock.instant()).stream()
                .filter(topic -> topic.name().equals(name))
                .findFirst()
                .orElseThrow();
    }

    private UUID practise(String topic, Rating... ratings) {
        PracticeRound round = start(topic, ratings.length);
        for (Rating rating : ratings) {
            RoundItem item = rounds.get(round.getId()).currentItem().orElseThrow();
            rounds.reveal(round.getId(), item.getId());
            rounds.review(round.getId(), item.getId(), rating, null);
        }
        return round.getId();
    }

    private PracticeRound start(String topic, int size) {
        UUID id = jdbc.queryForObject("SELECT id FROM topic WHERE name = ?", UUID.class, topic);
        return rounds.start(
                RoundMode.MIXED, new RoundFilters(List.of(id), List.of(), List.of(), false, null), size);
    }

    private static String seedLine(int number) {
        String topic = number < 10 ? "Java" : "SQL";
        return """
                {"key":"q%1$d","chapter":"%2$s","topic":"%2$s","topicOrder":%3$d,"question":"Vraag %1$d","hint":"h",\
                "blocks":[{"kind":"text","text":"A"}],"tags":[]}"""
                .formatted(number, topic, number < 10 ? 1 : 2);
    }
}
