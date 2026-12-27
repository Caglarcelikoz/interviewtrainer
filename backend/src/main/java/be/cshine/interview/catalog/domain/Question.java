package be.cshine.interview.catalog.domain;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.hibernate.annotations.DynamicUpdate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Aggregate root for the content of a question. Saves only the columns that changed, so an edit never writes back an
 * old value of the favourite or archive flag.
 */
@Entity
@DynamicUpdate
public class Question {

    public static final int MAX_PROMPT_LENGTH = 500;
    public static final int MAX_HINT_LENGTH = 300;
    public static final int MAX_BLOCKS = 100;

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    private Topic topic;

    /** Stable key of an imported question. Null for questions made in the app. */
    private String sourceKey;

    private String prompt;
    private String hint;

    @JdbcTypeCode(SqlTypes.JSON)
    private List<AnswerBlock> blocks;

    @JdbcTypeCode(SqlTypes.JSON)
    private Diagram diagram;

    private String sourceUrl;

    @Enumerated(EnumType.STRING)
    private Difficulty difficulty = Difficulty.UNSPECIFIED;

    @JdbcTypeCode(SqlTypes.ARRAY)
    private List<String> tags;

    private boolean favorite;
    private Instant archivedAt;

    @Version
    private Long version;

    private Instant createdAt;
    private Instant updatedAt;

    protected Question() {}

    public Question(Topic topic, String sourceKey, QuestionContent content, Instant now) {
        this.topic = topic;
        this.sourceKey = sourceKey;
        this.createdAt = now;
        apply(content, now);
    }

    public void edit(QuestionContent content, Instant now) {
        apply(content, now);
    }

    public void moveTo(Topic topic) {
        this.topic = topic;
    }

    /** Adds a walkthrough to a diagram that has none. Leaves a diagram alone that was changed or removed. */
    public boolean addMissingSteps(Diagram complete, Instant now) {
        if (diagram == null || diagram.hasSteps() || !diagram.looksLike(complete)) {
            return false;
        }
        diagram = complete;
        updatedAt = now;
        return true;
    }

    private void apply(QuestionContent content, Instant now) {
        this.prompt = content.prompt();
        this.hint = content.hint();
        this.blocks = content.blocks();
        this.diagram = content.diagram();
        this.sourceUrl = content.sourceUrl();
        this.tags = content.tags();
        this.updatedAt = now;
    }

    public UUID getId() {
        return id;
    }

    public Topic getTopic() {
        return topic;
    }

    public String getSourceKey() {
        return sourceKey;
    }

    public String getPrompt() {
        return prompt;
    }

    public String getHint() {
        return hint;
    }

    public List<AnswerBlock> getBlocks() {
        return blocks;
    }

    public Diagram getDiagram() {
        return diagram;
    }

    public String getSourceUrl() {
        return sourceUrl;
    }

    public Difficulty getDifficulty() {
        return difficulty;
    }

    public List<String> getTags() {
        return tags;
    }

    public boolean isFavorite() {
        return favorite;
    }

    public Instant getArchivedAt() {
        return archivedAt;
    }

    public Long getVersion() {
        return version;
    }
}
