package be.cshine.interview.catalog.infrastructure;

import be.cshine.interview.catalog.application.QuestionFilter;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Plain SQL, because the filters are optional and PostgreSQL arrays are awkward in JPQL. */
@Component
public class QuestionFinder {

    private final JdbcClient jdbc;

    QuestionFinder(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<UUID> findActiveIds(QuestionFilter filter) {
        var sql = new StringBuilder("SELECT id FROM question WHERE archived_at IS NULL");
        if (!filter.topicIds().isEmpty()) {
            sql.append(" AND topic_id IN (:topicIds)");
        }
        if (!filter.tags().isEmpty()) {
            sql.append(" AND tags && CAST(ARRAY[:tags] AS text[])");
        }
        if (!filter.difficulties().isEmpty()) {
            sql.append(" AND difficulty IN (:difficulties)");
        }
        if (filter.favoriteOnly()) {
            sql.append(" AND favorite");
        }
        sql.append(" ORDER BY id");

        return jdbc.sql(sql.toString())
                .param("topicIds", filter.topicIds())
                .param("tags", filter.tags())
                .param("difficulties", filter.difficulties().stream().map(Enum::name).toList())
                .query(UUID.class)
                .list();
    }
}
