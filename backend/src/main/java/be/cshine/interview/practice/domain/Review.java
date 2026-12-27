package be.cshine.interview.practice.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

/** The candidate's own judgement of one answer. Never changes after it is saved. */
@Entity
public class Review {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "round_item_id")
    private RoundItem item;

    @Enumerated(EnumType.STRING)
    private Rating rating;

    private String note;
    private Instant reviewedAt;
    private Instant nextDueAt;

    protected Review() {}

    Review(RoundItem item, Rating rating, String note, Instant reviewedAt, Instant nextDueAt) {
        this.item = item;
        this.rating = rating;
        this.note = note;
        this.reviewedAt = reviewedAt;
        this.nextDueAt = nextDueAt;
    }

    boolean hasSameContent(Rating otherRating, String otherNote) {
        return rating == otherRating && Objects.equals(note, otherNote);
    }

    public Rating getRating() {
        return rating;
    }

    public String getNote() {
        return note;
    }

    public Instant getReviewedAt() {
        return reviewedAt;
    }

    public Instant getNextDueAt() {
        return nextDueAt;
    }
}
