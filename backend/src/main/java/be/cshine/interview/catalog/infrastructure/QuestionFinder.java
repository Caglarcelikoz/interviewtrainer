package be.cshine.interview.catalog.infrastructure;

import be.cshine.interview.catalog.application.QuestionFilter;
import be.cshine.interview.catalog.application.QuestionPage;
import be.cshine.interview.catalog.application.QuestionPage.QuestionRow;
import be.cshine.interview.catalog.application.QuestionSearch;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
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

    /** Every word has to appear somewhere in the question: its topic, prompt, hint or explanation. */
    public QuestionPage search(QuestionSearch search) {
        var from = new StringBuilder(
                " FROM question q JOIN topic t ON t.id = q.topic_id WHERE q.archived_at IS "
                        + (search.archived() ? "NOT NULL" : "NULL"));
        Map<String, Object> params = new HashMap<>();
        if (search.topicId() != null) {
            from.append(" AND q.topic_id = :topicId");
            params.put("topicId", search.topicId());
        }
        if (search.favorite()) {
            from.append(" AND q.favorite");
        }
        if (search.tag() != null) {
            from.append(" AND :tag = ANY (q.tags)");
            params.put("tag", search.tag());
        }
        String[] words = search.q().isEmpty() ? new String[0] : search.q().split("\\s+");
        var bestMatchFirst = new StringBuilder();
        for (int i = 0; i < words.length; i++) {
            bestMatchFirst
                    .append(i == 0 ? "" : " + ")
                    .append("CAST(q.prompt ILIKE :word%d AS integer)".formatted(i));
            from.append(
                    """
                     AND (concat_ws(' ', t.name, q.prompt, q.hint) ILIKE :word%1$d
                          OR EXISTS (SELECT 1 FROM jsonb_array_elements(q.blocks) block
                                     WHERE concat_ws(' ', block ->> 'label', block ->> 'text') ILIKE :word%1$d))
                    """
                            .formatted(i));
            params.put("word" + i, "%" + escapeWildcards(words[i]) + "%");
        }

        if (words.length > 0) {
            bestMatchFirst.append(" DESC, ");
        }

        long total = jdbc.sql("SELECT count(*)" + from).params(params).query(Long.class).single();
        List<QuestionRow> items = jdbc.sql("SELECT q.id, q.topic_id, t.name AS topic_name, q.prompt, q.favorite" + from
                        // The id makes the order complete, so a question never appears on two pages.
                        + " ORDER BY " + bestMatchFirst + "t.sort_order, q.source_key NULLS LAST, q.created_at, q.id"
                        + " LIMIT :size OFFSET :offset")
                .params(params)
                .param("size", search.size())
                .param("offset", search.offset())
                .query(QuestionRow.class)
                .list();
        return new QuestionPage(items, search.page(), search.size(), total);
    }

    /** So that searching for "%" or "snake_case" looks for exactly that text. */
    private static String escapeWildcards(String word) {
        return word.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
    }
}
