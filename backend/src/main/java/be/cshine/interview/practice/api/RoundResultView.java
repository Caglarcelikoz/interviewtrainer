package be.cshine.interview.practice.api;

import be.cshine.interview.practice.domain.PracticeRound;
import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.practice.domain.RoundConflictException;
import be.cshine.interview.practice.domain.RoundItem;
import be.cshine.interview.practice.domain.RoundMode;
import be.cshine.interview.practice.domain.RoundStatus;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** The outcome of an ended round. Uses the snapshots, so later edits do not change it. */
record RoundResultView(
        UUID id,
        RoundMode mode,
        RoundStatus status,
        int size,
        Instant startedAt,
        Instant endedAt,
        Map<Rating, Integer> counts,
        List<ReviewedItemView> items) {

    record ReviewedItemView(
            UUID itemId,
            UUID questionId,
            int position,
            String topicName,
            String prompt,
            Rating rating,
            String note,
            Instant nextDueAt) {}

    static RoundResultView of(PracticeRound round) {
        if (round.getStatus() == RoundStatus.ACTIVE) {
            throw new RoundConflictException(RoundConflictException.Code.ROUND_NOT_FINISHED);
        }
        List<RoundItem> reviewed =
                round.getItems().stream().filter(RoundItem::isReviewed).toList();
        Map<Rating, Integer> counts = new EnumMap<>(Rating.class);
        for (Rating rating : Rating.values()) {
            counts.put(rating, 0);
        }
        reviewed.forEach(item -> counts.merge(item.getReview().getRating(), 1, Integer::sum));

        return new RoundResultView(
                round.getId(),
                round.getMode(),
                round.getStatus(),
                round.getItems().size(),
                round.getStartedAt(),
                round.getEndedAt(),
                counts,
                reviewed.stream().map(RoundResultView::view).toList());
    }

    private static ReviewedItemView view(RoundItem item) {
        return new ReviewedItemView(
                item.getId(),
                item.getQuestionId(),
                item.getPosition(),
                item.getSnapshot().topicName(),
                item.getSnapshot().prompt(),
                item.getReview().getRating(),
                item.getReview().getNote(),
                item.getReview().getNextDueAt());
    }
}
