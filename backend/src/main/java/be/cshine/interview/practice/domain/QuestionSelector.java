package be.cshine.interview.practice.domain;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.random.RandomGenerator;

/** Orders the questions that qualify for a round. The caller takes as many as it needs from the front. */
public final class QuestionSelector {

    private static final Comparator<StudyProgress> OLDEST_DUE_FIRST =
            Comparator.comparing(StudyProgress::getNextDueAt).thenComparing(StudyProgress::getQuestionId);

    private final Map<UUID, StudyProgress> progress;
    private final Instant now;
    private final RandomGenerator random;

    /** Questions without an entry in the progress map have never been reviewed. */
    public QuestionSelector(Map<UUID, StudyProgress> progress, Instant now, RandomGenerator random) {
        this.progress = progress;
        this.now = now;
        this.random = random;
    }

    /** For RETRY the caller passes only the weak questions of the source round. */
    public List<UUID> select(RoundMode mode, Collection<UUID> candidates) {
        return switch (mode) {
            case MIXED -> mixed(candidates);
            case DUE -> reviewed(candidates, p -> p.isDue(now));
            case WEAK -> reviewed(candidates, StudyProgress::isWeak);
            case RANDOM -> shuffled(candidates);
            case RETRY -> List.copyOf(candidates);
        };
    }

    private List<UUID> mixed(Collection<UUID> candidates) {
        List<UUID> result = new ArrayList<>(reviewed(candidates, p -> p.isDue(now)));
        result.addAll(shuffled(candidates.stream().filter(id -> !progress.containsKey(id)).toList()));
        result.addAll(reviewed(candidates, p -> !p.isDue(now)));
        return result;
    }

    private List<UUID> reviewed(Collection<UUID> candidates, Predicate<StudyProgress> condition) {
        return candidates.stream()
                .filter(progress::containsKey)
                .map(progress::get)
                .filter(condition)
                .sorted(OLDEST_DUE_FIRST)
                .map(StudyProgress::getQuestionId)
                .toList();
    }

    private List<UUID> shuffled(Collection<UUID> candidates) {
        List<UUID> result = new ArrayList<>(candidates);
        Collections.shuffle(result, random);
        return result;
    }
}
