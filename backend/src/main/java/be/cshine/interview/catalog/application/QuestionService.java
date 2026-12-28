package be.cshine.interview.catalog.application;

import be.cshine.interview.catalog.domain.Question;
import be.cshine.interview.catalog.domain.Topic;
import be.cshine.interview.catalog.infrastructure.QuestionRepository;
import be.cshine.interview.catalog.infrastructure.TopicRepository;
import be.cshine.interview.shared.NotFoundException;
import java.time.Clock;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Everything the candidate can change in the catalog. Rounds keep their own snapshot, so they never notice. */
@Service
public class QuestionService {

    private final QuestionRepository questions;
    private final TopicRepository topics;
    private final Clock clock;

    QuestionService(QuestionRepository questions, TopicRepository topics, Clock clock) {
        this.questions = questions;
        this.topics = topics;
        this.clock = clock;
    }

    @Transactional
    public Question create(QuestionWrite write) {
        return questions.saveAndFlush(new Question(topicOf(write), null, write.content(null), clock.instant()));
    }

    /** Two edits at the same moment both pass the comparison. The version column then lets only one of them commit. */
    @Transactional
    public Question edit(UUID id, long expectedVersion, QuestionWrite write) {
        Question question = find(id);
        if (question.getVersion() != expectedVersion) {
            throw new StaleVersionException(id);
        }
        question.moveTo(topicOf(write));
        question.edit(write.content(question.getDiagram()), clock.instant());
        return questions.saveAndFlush(question);
    }

    /** Null leaves a flag as it is. Setting a flag again changes nothing, so this needs no version. */
    @Transactional
    public Question setFlags(UUID id, Boolean favorite, Boolean archived) {
        if (favorite != null) {
            questions.setFavorite(id, favorite);
        }
        if (Boolean.TRUE.equals(archived)) {
            questions.archive(id, clock.instant());
        }
        if (Boolean.FALSE.equals(archived)) {
            questions.restore(id);
        }
        return find(id);
    }

    /** Also removes the progress of the question, and its topic when nothing else is in it. Past rounds stay. */
    @Transactional
    public void delete(UUID id) {
        Question question = find(id);
        questions.delete(question);
        questions.flush();
        if (question.getSourceKey() != null) {
            questions.rememberDeleted(question.getSourceKey(), clock.instant());
        }
        topics.deleteIfEmpty(question.getTopic().getId());
    }

    private Question find(UUID id) {
        return questions.findAllWithTopic(List.of(id)).stream()
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Question", id));
    }

    private Topic topicOf(QuestionWrite write) {
        if (write.topicId() != null) {
            return topics.findById(write.topicId())
                    .orElseThrow(() -> new NotFoundException("Topic", write.topicId()));
        }
        String name = write.newTopicName().strip();
        return topics.findFirstByNameIgnoreCaseOrderBySortOrder(name)
                // The slug is the key of imported topics. This one never matches a chapter in a seed file.
                .orElseGet(() -> topics.save(new Topic(
                        "own-" + UUID.randomUUID(), name, topics.findLastSortOrder() + 1, clock.instant())));
    }
}
