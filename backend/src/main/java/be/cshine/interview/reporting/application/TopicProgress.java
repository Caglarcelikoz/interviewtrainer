package be.cshine.interview.reporting.application;

import be.cshine.interview.practice.domain.Rating;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/** Coverage and mastery of one topic. Only active questions count, each with its latest rating. */
public record TopicProgress(
        UUID topicId, String name, int active, int practiced, int dueNow, Map<Rating, Integer> counts) {

    private static final Comparator<TopicProgress> MOST_ATTENTION_FIRST =
            Comparator.comparingInt(TopicProgress::weak).thenComparingInt(TopicProgress::dueNow).reversed();

    public int weak() {
        return counts.get(Rating.AGAIN) + counts.get(Rating.HARD);
    }

    /** With one decimal. Null when nothing is practised yet, because 0% would suggest a bad result. */
    public Double masteryPercent() {
        if (practiced == 0) {
            return null;
        }
        return Math.round(1000.0 * (practiced - weak()) / practiced) / 10.0;
    }

    /** Topics with the most weak questions, then those with the most questions that are due. */
    public static List<TopicProgress> needingAttention(List<TopicProgress> topics, int limit) {
        return topics.stream()
                .filter(topic -> topic.weak() > 0 || topic.dueNow() > 0)
                .sorted(MOST_ATTENTION_FIRST)
                .limit(limit)
                .toList();
    }
}
