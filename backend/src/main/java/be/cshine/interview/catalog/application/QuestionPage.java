package be.cshine.interview.catalog.application;

import java.util.List;
import java.util.UUID;

public record QuestionPage(List<QuestionRow> items, int page, int size, long totalElements) {

    /** Only what a list needs. The explanation is loaded with the question itself. */
    public record QuestionRow(UUID id, UUID topicId, String topicName, String prompt, boolean favorite) {}
}
