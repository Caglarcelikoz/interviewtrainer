package be.cshine.interview.catalog.domain;

import java.util.List;
import java.util.Locale;

/** Everything a person writes in a question. An instance is always valid. */
public record QuestionContent(
        String prompt, String hint, List<AnswerBlock> blocks, Diagram diagram, String sourceUrl, List<String> tags) {

    public static final int MAX_TAGS = 20;

    public QuestionContent {
        prompt = prompt == null ? "" : prompt.strip();
        hint = hint == null ? "" : hint.strip();
        if (prompt.isEmpty() || prompt.length() > Question.MAX_PROMPT_LENGTH) {
            throw new IllegalArgumentException("prompt needs 1 to " + Question.MAX_PROMPT_LENGTH + " characters");
        }
        if (hint.length() > Question.MAX_HINT_LENGTH) {
            throw new IllegalArgumentException("hint is longer than " + Question.MAX_HINT_LENGTH);
        }
        if (blocks == null || blocks.isEmpty() || blocks.size() > Question.MAX_BLOCKS) {
            throw new IllegalArgumentException("explanation needs 1 to " + Question.MAX_BLOCKS + " blocks");
        }
        if (sourceUrl != null && !sourceUrl.startsWith("https://")) {
            throw new IllegalArgumentException("source must be an https link");
        }
        blocks = List.copyOf(blocks);
        tags = tags == null
                ? List.of()
                : tags.stream()
                        .map(tag -> tag.strip().toLowerCase(Locale.ROOT))
                        .filter(tag -> !tag.isEmpty())
                        .distinct()
                        .toList();
        if (tags.size() > MAX_TAGS) {
            throw new IllegalArgumentException("question has more than " + MAX_TAGS + " tags");
        }
    }
}
