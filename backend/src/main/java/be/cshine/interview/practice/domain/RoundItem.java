package be.cshine.interview.practice.domain;

import be.cshine.interview.catalog.domain.QuestionSnapshot;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToOne;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** One question within a round. Only the round may change it. */
@Entity
public class RoundItem {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private PracticeRound round;

    private UUID questionId;
    private int position;

    @JdbcTypeCode(SqlTypes.JSON)
    private QuestionSnapshot snapshot;

    private Instant revealedAt;

    @OneToOne(mappedBy = "item", cascade = CascadeType.PERSIST)
    private Review review;

    protected RoundItem() {}

    RoundItem(PracticeRound round, int position, QuestionSnapshot snapshot) {
        this.round = round;
        this.position = position;
        this.snapshot = snapshot;
        this.questionId = snapshot.questionId();
    }

    void reveal(Instant now) {
        revealedAt = now;
    }

    void setReview(Review review) {
        this.review = review;
    }

    public UUID getId() {
        return id;
    }

    public UUID getQuestionId() {
        return questionId;
    }

    public int getPosition() {
        return position;
    }

    public QuestionSnapshot getSnapshot() {
        return snapshot;
    }

    public boolean isRevealed() {
        return revealedAt != null;
    }

    public Instant getRevealedAt() {
        return revealedAt;
    }

    public boolean isReviewed() {
        return review != null;
    }

    public Review getReview() {
        return review;
    }
}
