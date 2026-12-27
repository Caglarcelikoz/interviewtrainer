package be.cshine.interview.catalog.domain;

import com.fasterxml.jackson.annotation.JsonInclude;

/** One part of an explanation. The text is plain text, never HTML. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record AnswerBlock(BlockKind kind, String text, String label, String language) {

    public static final int MAX_TEXT_LENGTH = 20_000;

    public AnswerBlock {
        if (kind == null) {
            throw new IllegalArgumentException("block needs a kind");
        }
        if (text == null || text.isBlank()) {
            throw new IllegalArgumentException("block needs text");
        }
        if (text.length() > MAX_TEXT_LENGTH) {
            throw new IllegalArgumentException("block text is longer than " + MAX_TEXT_LENGTH);
        }
        if (kind == BlockKind.TERM && (label == null || label.isBlank())) {
            throw new IllegalArgumentException("term block needs a label");
        }
    }
}
