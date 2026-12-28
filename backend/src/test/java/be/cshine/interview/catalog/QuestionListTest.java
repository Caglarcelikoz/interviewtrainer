package be.cshine.interview.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import be.cshine.interview.IntegrationTest;
import be.cshine.interview.catalog.application.QuestionCatalog;
import be.cshine.interview.catalog.application.QuestionPage;
import be.cshine.interview.catalog.application.QuestionPage.QuestionRow;
import be.cshine.interview.catalog.application.QuestionSearch;
import be.cshine.interview.catalog.application.SeedImporter;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;

@IntegrationTest
class QuestionListTest {

    @Autowired MockMvcTester mvc;
    @Autowired QuestionCatalog catalog;
    @Autowired SeedImporter importer;
    @Autowired JdbcTemplate jdbc;

    @BeforeEach
    void sampleQuestionsOnly() {
        jdbc.execute("TRUNCATE topic, practice_round, deleted_source_key CASCADE");
        importer.importFrom(Path.of("../seed/sample/questions.jsonl"));
    }

    @Test
    void thePagesTogetherShowEveryQuestionOnce() {
        List<UUID> seen = new ArrayList<>();
        for (int page = 0; page < 5; page++) {
            QuestionPage result = search("", null, page, 10);
            assertThat(result.totalElements()).isEqualTo(48);
            result.items().stream().map(QuestionRow::id).forEach(seen::add);
        }

        assertThat(seen).hasSize(48).doesNotHaveDuplicates();
        assertThat(search("", null, 5, 10).items()).isEmpty();
    }

    @Test
    void questionsOfOneTopicStandTogetherInTopicOrder() {
        List<String> topics = search("", null, 0, 100).items().stream()
                .map(QuestionRow::topicName)
                .toList();

        List<String> inOrder = jdbc.queryForList("SELECT name FROM topic ORDER BY sort_order", String.class);
        List<String> changes = new ArrayList<>();
        for (String topic : topics) {
            if (changes.isEmpty() || !changes.getLast().equals(topic)) {
                changes.add(topic);
            }
        }
        assertThat(changes).isEqualTo(inOrder);
    }

    @Test
    void showsOneTopic() {
        UUID react = jdbc.queryForObject("SELECT id FROM topic WHERE name = 'React'", UUID.class);

        assertThat(search("", react, 0, 50).items())
                .hasSize(6)
                .allMatch(row -> row.topicName().equals("React"));
    }

    @Test
    void showsOneTag() {
        var search = new QuestionSearch("", null, "classic-case", null, null, 0, 50);

        assertThat(catalog.search(search).items()).hasSize(12).allMatch(row -> row.prompt().startsWith("Ontwerp"));
    }

    @Test
    void findsWordsInAnyOrderAndAnywhereInTheQuestion() {
        jdbc.update(
                """
                UPDATE question SET blocks = '[{"kind":"text","text":"Denk aan een Zeepaardje"}]'
                WHERE id = (SELECT q.id FROM question q JOIN topic t ON t.id = q.topic_id
                            WHERE t.name = 'React' LIMIT 1)
                """);

        assertThat(search("zeepaardje react", null, 0, 50).items()).hasSize(1);
        assertThat(search("zeepaardje angular", null, 0, 50).items()).isEmpty();
    }

    @Test
    void questionsWithTheWordsInTheirPromptComeFirst() {
        List<String> prompts =
                search("state", null, 0, 50).items().stream().map(QuestionRow::prompt).toList();

        List<Boolean> inPrompt = prompts.stream()
                .map(prompt -> prompt.toLowerCase().contains("state"))
                .toList();
        assertThat(inPrompt).contains(true, false);
        assertThat(inPrompt.lastIndexOf(true)).isLessThan(inPrompt.indexOf(false));
    }

    @Test
    void namesInTheStoredJsonAreNotSearchResults() {
        jdbc.update("UPDATE question SET blocks = '[{\"kind\":\"text\",\"text\":\"niets\"}]'");

        assertThat(search("kind", null, 0, 50).items()).hasSizeLessThan(48);
    }

    @Test
    void wildcardsAreOrdinaryText() {
        jdbc.update("UPDATE question SET prompt = 'geheel', hint = '', blocks = '[{\"kind\":\"text\",\"text\":\"a\"}]'");
        jdbc.update("UPDATE question SET prompt = 'dekking 100% van snake_case' WHERE id = (SELECT id FROM question LIMIT 1)");

        assertThat(search("%", null, 0, 50).items()).hasSize(1);
        assertThat(search("e_c", null, 0, 50).items()).hasSize(1);
        assertThat(search("\\", null, 0, 50).items()).isEmpty();
    }

    @Test
    void leavesOutArchivedQuestions() {
        jdbc.update("UPDATE question SET archived_at = now() WHERE id = (SELECT id FROM question LIMIT 1)");

        assertThat(search("", null, 0, 50).totalElements()).isEqualTo(47);
    }

    @Test
    void theListHasNoExplanationsAndTheDetailHas() {
        assertThat(mvc.get().uri("/api/v1/questions")).bodyText().doesNotContain("blocks");

        UUID id = search("", null, 0, 1).items().getFirst().id();
        MvcTestResult detail = mvc.get().uri("/api/v1/questions/{id}", id).exchange();
        assertThat(detail).hasStatusOk();
        assertThat(detail).bodyJson().extractingPath("$.blocks").asArray().isNotEmpty();
    }

    @Test
    void refusesInvalidInput() {
        assertThat(mvc.get().uri("/api/v1/questions/{id}", UUID.randomUUID())).hasStatus(404);
        for (String query : List.of("size=101", "size=0", "page=-1", "q=" + "a".repeat(101))) {
            MvcTestResult result = mvc.get().uri("/api/v1/questions?" + query).exchange();
            assertThat(result).hasStatus(400);
            assertThat(result).bodyJson().extractingPath("$.code").isEqualTo("INVALID_INPUT");
        }
    }

    private QuestionPage search(String q, UUID topicId, int page, int size) {
        return catalog.search(new QuestionSearch(q, topicId, null, null, null, page, size));
    }
}
