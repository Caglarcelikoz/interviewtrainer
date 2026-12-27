package be.cshine.interview.catalog.application;

import be.cshine.interview.catalog.domain.Difficulty;
import java.util.List;
import java.util.UUID;

/** Values within one filter are alternatives, the filters together all have to match. Empty means no filter. */
public record QuestionFilter(
        List<UUID> topicIds, List<String> tags, List<Difficulty> difficulties, boolean favoriteOnly) {}
