package be.cshine.interview.catalog;

import static org.assertj.core.api.Assertions.assertThat;

import be.cshine.interview.PostgresTestConfiguration;
import be.cshine.interview.catalog.infrastructure.QuestionRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;

/** Starts the app the way a developer does, including the seed path from the local profile. */
@SpringBootTest(properties = {"SEED_ENABLED=true", "SEED_PATH=../seed/sample/questions.jsonl"})
@ActiveProfiles("local")
@Import(PostgresTestConfiguration.class)
class LocalStartupTest {

    @Autowired QuestionRepository questions;

    @Test
    void fillsAnEmptyDatabaseAtStartup() {
        assertThat(questions.count()).isEqualTo(48);
    }
}
