package be.cshine.interview.practice.api;

import be.cshine.interview.catalog.domain.AnswerBlock;
import be.cshine.interview.catalog.domain.Diagram;
import be.cshine.interview.catalog.domain.QuestionSnapshot;
import be.cshine.interview.practice.domain.PracticeRound;
import be.cshine.interview.practice.domain.RoundItem;
import be.cshine.interview.practice.domain.RoundMode;
import be.cshine.interview.practice.domain.RoundStatus;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Shows only the current question. Later questions are never sent. */
record RoundView(
        UUID id, RoundMode mode, RoundStatus status, int size, long reviewedCount, ItemView currentItem) {

    static RoundView of(PracticeRound round) {
        return new RoundView(
                round.getId(),
                round.getMode(),
                round.getStatus(),
                round.getItems().size(),
                round.getItems().stream().filter(RoundItem::isReviewed).count(),
                round.currentItem().map(ItemView::of).orElse(null));
    }

    /** The explanation is null until the candidate opens it. */
    record ItemView(
            UUID id,
            UUID questionId,
            int position,
            String topicName,
            String prompt,
            String hint,
            Instant revealedAt,
            ExplanationView explanation) {

        static ItemView of(RoundItem item) {
            QuestionSnapshot question = item.getSnapshot();
            return new ItemView(
                    item.getId(),
                    item.getQuestionId(),
                    item.getPosition(),
                    question.topicName(),
                    question.prompt(),
                    question.hint(),
                    item.getRevealedAt(),
                    item.isRevealed() ? ExplanationView.of(question) : null);
        }
    }

    record ExplanationView(List<AnswerBlock> blocks, Diagram diagram, String sourceUrl) {

        static ExplanationView of(QuestionSnapshot question) {
            return new ExplanationView(question.blocks(), question.diagram(), question.sourceUrl());
        }
    }
}
