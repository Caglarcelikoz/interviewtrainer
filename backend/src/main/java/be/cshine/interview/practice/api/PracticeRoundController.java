package be.cshine.interview.practice.api;

import be.cshine.interview.practice.application.PracticeRoundService;
import be.cshine.interview.practice.domain.PracticeRound;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/rounds")
class PracticeRoundController {

    record PreviewView(int eligibleCount, int actualSize) {}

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
}
