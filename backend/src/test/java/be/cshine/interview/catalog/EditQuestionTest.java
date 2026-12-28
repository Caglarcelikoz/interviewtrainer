package be.cshine.interview.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowable;

import be.cshine.interview.IntegrationTest;
import be.cshine.interview.catalog.application.QuestionCatalog;
import be.cshine.interview.catalog.application.QuestionSearch;
import be.cshine.interview.catalog.application.QuestionService;
import be.cshine.interview.catalog.application.QuestionWrite;
import be.cshine.interview.catalog.application.SeedImporter;
import be.cshine.interview.catalog.domain.AnswerBlock;
import be.cshine.interview.catalog.domain.BlockKind;
import be.cshine.interview.catalog.domain.Question;
import be.cshine.interview.practice.application.PracticeRoundService;
import be.cshine.interview.practice.domain.PracticeRound;
import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.practice.domain.RoundFilters;
import be.cshine.interview.practice.domain.RoundItem;
import be.cshine.interview.practice.domain.RoundMode;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.assertj.MockMvcTester;
import org.springframework.test.web.servlet.assertj.MvcTestResult;
import org.springframework.transaction.support.TransactionTemplate;

@IntegrationTest
class EditQuestionTest {

    private static final Path SAMPLE = Path.of("../seed/sample/questions.jsonl");

    @Autowired MockMvcTester mvc;
    @Autowired QuestionCatalog catalog;
    @Autowired QuestionService questions;
    @Autowired PracticeRoundService rounds;
    @Autowired SeedImporter importer;
    @Autowired JdbcTemplate jdbc;
    @Autowired TransactionTemplate transaction;

    @BeforeEach
    void sampleQuestionsOnly() {
        jdbc.execute("TRUNCATE topic, practice_round, deleted_source_key CASCADE");
        importer.importFrom(SAMPLE);
    }

    @Test
    void aNewQuestionCanBeFoundAndPractised() {
        MvcTestResult result = send(
                "POST",
                "/questions",
                """
                {"newTopicName":" Kubernetes ","prompt":"Wat is een pod?","hint":"","tags":["K8s","k8s"],
                 "blocks":[{"kind":"term","label":"Pod","text":"Kleinste eenheid"}]}
                """);

        assertThat(result).hasStatus(201).headers().containsHeader("Location");
        assertThat(result).bodyJson().extractingPath("$.topicName").isEqualTo("Kubernetes");
        assertThat(result).bodyJson().extractingPath("$.tags").isEqualTo(List.of("k8s"));
        assertThat(result).bodyJson().extractingPath("$.version").isEqualTo(0);
        assertThat(find("pod kleinste", false)).hasSize(1);
        assertThat(jdbc.queryForObject("SELECT name FROM topic ORDER BY sort_order DESC LIMIT 1", String.class))
                .isEqualTo("Kubernetes");
    }

    @Test
    void theNameOfAnExistingTopicDoesNotMakeASecondOne() {
        int before = count("topic");

        Question question = questions.create(write(null, "rEaCt", "Nieuw?"));

        assertThat(question.getTopic().getName()).isEqualTo("React");
        assertThat(count("topic")).isEqualTo(before);
    }

    @Test
    void anEditLeavesExistingRoundsUnchanged() {
        PracticeRound round = start();
        UUID id = round.getItems().getFirst().getQuestionId();
        String before = round.getItems().getFirst().getSnapshot().prompt();

        edit(catalog.get(id), "Een heel andere vraag");

        assertThat(catalog.get(id).getPrompt()).isEqualTo("Een heel andere vraag");
        assertThat(rounds.get(round.getId()).getItems().getFirst().getSnapshot().prompt())
                .isEqualTo(before);
    }

    @Test
    void anEditKeepsTheDiagramAndSurvivesTheNextImport() {
        Question designCase = catalog.get(jdbc.queryForObject(
                "SELECT id FROM question WHERE diagram IS NOT NULL LIMIT 1", UUID.class));

        edit(designCase, "Mijn eigen versie");
        importer.importFrom(SAMPLE);

        Question saved = catalog.get(designCase.getId());
        assertThat(saved.getPrompt()).isEqualTo("Mijn eigen versie");
        assertThat(saved.getDiagram()).isEqualTo(designCase.getDiagram());
    }

    @Test
    void anOldVersionIsRefusedAndChangesNothing() {
        Question opened = any();
        edit(opened, "Eerst opgeslagen");

        MvcTestResult second = send(
                "PUT",
                "/questions/" + opened.getId(),
                """
                {"version":%d,"question":{"topicId":"%s","prompt":"Te laat","blocks":[{"kind":"text","text":"a"}]}}
                """
                        .formatted(opened.getVersion(), opened.getTopic().getId()));

        assertThat(second).hasStatus(409);
        assertThat(second).bodyJson().extractingPath("$.code").isEqualTo("STALE_VERSION");
        assertThat(catalog.get(opened.getId()).getPrompt()).isEqualTo("Eerst opgeslagen");
    }

    @Test
    void ofTwoEditsAtTheSameMomentOnlyOneIsSaved() throws Exception {
        Question opened = any();
        var bothHaveRead = new CountDownLatch(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            List<Future<Throwable>> results = List.of("Eerste", "Tweede").stream()
                    .map(prompt -> executor.submit((Callable<Throwable>) () -> catchThrowable(() -> transaction
                            .executeWithoutResult(status -> {
                                catalog.get(opened.getId());
                                bothHaveRead.countDown();
                                await(bothHaveRead);
                                edit(opened, prompt);
                            }))))
                    .toList();
            List<Throwable> failures = new ArrayList<>();
            for (Future<Throwable> result : results) {
                failures.add(result.get());
            }

            assertThat(failures).filteredOn(failure -> failure == null).hasSize(1);
            assertThat(failures)
                    .filteredOn(failure -> failure != null)
                    .singleElement()
                    .isInstanceOf(OptimisticLockingFailureException.class);
        }
    }

    @Test
    void aFavouriteDoesNotDisturbAnOpenEditor() {
        Question opened = any();

        assertThat(send("PATCH", "/questions/" + opened.getId() + "/flags", "{\"favorite\":true}"))
                .bodyJson()
                .extractingPath("$.version")
                .isEqualTo(opened.getVersion().intValue());
        edit(opened, "Aangepast");

        assertThat(catalog.get(opened.getId()).isFavorite()).isTrue();
        assertThat(catalog.search(new QuestionSearch("", null, null, true, null, 0, 50)).items())
                .singleElement()
                .matches(row -> row.favorite() && row.prompt().equals("Aangepast"));
    }

    @Test
    void anArchivedQuestionLeavesTheListAndNewRoundsAndCanComeBack() {
        UUID id = any().getId();

        assertThat(send("PATCH", "/questions/" + id + "/flags", "{\"archived\":true}"))
                .bodyJson()
                .extractingPath("$.archived")
                .isEqualTo(true);
        assertThat(find("", false)).hasSize(47).doesNotContain(id);
        assertThat(find("", true)).containsExactly(id);
        assertThat(start().getItems()).extracting(RoundItem::getQuestionId).doesNotContain(id);

        questions.setFlags(id, null, false);
        assertThat(find("", false)).hasSize(48).contains(id);
    }

    @Test
    void aDeletedQuestionStaysAwayButItsRoundCanBeFinishedAndRead() {
        PracticeRound round = rounds.start(
                RoundMode.MIXED, new RoundFilters(List.of(), List.of(), List.of(), false, null), 2);
        RoundItem reviewed = round.getItems().getFirst();
        RoundItem open = round.getItems().getLast();
        rate(round, reviewed);

        for (RoundItem item : round.getItems()) {
            assertThat(mvc.delete().uri("/api/v1/questions/{id}", item.getQuestionId())).hasStatus(204);
        }
        rate(round, open);
        importer.importFrom(SAMPLE);

        assertThat(find("", false)).hasSize(46).doesNotContain(reviewed.getQuestionId(), open.getQuestionId());
        assertThat(count("study_progress")).isZero();
        assertThat(mvc.get().uri("/api/v1/rounds/{id}/result", round.getId()))
                .bodyJson()
                .extractingPath("$.items[*].prompt")
                .isEqualTo(List.of(
                        reviewed.getSnapshot().prompt(), open.getSnapshot().prompt()));
        assertThat(mvc.delete().uri("/api/v1/questions/{id}", open.getQuestionId())).hasStatus(404);
    }

    @Test
    void aTopicDisappearsWithItsLastQuestion() {
        int before = count("topic");
        UUID first = questions.create(write(null, "Tikfout", "Een?")).getId();
        UUID second = questions.create(write(null, "Tikfout", "Twee?")).getId();

        questions.delete(first);
        assertThat(count("topic")).isEqualTo(before + 1);
        questions.delete(second);
        assertThat(count("topic")).isEqualTo(before);
    }

    @Test
    void showsTheReviewsOfOneQuestionWithTheirNotes() {
        PracticeRound round = start();
        RoundItem item = round.getItems().getFirst();
        rounds.reveal(round.getId(), item.getId());
        rounds.review(round.getId(), item.getId(), Rating.HARD, "Nog eens nalezen");

        String path = "/api/v1/progress/questions/%s/reviews";
        assertThat(mvc.get().uri(path.formatted(item.getQuestionId())))
                .bodyJson()
                .extractingPath("$[*].note")
                .isEqualTo(List.of("Nog eens nalezen"));
        assertThat(mvc.get().uri(path.formatted(round.getItems().getLast().getQuestionId())))
                .bodyJson()
                .extractingPath("$")
                .asArray()
                .isEmpty();
    }

    @ParameterizedTest
    @ValueSource(
            strings = {
                "{\"newTopicName\":\"A\",\"prompt\":\" \",\"blocks\":[{\"kind\":\"text\",\"text\":\"a\"}]}",
                "{\"newTopicName\":\"A\",\"prompt\":\"a\",\"blocks\":[]}",
                "{\"newTopicName\":\"A\",\"prompt\":\"a\",\"blocks\":[{\"kind\":\"term\",\"text\":\"a\"}]}",
                "{\"newTopicName\":\"A\",\"prompt\":\"a\",\"blocks\":[{\"kind\":\"html\",\"text\":\"a\"}]}",
                "{\"newTopicName\":\"A\",\"prompt\":\"a\",\"blocks\":[null]}",
                "{\"newTopicName\":\"A\",\"prompt\":\"a\",\"sourceUrl\":\"javascript:alert(1)\",\"blocks\":[{\"kind\":\"text\",\"text\":\"a\"}]}",
                "{\"prompt\":\"a\",\"blocks\":[{\"kind\":\"text\",\"text\":\"a\"}]}"
            })
    void refusesAnIncompleteQuestion(String body) {
        MvcTestResult result = send("POST", "/questions", body);

        assertThat(result).hasStatus(400);
        assertThat(result).bodyJson().extractingPath("$.code").isEqualTo("INVALID_INPUT");
        assertThat(count("question")).isEqualTo(48);
    }

    private void rate(PracticeRound round, RoundItem item) {
        rounds.reveal(round.getId(), item.getId());
        rounds.review(round.getId(), item.getId(), Rating.HARD, null);
    }

    private Question any() {
        return catalog.get(find("", false).getFirst());
    }

    private List<UUID> find(String q, boolean archived) {
        return catalog.search(new QuestionSearch(q, null, null, null, archived, 0, 100)).items().stream()
                .map(row -> row.id())
                .toList();
    }

    private void edit(Question opened, String prompt) {
        questions.edit(opened.getId(), opened.getVersion(), write(opened.getTopic().getId(), null, prompt));
    }

    private static QuestionWrite write(UUID topicId, String newTopicName, String prompt) {
        var block = new AnswerBlock(BlockKind.TEXT, "Uitleg", null, null);
        return new QuestionWrite(topicId, newTopicName, prompt, "", List.of(block), null, List.of());
    }

    private PracticeRound start() {
        return rounds.start(
                RoundMode.MIXED, new RoundFilters(List.of(), List.of(), List.of(), false, null), 50);
    }

    private int count(String table) {
        return jdbc.queryForObject("SELECT count(*) FROM " + table, Integer.class);
    }

    private MvcTestResult send(String method, String path, String body) {
        return mvc.method(HttpMethod.valueOf(method))
                .uri("/api/v1" + path)
                .contentType(MediaType.APPLICATION_JSON)
                .content(body)
                .exchange();
    }

    private static void await(CountDownLatch latch) {
        try {
            latch.await();
        } catch (InterruptedException e) {
            throw new IllegalStateException(e);
        }
    }
}
