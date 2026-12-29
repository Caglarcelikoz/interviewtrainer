package be.cshine.interview.reporting.infrastructure;

import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.reporting.application.TopicProgress;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/** Reads the tables of the other modules in one query per question we ask. Never writes. */
@Component
public class ProgressQueries {

    /** A planned day is a day on the calendar of the candidate. */
    private static final ZoneId ZONE = ZoneId.of("Europe/Brussels");

    private static final String COUNTS =
            """
            count(*) FILTER (WHERE %1$s = 'AGAIN') AS again,
            count(*) FILTER (WHERE %1$s = 'HARD') AS hard,
            count(*) FILTER (WHERE %1$s = 'GOOD') AS good,
            count(*) FILTER (WHERE %1$s = 'EASY') AS easy
            """;

    public record PlannedDay(LocalDate day, int count) {}

    public record RecentRound(UUID id, Instant endedAt, int size, Map<Rating, Integer> counts) {}

    public record QuestionProgress(UUID questionId, Rating lastRating, int attempts, Instant nextDueAt) {}

    /** The round is null for a review that was given outside one. */
    public record PastReview(UUID roundId, Rating rating, String note, Instant reviewedAt) {}

    private final JdbcClient jdbc;

    ProgressQueries(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public List<TopicProgress> topics(Instant now) {
        return jdbc.sql(
                        """
                        SELECT t.id, t.name, count(*) AS active, count(p.question_id) AS practiced,
                               count(*) FILTER (WHERE p.next_due_at <= :now) AS due_now,
                               %s
                        FROM topic t
                        JOIN question q ON q.topic_id = t.id AND q.archived_at IS NULL
                        LEFT JOIN study_progress p ON p.question_id = q.id
                        GROUP BY t.id, t.name, t.sort_order
                        ORDER BY t.sort_order
                        """
                                .formatted(COUNTS.formatted("p.last_rating")))
                .param("now", now.atOffset(ZoneOffset.UTC))
                .query((row, index) -> new TopicProgress(
                        row.getObject("id", UUID.class),
                        row.getString("name"),
                        row.getInt("active"),
                        row.getInt("practiced"),
                        row.getInt("due_now"),
                        counts(row)))
                .list();
    }

    /** Repetitions that are not due yet, by day. */
    public List<PlannedDay> planned(Instant now) {
        return jdbc.sql(
                        """
                        SELECT CAST(p.next_due_at AT TIME ZONE :zone AS date) AS day, count(*) AS count
                        FROM study_progress p
                        JOIN question q ON q.id = p.question_id AND q.archived_at IS NULL
                        WHERE p.next_due_at > :now
                        GROUP BY 1
                        ORDER BY 1
                        """)
                .param("zone", ZONE.getId())
                .param("now", now.atOffset(ZoneOffset.UTC))
                .query((row, index) -> new PlannedDay(row.getObject("day", LocalDate.class), row.getInt("count")))
                .list();
    }

    /** History stays as it was, also when a question is archived later. */
    public List<RecentRound> recentRounds(int limit) {
        return jdbc.sql(
                        """
                        SELECT r.id, r.ended_at, count(*) AS size, %s
                        FROM practice_round r
                        JOIN round_item i ON i.round_id = r.id
                        JOIN review v ON v.round_item_id = i.id
                        WHERE r.status = 'COMPLETED'
                        GROUP BY r.id, r.ended_at
                        ORDER BY r.ended_at DESC, r.id
                        LIMIT :limit
                        """
                                .formatted(COUNTS.formatted("v.rating")))
                .param("limit", limit)
                .query((row, index) -> new RecentRound(
                        row.getObject("id", UUID.class), instant(row, "ended_at"), row.getInt("size"), counts(row)))
                .list();
    }

    public List<QuestionProgress> questions() {
        return jdbc.sql("SELECT question_id, last_rating, attempts, next_due_at FROM study_progress ORDER BY question_id")
                .query((row, index) -> new QuestionProgress(
                        row.getObject("question_id", UUID.class),
                        Rating.valueOf(row.getString("last_rating")),
                        row.getInt("attempts"),
                        instant(row, "next_due_at")))
                .list();
    }

    /** Newest first. */
    public List<PastReview> reviews(UUID questionId, int limit) {
        return jdbc.sql(
                        """
                        SELECT v.id, i.round_id, v.rating, v.note, v.reviewed_at
                        FROM review v JOIN round_item i ON i.id = v.round_item_id
                        WHERE i.question_id = :questionId
                        UNION ALL
                        SELECT d.id, NULL, d.rating, NULL, d.reviewed_at
                        FROM direct_review d
                        WHERE d.question_id = :questionId
                        ORDER BY reviewed_at DESC, id
                        LIMIT :limit
                        """)
                .param("questionId", questionId)
                .param("limit", limit)
                .query((row, index) -> new PastReview(
                        row.getObject("round_id", UUID.class),
                        Rating.valueOf(row.getString("rating")),
                        row.getString("note"),
                        instant(row, "reviewed_at")))
                .list();
    }

    private static Map<Rating, Integer> counts(ResultSet row) throws SQLException {
        Map<Rating, Integer> counts = new EnumMap<>(Rating.class);
        for (Rating rating : Rating.values()) {
            counts.put(rating, row.getInt(rating.name().toLowerCase()));
        }
        return counts;
    }

    private static Instant instant(ResultSet row, String column) throws SQLException {
        return row.getObject(column, OffsetDateTime.class).toInstant();
    }
}
