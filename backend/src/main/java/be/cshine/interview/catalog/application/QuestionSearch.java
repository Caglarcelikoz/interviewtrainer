package be.cshine.interview.catalog.application;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import java.util.UUID;

/** Which part of the question list to show. The first page is 0. */
public record QuestionSearch(
        @Size(max = 100) String q, UUID topicId, @Size(max = 50) String tag, @Min(0) Integer page, @Min(1) @Max(100) Integer size) {

    public QuestionSearch {
        q = q == null ? "" : q.strip();
        page = page == null ? 0 : page;
        size = size == null ? 50 : size;
    }

    public long offset() {
        return (long) page * size;
    }
}
