package be.cshine.interview.reporting.api;

import be.cshine.interview.practice.domain.Rating;
import be.cshine.interview.reporting.application.TopicProgress;
import be.cshine.interview.reporting.infrastructure.ProgressQueries;
import be.cshine.interview.reporting.infrastructure.ProgressQueries.PastReview;
import be.cshine.interview.reporting.infrastructure.ProgressQueries.PlannedDay;
import be.cshine.interview.reporting.infrastructure.ProgressQueries.QuestionProgress;
import be.cshine.interview.reporting.infrastructure.ProgressQueries.RecentRound;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/progress")
class ProgressController {

    private static final int ATTENTION_TOPICS = 3;
    private static final int RECENT_ROUNDS = 5;
    private static final int RECENT_REVIEWS = 20;

    private final ProgressQueries queries;
    private final Clock clock;

    ProgressController(ProgressQueries queries, Clock clock) {
        this.queries = queries;
        this.clock = clock;
    }

    @GetMapping("/summary")
    ProgressSummaryView summary() {
        Instant now = clock.instant();
        List<TopicProgress> topics = queries.topics(now);
        return new ProgressSummaryView(
                topics.stream().mapToInt(TopicProgress::active).sum(),
                topics.stream().mapToInt(TopicProgress::practiced).sum(),
                topics.stream().mapToInt(TopicProgress::dueNow).sum(),
                topics.stream().mapToInt(TopicProgress::weak).sum(),
                TopicProgress.needingAttention(topics, ATTENTION_TOPICS).stream()
                        .map(TopicProgressView::of)
                        .toList(),
                queries.planned(now),
                queries.recentRounds(RECENT_ROUNDS));
    }

    @GetMapping("/topics")
    List<TopicProgressView> topics() {
        return queries.topics(clock.instant()).stream().map(TopicProgressView::of).toList();
    }

    @GetMapping("/questions")
    List<QuestionProgress> questions() {
        return queries.questions();
    }

    /** Empty for a question that was never reviewed. */
    @GetMapping("/questions/{id}/reviews")
    List<PastReview> reviews(@PathVariable UUID id) {
        return queries.reviews(id, RECENT_REVIEWS);
    }

    record ProgressSummaryView(
            int active,
            int practiced,
            int dueNow,
            int weak,
            List<TopicProgressView> attention,
            List<PlannedDay> planned,
            List<RecentRound> recentRounds) {}

    record TopicProgressView(
            UUID topicId,
            String name,
            int active,
            int practiced,
            int dueNow,
            int weak,
            Double masteryPercent,
            Map<Rating, Integer> counts) {

        static TopicProgressView of(TopicProgress topic) {
            return new TopicProgressView(
                    topic.topicId(),
                    topic.name(),
                    topic.active(),
                    topic.practiced(),
                    topic.dueNow(),
                    topic.weak(),
                    topic.masteryPercent(),
                    topic.counts());
        }
    }
}
