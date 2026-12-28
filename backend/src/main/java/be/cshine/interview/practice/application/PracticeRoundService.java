package be.cshine.interview.practice.application;

import be.cshine.interview.catalog.application.QuestionCatalog;
import be.cshine.interview.catalog.application.QuestionFilter;
import be.cshine.interview.practice.domain.PracticeRound;
import be.cshine.interview.practice.domain.QuestionSelector;
import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.practice.domain.Review;
import be.cshine.interview.practice.domain.RoundFilters;
import be.cshine.interview.practice.domain.RoundItem;
import be.cshine.interview.practice.domain.RoundMode;
import be.cshine.interview.practice.domain.StudyProgress;
import be.cshine.interview.practice.infrastructure.PracticeRoundRepository;
import be.cshine.interview.practice.infrastructure.StudyProgressRepository;
import be.cshine.interview.shared.NotFoundException;
import java.time.Clock;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.random.RandomGenerator;
import java.util.stream.Collectors;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class PracticeRoundService {

    private static final String ONE_ACTIVE_ROUND = "one_active_round";

    private final PracticeRoundRepository rounds;
    private final StudyProgressRepository progress;
    private final QuestionCatalog catalog;
    private final TransactionTemplate transaction;
    private final Clock clock;
    private final RandomGenerator random;

    PracticeRoundService(
            PracticeRoundRepository rounds,
            StudyProgressRepository progress,
            QuestionCatalog catalog,
            TransactionTemplate transaction,
            Clock clock,
            RandomGenerator random) {
        this.rounds = rounds;
        this.progress = progress;
        this.catalog = catalog;
        this.transaction = transaction;
        this.clock = clock;
        this.random = random;
    }

    /** How many questions match, without starting anything. */
    @Transactional(readOnly = true)
    public int countEligible(RoundMode mode, RoundFilters filters) {
        return select(mode, filters).size();
    }

    /**
     * Not @Transactional itself: after a unique violation PostgreSQL refuses every further query in that
     * transaction, so the existing round is looked up in a new one.
     */
    public PracticeRound start(RoundMode mode, RoundFilters filters, int size) {
        try {
            return transaction.execute(status -> create(mode, filters, size));
        } catch (DataIntegrityViolationException e) {
            if (e.getCause() instanceof ConstraintViolationException violation
                    && ONE_ACTIVE_ROUND.equals(violation.getConstraintName())) {
                throw new RoundActiveException(rounds.findActiveId().orElseThrow(() -> e));
            }
            throw e;
        }
    }

    private PracticeRound create(RoundMode mode, RoundFilters filters, int size) {
        List<UUID> selected = select(mode, filters).stream().limit(size).toList();
        if (selected.isEmpty()) {
            throw new NoEligibleQuestionsException();
        }
        return rounds.saveAndFlush(
                new PracticeRound(mode, filters, catalog.takeSnapshots(selected), clock.instant()));
    }

    private List<UUID> select(RoundMode mode, RoundFilters filters) {
        List<UUID> candidates = catalog.findActiveIds(new QuestionFilter(
                filters.topicIds(), filters.tags(), filters.difficulties(), filters.favoriteOnly()));
        if (mode == RoundMode.RETRY) {
            Set<UUID> active = new HashSet<>(candidates);
            candidates = rounds.findWeakQuestionIds(filters.sourceRoundId()).stream()
                    .filter(active::contains)
                    .toList();
        }
        Map<UUID, StudyProgress> known = progress.findAll().stream()
                .collect(Collectors.toMap(StudyProgress::getQuestionId, Function.identity()));
        return new QuestionSelector(known, clock.instant(), random).select(mode, candidates);
    }

    @Transactional(readOnly = true)
    public Optional<PracticeRound> findActive() {
        return rounds.findActiveId().flatMap(rounds::findWithItems);
    }

    @Transactional(readOnly = true)
    public PracticeRound get(UUID id) {
        return rounds.findWithItems(id).orElseThrow(() -> new NotFoundException("Round", id));
    }

    @Transactional
    public RoundItem reveal(UUID roundId, UUID itemId) {
        return lockAndLoad(roundId).reveal(itemId, clock.instant());
    }

    /**
     * Saves the review, the study progress and the end of the round together. A client that got no answer can
     * send the same review again: it gets the stored one back and nothing is counted twice.
     */
    @Transactional
    public Review review(UUID roundId, UUID itemId, Rating rating, String note) {
        PracticeRound round = lockAndLoad(roundId);
        String cleanNote = note == null || note.isBlank() ? null : note.strip();

        Optional<Review> repeated = round.findRepeatedReview(itemId, rating, cleanNote);
        if (repeated.isPresent()) {
            return repeated.get();
        }

        Instant now = clock.instant();
        UUID questionId = round.requireReviewable(itemId).getQuestionId();
        StudyProgress questionProgress =
                progress.findById(questionId).orElseGet(() -> new StudyProgress(questionId));
        Instant nextDueAt = questionProgress.record(rating, now);
        // The question can be deleted while its round is still active. The round goes on with its own copy.
        if (catalog.exists(questionId)) {
            progress.save(questionProgress);
        }
        return round.review(itemId, rating, cleanNote, now, nextDueAt);
    }

    @Transactional
    public PracticeRound abandon(UUID roundId) {
        PracticeRound round = lockAndLoad(roundId);
        round.abandon(clock.instant());
        return round;
    }

    /** The lock comes first. Only then are the items read, so a waiting request sees what the first one saved. */
    private PracticeRound lockAndLoad(UUID id) {
        rounds.lock(id);
        return get(id);
    }
}
