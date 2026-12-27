package be.cshine.interview.practice.domain;

import be.cshine.interview.catalog.domain.Difficulty;
import java.util.List;
import java.util.UUID;

/** What the candidate chose when starting the round. Kept for later reference. */
public record RoundFilters(
        List<UUID> topicIds,
        List<String> tags,
        List<Difficulty> difficulties,
        boolean favoriteOnly,
        UUID sourceRoundId) {}
