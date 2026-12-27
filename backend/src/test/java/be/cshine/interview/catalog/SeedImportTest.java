package be.cshine.interview.catalog;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import be.cshine.interview.PostgresTestConfiguration;
import be.cshine.interview.catalog.application.SeedImportException;
import be.cshine.interview.catalog.application.SeedImporter;
import be.cshine.interview.catalog.domain.AnswerBlock;
import be.cshine.interview.catalog.domain.BlockKind;
import be.cshine.interview.catalog.domain.Question;
import be.cshine.interview.catalog.domain.QuestionContent;
import be.cshine.interview.catalog.infrastructure.QuestionRepository;
import be.cshine.interview.catalog.infrastructure.TopicRepository;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

@SpringBootTest
@Import(PostgresTestConfiguration.class)
class SeedImportTest {

    private static final Path SAMPLE = Path.of("../seed/sample/questions.jsonl");
    private static final String VALID_LINE =
            """
            {"key":"a","chapter":"c","topic":"T","topicOrder":1,"question":"Q?","hint":"h","blocks":[{"kind":"text","text":"A"}],"tags":[" React ","react"]}
            """
                    .strip();

    @Autowired SeedImporter importer;
    @Autowired QuestionRepository questions;
    @Autowired TopicRepository topics;
    @Autowired JdbcTemplate jdbc;

    @TempDir Path folder;

    @BeforeEach
    void emptyDatabase() {
        jdbc.execute("TRUNCATE question, topic");
    }

    @Test
    void importsTheSampleOnceEvenWhenRunTwice() {
        var first = importer.importFrom(SAMPLE);
        var second = importer.importFrom(SAMPLE);

        assertThat(first).isEqualTo(new SeedImporter.Result(48, 0));
        assertThat(second).isEqualTo(new SeedImporter.Result(0, 48));
        assertThat(questions.count()).isEqualTo(48);
        assertThat(topics.count()).isEqualTo(12);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM question WHERE diagram IS NOT NULL", Integer.class))
                .isEqualTo(12);
    }

    @Test
    void keepsAnEditedQuestionAsItIs() {
        importer.importFrom(SAMPLE);
        Question question = questions.findBySourceKey("guide-108").orElseThrow();
        var block = new AnswerBlock(BlockKind.TEXT, "Mijn eigen uitleg", null, null);
        question.edit(
                new QuestionContent("Mijn eigen vraag", "", List.of(block), null, null, List.of()), Instant.now());
        questions.save(question);

        importer.importFrom(SAMPLE);

        Question afterImport = questions.findBySourceKey("guide-108").orElseThrow();
        assertThat(afterImport.getPrompt()).isEqualTo("Mijn eigen vraag");
        assertThat(afterImport.getBlocks()).containsExactly(block);
    }

    @Test
    void keepsCodeWithSpecialCharactersAndLineBreaks() {
        importer.importFrom(SAMPLE);

        Question question = questions.findBySourceKey("own-004").orElseThrow();

        assertThat(question.getBlocks())
                .filteredOn(block -> block.kind() == BlockKind.CODE)
                .singleElement()
                .extracting(AnswerBlock::text)
                .asString()
                .contains("if (existing.isPresent()) {\n    if (existing.get()");
    }

    @Test
    void normalisesTags() throws IOException {
        importer.importFrom(file(VALID_LINE));

        assertThat(questions.findBySourceKey("a").orElseThrow().getTags()).containsExactly("react");
    }

    @Test
    void savesNothingWhenALaterLineIsInvalid() throws IOException {
        String withoutBlocks = VALID_LINE.replace("\"key\":\"a\"", "\"key\":\"b\"")
                .replace("[{\"kind\":\"text\",\"text\":\"A\"}]", "[]");
        Path path = file(VALID_LINE, withoutBlocks);

        assertThatThrownBy(() -> importer.importFrom(path))
                .isInstanceOf(SeedImportException.class)
                .hasMessageContaining("Line 2 (b)");
        assertThat(questions.count()).isZero();
        assertThat(topics.count()).isZero();
    }

    @Test
    void refusesAKeyThatAppearsTwice() throws IOException {
        Path path = file(VALID_LINE, VALID_LINE);

        assertThatThrownBy(() -> importer.importFrom(path)).hasMessage("Line 2: key a appears twice");
    }

    @Test
    void explainsHowToCreateAMissingFile() {
        assertThatThrownBy(() -> importer.importFrom(folder.resolve("missing.jsonl")))
                .hasMessageContaining("python3 scripts/export_questions.py");
    }

    private Path file(String... lines) throws IOException {
        return Files.write(folder.resolve("seed.jsonl"), List.of(lines));
    }
}
