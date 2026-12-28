package be.cshine.interview.catalog.infrastructure;

import be.cshine.interview.catalog.domain.Topic;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface TopicRepository extends JpaRepository<Topic, UUID> {

    interface TopicWithCount {
        UUID getId();

        String getSlug();

        String getName();

        long getActiveQuestionCount();
    }

    @Query(
            """
            select t.id as id, t.slug as slug, t.name as name, count(q.id) as activeQuestionCount
            from Topic t left join Question q on q.topic = t and q.archivedAt is null
            group by t.id, t.slug, t.name, t.sortOrder
            order by t.sortOrder
            """)
    List<TopicWithCount> findAllWithActiveCount();

    Optional<Topic> findFirstByNameIgnoreCaseOrderBySortOrder(String name);

    @Modifying
    @Query("delete from Topic t where t.id = :id and not exists (select 1 from Question q where q.topic.id = :id)")
    void deleteIfEmpty(UUID id);

    @Query("select coalesce(max(t.sortOrder), 0) from Topic t")
    int findLastSortOrder();
}
