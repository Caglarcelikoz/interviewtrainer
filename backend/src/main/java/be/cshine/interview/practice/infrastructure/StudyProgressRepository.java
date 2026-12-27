package be.cshine.interview.practice.infrastructure;

import be.cshine.interview.practice.domain.StudyProgress;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StudyProgressRepository extends JpaRepository<StudyProgress, UUID> {}
