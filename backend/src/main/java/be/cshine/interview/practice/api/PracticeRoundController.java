package be.cshine.interview.practice.api;

import be.cshine.interview.practice.application.PracticeRoundService;
import be.cshine.interview.practice.domain.PracticeRound;
import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.practice.domain.Review;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.net.URI;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/rounds")
class PracticeRoundController {

    record PreviewView(int eligibleCount, int actualSize) {}

    record ReviewRequest(@NotNull Rating rating, @Size(max = 2000) String note) {}

    record ReviewView(UUID itemId, Rating rating, String note, Instant reviewedAt, Instant nextDueAt) {

        static ReviewView of(UUID itemId, Review review) {
            return new ReviewView(
                    itemId, review.getRating(), review.getNote(), review.getReviewedAt(), review.getNextDueAt());
        }
    }

    private final PracticeRoundService rounds;

    PracticeRoundController(PracticeRoundService rounds) {
        this.rounds = rounds;
    }

    @PostMapping("/preview")
    PreviewView preview(@Valid @RequestBody RoundRequest request) {
        int eligible = rounds.countEligible(request.mode(), request.filters());
        return new PreviewView(eligible, Math.min(eligible, request.size()));
    }

    @PostMapping
    ResponseEntity<RoundView> start(@Valid @RequestBody RoundRequest request) {
        PracticeRound round = rounds.start(request.mode(), request.filters(), request.size());
        return ResponseEntity.created(URI.create("/api/v1/rounds/" + round.getId())).body(RoundView.of(round));
    }

    @GetMapping("/active")
    ResponseEntity<RoundView> active() {
        return rounds.findActive()
                .map(round -> ResponseEntity.ok(RoundView.of(round)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/{id}")
    RoundView get(@PathVariable UUID id) {
        return RoundView.of(rounds.get(id));
    }

    @PutMapping("/{id}/items/{itemId}/reveal")
    RoundView.ItemView reveal(@PathVariable UUID id, @PathVariable UUID itemId) {
        return RoundView.ItemView.of(rounds.reveal(id, itemId));
    }

    @PutMapping("/{id}/items/{itemId}/review")
    ReviewView review(@PathVariable UUID id, @PathVariable UUID itemId, @Valid @RequestBody ReviewRequest request) {
        return ReviewView.of(itemId, rounds.review(id, itemId, request.rating(), request.note()));
    }

    @PostMapping("/{id}/abandon")
    RoundView abandon(@PathVariable UUID id) {
        return RoundView.of(rounds.abandon(id));
    }

    @GetMapping("/{id}/result")
    RoundResultView result(@PathVariable UUID id) {
        return RoundResultView.of(rounds.get(id));
    }
}
