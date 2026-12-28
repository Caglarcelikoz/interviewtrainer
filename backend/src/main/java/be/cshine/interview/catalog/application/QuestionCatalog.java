package be.cshine.interview.catalog.application;

import be.cshine.interview.catalog.domain.Question;
import be.cshine.interview.catalog.domain.QuestionSnapshot;
import be.cshine.interview.catalog.infrastructure.QuestionFinder;
import be.cshine.interview.catalog.infrastructure.QuestionRepository;
import be.cshine.interview.shared.NotFoundException;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What other modules may ask the catalog. It knows nothing about practice rounds. */
@Service
public class QuestionCatalog {

    private final QuestionFinder finder;
    private final QuestionRepository questions;

    QuestionCatalog(QuestionFinder finder, QuestionRepository questions) {
        this.finder = finder;
        this.questions = questions;
    }

    @Transactional(readOnly = true)
    public List<UUID> findActiveIds(QuestionFilter filter) {
        return finder.findActiveIds(filter);
    }

    /** Best matches first, then in the order of their topics. */
    @Transactional(readOnly = true)
    public QuestionPage search(QuestionSearch search) {
        return finder.search(search);
    }

    @Transactional(readOnly = true)
    public Question get(UUID id) {
        return questions.findAllWithTopic(List.of(id)).stream()
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Question", id));
    }

    @Transactional(readOnly = true)
    public boolean exists(UUID id) {
        return questions.existsById(id);
    }

    /** Returns the snapshots in the order of the given ids. */
    @Transactional(readOnly = true)
    public List<QuestionSnapshot> takeSnapshots(List<UUID> ids) {
        Map<UUID, Question> byId = questions.findAllWithTopic(ids).stream()
                .collect(Collectors.toMap(Question::getId, Function.identity()));
        return ids.stream().map(byId::get).map(QuestionSnapshot::of).toList();
    }
}
