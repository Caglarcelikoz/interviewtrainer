package be.cshine.interview.practice.infrastructure;

import be.cshine.interview.practice.domain.PracticeRound;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface PracticeRoundRepository extends JpaRepository<PracticeRound, UUID> {

    /** Loads the whole round in one query. */
    @Query(
            """
            select r from PracticeRound r
            left join fetch r.items i left join fetch i.review
            where r.id = :id
            """)
    Optional<PracticeRound> findWithItems(UUID id);

    /** Makes other transactions wait. Load the items after this, so they include what the previous one saved. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from PracticeRound r where r.id = :id")
    Optional<PracticeRound> lock(UUID id);

    @Query("select r.id from PracticeRound r where r.status = RoundStatus.ACTIVE")
    Optional<UUID> findActiveId();

    /** The questions rated Again or Hard in a completed round, in their original order. */
    @Query(
            """
            select i.questionId from RoundItem i join i.review v
            where i.round.id = :roundId and i.round.status = RoundStatus.COMPLETED
            and v.rating in (Rating.AGAIN, Rating.HARD)
            order by i.position
            """)
    List<UUID> findWeakQuestionIds(UUID roundId);
}
