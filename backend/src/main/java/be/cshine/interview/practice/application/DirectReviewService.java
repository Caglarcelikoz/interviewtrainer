package be.cshine.interview.practice.application;

import be.cshine.interview.catalog.application.QuestionCatalog;
import be.cshine.interview.practice.domain.DirectReview;
import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.practice.domain.StudyProgress;
import be.cshine.interview.practice.infrastructure.DirectReviewRepository;
import be.cshine.interview.practice.infrastructure.StudyProgressRepository;
import be.cshine.interview.shared.NotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DirectReviewService {

    private final DirectReviewRepository reviews;
    private final StudyProgressRepository progress;
    private final QuestionCatalog catalog;
    private final Clock clock;

    DirectReviewService(
            DirectReviewRepository reviews, StudyProgressRepository progress, QuestionCatalog catalog, Clock clock) {
        this.reviews = reviews;
        this.progress = progress;
        this.catalog = catalog;
        this.clock = clock;
    }

    /** Rating again shortly after corrects the first rating, so a wrong click or a repeated request counts once. */
    @Transactional
    public DirectReview review(UUID questionId, Rating rating) {
        if (!catalog.exists(questionId)) {
            throw new NotFoundException("Question", questionId);
        }
        Instant now = clock.instant();
        StudyProgress questionProgress =
                progress.findById(questionId).orElseGet(() -> new StudyProgress(questionId));

        Optional<DirectReview> correctable = reviews.findFirstByQuestionIdOrderByReviewedAtDesc(questionId)
                .filter(review -> review.canBeCorrected(questionProgress, now));
        if (correctable.isPresent()) {
            correctable.get().correct(questionProgress, rating);
            return correctable.get();
        }

        DirectReview review = new DirectReview(questionProgress, rating, now);
        progress.save(questionProgress);
        return reviews.save(review);
    }
}
