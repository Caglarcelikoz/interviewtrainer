package be.cshine.interview.catalog.application;

import be.cshine.interview.catalog.domain.Diagram;
import be.cshine.interview.catalog.domain.Question;
import be.cshine.interview.catalog.domain.Topic;
import be.cshine.interview.catalog.infrastructure.QuestionRepository;
import be.cshine.interview.catalog.infrastructure.TopicRepository;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Adds questions that are not in the database yet, except the ones the candidate deleted. Never deletes, and
 * changes an existing question only to add a walkthrough to a diagram that is still the same.
 */
@Service
public class SeedImporter {

    public record Result(int added, int completed, int unchanged) {}

    private final SeedFileReader reader;
    private final TopicRepository topics;
    private final QuestionRepository questions;
    private final Clock clock;

    SeedImporter(SeedFileReader reader, TopicRepository topics, QuestionRepository questions, Clock clock) {
        this.reader = reader;
        this.topics = topics;
        this.questions = questions;
        this.clock = clock;
    }

    @Transactional
    public Result importFrom(Path path) {
        List<SeedFileReader.Entry> entries = reader.read(path);
        Set<String> existingKeys = questions.findAllSourceKeys();
        Set<String> deletedKeys = questions.findDeletedSourceKeys();
        Map<String, Topic> topicsBySlug =
                topics.findAll().stream().collect(Collectors.toMap(Topic::getSlug, Function.identity()));
        Instant now = clock.instant();

        int added = 0;
        int completed = 0;
        for (SeedFileReader.Entry entry : entries) {
            SeedRecord seed = entry.source();
            if (deletedKeys.contains(seed.key())) {
                continue;
            }
            if (existingKeys.contains(seed.key())) {
                if (completeDiagram(entry, now)) {
                    completed++;
                }
                continue;
            }
            Topic topic = topicsBySlug.computeIfAbsent(
                    seed.chapter(), slug -> topics.save(new Topic(slug, seed.topic(), seed.topicOrder(), now)));
            questions.save(new Question(topic, seed.key(), entry.content(), now));
            added++;
        }
        return new Result(added, completed, entries.size() - added - completed);
    }

    private boolean completeDiagram(SeedFileReader.Entry entry, Instant now) {
        Diagram diagram = entry.content().diagram();
        return diagram != null
                && diagram.hasSteps()
                && questions
                        .findBySourceKey(entry.source().key())
                        .orElseThrow()
                        .addMissingSteps(diagram, now);
    }
}
