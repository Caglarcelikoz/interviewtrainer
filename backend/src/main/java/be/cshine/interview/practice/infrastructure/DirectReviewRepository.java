package be.cshine.interview.practice.infrastructure;

import be.cshine.interview.practice.domain.DirectReview;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DirectReviewRepository extends JpaRepository<DirectReview, UUID> {

    Optional<DirectReview> findFirstByQuestionIdOrderByReviewedAtDesc(UUID questionId);
}
