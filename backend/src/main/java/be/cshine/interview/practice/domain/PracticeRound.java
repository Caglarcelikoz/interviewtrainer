package be.cshine.interview.practice.domain;

import be.cshine.interview.catalog.domain.QuestionSnapshot;
import be.cshine.interview.practice.domain.RoundConflictException.Code;
import be.cshine.interview.shared.NotFoundException;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Aggregate root of practice. Guards which question is up and what may happen to it. */
@Entity
public class PracticeRound {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Enumerated(EnumType.STRING)
    private RoundMode mode;

    @JdbcTypeCode(SqlTypes.JSON)
    private RoundFilters filters;

    @Enumerated(EnumType.STRING)
    private RoundStatus status;

    private Instant startedAt;
    private Instant endedAt;

    @OneToMany(mappedBy = "round", cascade = CascadeType.PERSIST)
    @OrderBy("position")
    private List<RoundItem> items = new ArrayList<>();

    protected PracticeRound() {}

    public PracticeRound(RoundMode mode, RoundFilters filters, List<QuestionSnapshot> questions, Instant now) {
        if (questions.isEmpty()) {
            throw new IllegalArgumentException("a round needs at least one question");
        }
        this.mode = mode;
        this.filters = filters;
        this.status = RoundStatus.ACTIVE;
        this.startedAt = now;
        for (QuestionSnapshot question : questions) {
            items.add(new RoundItem(this, items.size() + 1, question));
        }
    }

    /** The first question without a review, or empty when the round has ended. */
    public Optional<RoundItem> currentItem() {
        if (status != RoundStatus.ACTIVE) {
            return Optional.empty();
        }
        return items.stream().filter(item -> !item.isReviewed()).findFirst();
    }

    /** Opens the explanation. Doing it again changes nothing. */
    public RoundItem reveal(UUID itemId, Instant now) {
        RoundItem item = item(itemId);
        if (!item.isRevealed()) {
            requireCurrent(item);
            item.reveal(now);
        }
        return item;
    }

    /** Finds the review if this exact request was handled before. A different one for the same item is refused. */
    public Optional<Review> findRepeatedReview(UUID itemId, Rating rating, String note) {
        Review existing = item(itemId).getReview();
        if (existing != null && !existing.hasSameContent(rating, note)) {
            throw new RoundConflictException(Code.ALREADY_REVIEWED);
        }
        return Optional.ofNullable(existing);
    }

    public RoundItem requireReviewable(UUID itemId) {
        RoundItem item = item(itemId);
        requireCurrent(item);
        if (!item.isRevealed()) {
            throw new RoundConflictException(Code.NOT_REVEALED);
        }
        return item;
    }

    /** Saves the review and ends the round after the last question. */
    public Review review(UUID itemId, Rating rating, String note, Instant now, Instant nextDueAt) {
        RoundItem item = requireReviewable(itemId);
        Review review = new Review(item, rating, note, now, nextDueAt);
        item.setReview(review);
        if (items.stream().allMatch(RoundItem::isReviewed)) {
            end(RoundStatus.COMPLETED, now);
        }
        return review;
    }

    /** Stops early. Reviews already given keep counting. */
    public void abandon(Instant now) {
        if (status == RoundStatus.COMPLETED) {
            throw new RoundConflictException(Code.ROUND_CLOSED);
        }
        if (status == RoundStatus.ACTIVE) {
            end(RoundStatus.ABANDONED, now);
        }
    }

    private void end(RoundStatus newStatus, Instant now) {
        status = newStatus;
        endedAt = now;
    }

    private RoundItem item(UUID itemId) {
        return items.stream()
                .filter(item -> item.getId().equals(itemId))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Round item", itemId));
    }

    private void requireCurrent(RoundItem item) {
        RoundItem current = currentItem().orElseThrow(() -> new RoundConflictException(Code.ROUND_CLOSED));
        if (current != item) {
            throw new RoundConflictException(Code.ITEM_OUT_OF_ORDER);
        }
    }

    public UUID getId() {
        return id;
    }

    public RoundMode getMode() {
        return mode;
    }

    public RoundStatus getStatus() {
        return status;
    }

    public Instant getStartedAt() {
        return startedAt;
    }

    public Instant getEndedAt() {
        return endedAt;
    }

    public List<RoundItem> getItems() {
        return List.copyOf(items);
    }
}
