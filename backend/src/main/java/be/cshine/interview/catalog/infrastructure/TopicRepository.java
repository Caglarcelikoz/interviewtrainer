package be.cshine.interview.catalog.infrastructure;

import be.cshine.interview.catalog.domain.Topic;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TopicRepository extends JpaRepository<Topic, UUID> {}
