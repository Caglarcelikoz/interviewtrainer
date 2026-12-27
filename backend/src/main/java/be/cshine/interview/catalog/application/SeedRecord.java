package be.cshine.interview.catalog.application;

import be.cshine.interview.catalog.domain.AnswerBlock;
import be.cshine.interview.catalog.domain.Diagram;
import be.cshine.interview.catalog.domain.QuestionContent;
import java.util.List;

/** One line of a seed file, in the format written by scripts/export_questions.py. */
record SeedRecord(
        String key,
        String chapter,
        String topic,
        int topicOrder,
        String question,
        String hint,
        List<AnswerBlock> blocks,
        Diagram diagram,
        String source,
        List<String> tags) {

    SeedRecord {
        if (isBlank(key) || isBlank(chapter) || isBlank(topic)) {
            throw new IllegalArgumentException("key, chapter and topic are required");
        }
    }

    QuestionContent content() {
        return new QuestionContent(question, hint, blocks, diagram, source, tags);
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
