package be.cshine.interview.catalog.domain;

import java.util.List;
import java.util.UUID;

/** A question as it is at one moment. Later edits do not change it. */
public record QuestionSnapshot(
        UUID questionId,
        long version,
        UUID topicId,
        String topicName,
        String prompt,
        String hint,
        List<AnswerBlock> blocks,
        Diagram diagram,
        String sourceUrl) {

    public static QuestionSnapshot of(Question question) {
        return new QuestionSnapshot(
                question.getId(),
                question.getVersion(),
                question.getTopic().getId(),
                question.getTopic().getName(),
                question.getPrompt(),
                question.getHint(),
                question.getBlocks(),
                question.getDiagram(),
                question.getSourceUrl());
    }
}
