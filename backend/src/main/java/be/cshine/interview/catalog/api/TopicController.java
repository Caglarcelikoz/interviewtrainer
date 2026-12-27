package be.cshine.interview.catalog.api;

import be.cshine.interview.catalog.infrastructure.TopicRepository;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/topics")
class TopicController {

    public record TopicView(UUID id, String slug, String name, long activeQuestionCount) {}

    private final TopicRepository topics;

    TopicController(TopicRepository topics) {
        this.topics = topics;
    }

    @GetMapping
    List<TopicView> list() {
        return topics.findAllWithActiveCount().stream()
                .map(row -> new TopicView(row.getId(), row.getSlug(), row.getName(), row.getActiveQuestionCount()))
                .toList();
    }
}
