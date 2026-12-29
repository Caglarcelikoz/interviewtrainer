package be.cshine.interview.practice.api;

import be.cshine.interview.practice.application.DirectReviewService;
import be.cshine.interview.practice.domain.DirectReview;
import be.cshine.interview.practice.domain.Rating;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import java.time.Instant;
import java.util.UUID;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/questions/{id}/reviews")
class DirectReviewController {

    record DirectReviewRequest(@NotNull Rating rating) {}

    record DirectReviewView(Rating rating, Instant reviewedAt, Instant nextDueAt) {

        static DirectReviewView of(DirectReview review) {
            return new DirectReviewView(review.getRating(), review.getReviewedAt(), review.getNextDueAt());
        }
    }

    private final DirectReviewService reviews;

    DirectReviewController(DirectReviewService reviews) {
        this.reviews = reviews;
    }

    @PostMapping
    DirectReviewView review(@PathVariable UUID id, @Valid @RequestBody DirectReviewRequest request) {
        return DirectReviewView.of(reviews.review(id, request.rating()));
    }
}
