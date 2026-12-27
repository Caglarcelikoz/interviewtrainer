package be.cshine.interview.catalog.infrastructure;

import be.cshine.interview.catalog.domain.Question;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface QuestionRepository extends JpaRepository<Question, UUID> {

    Optional<Question> findBySourceKey(String sourceKey);

    @Query("select q.sourceKey from Question q where q.sourceKey is not null")
    Set<String> findAllSourceKeys();

    @Query("select q from Question q join fetch q.topic where q.id in :ids")
    List<Question> findAllWithTopic(Collection<UUID> ids);
}
