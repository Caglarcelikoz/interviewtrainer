package be.cshine.interview.practice.api;

import be.cshine.interview.catalog.domain.Difficulty;
import be.cshine.interview.practice.domain.RoundFilters;
import be.cshine.interview.practice.domain.RoundMode;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

record RoundRequest(
        @NotNull RoundMode mode,
        @NotNull @Min(1) @Max(50) Integer size,
        List<UUID> topicIds,
        List<String> tags,
        List<Difficulty> difficulties,
        Boolean favoriteOnly,
        UUID sourceRoundId) {

    @AssertTrue(message = "is required for RETRY and not allowed for other modes")
    boolean isSourceRoundIdValid() {
        return (mode == RoundMode.RETRY) == (sourceRoundId != null);
    }

    RoundFilters filters() {
        return new RoundFilters(
                orEmpty(topicIds),
                orEmpty(tags),
                orEmpty(difficulties),
                Boolean.TRUE.equals(favoriteOnly),
                sourceRoundId);
    }

    private static <T> List<T> orEmpty(List<T> values) {
        return values == null ? List.of() : List.copyOf(values);
    }
}
