package be.cshine.interview.catalog.infrastructure;

import be.cshine.interview.catalog.domain.Question;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface QuestionRepository extends JpaRepository<Question, UUID> {

    Optional<Question> findBySourceKey(String sourceKey);

    @Query("select q.sourceKey from Question q where q.sourceKey is not null")
    Set<String> findAllSourceKeys();

    @Query(value = "SELECT source_key FROM deleted_source_key", nativeQuery = true)
    Set<String> findDeletedSourceKeys();

    @Modifying
    @Query(value = "INSERT INTO deleted_source_key VALUES (:sourceKey, :now)", nativeQuery = true)
    void rememberDeleted(String sourceKey, Instant now);

    @Query("select q from Question q join fetch q.topic where q.id in :ids")
    List<Question> findAllWithTopic(Collection<UUID> ids);

    // The flags change without a new version, so an open editor does not get a conflict because of a favourite.

    @Modifying(clearAutomatically = true)
    @Query("update Question q set q.favorite = :favorite where q.id = :id")
    void setFavorite(UUID id, boolean favorite);

    @Modifying(clearAutomatically = true)
    @Query("update Question q set q.archivedAt = :now where q.id = :id and q.archivedAt is null")
    void archive(UUID id, Instant now);

    @Modifying(clearAutomatically = true)
    @Query("update Question q set q.archivedAt = null where q.id = :id")
    void restore(UUID id);
}
