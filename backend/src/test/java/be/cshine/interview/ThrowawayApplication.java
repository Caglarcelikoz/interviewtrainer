package be.cshine.interview;

import org.springframework.boot.SpringApplication;

/**
 * Runs the app on an empty PostgreSQL that disappears afterwards. Used by the browser tests, so they never touch
 * your own progress. Start it with: ./mvnw spring-boot:test-run
 */
public class ThrowawayApplication {

    public static void main(String[] args) {
        SpringApplication.from(InterviewTrainerApplication::main)
                .with(PostgresTestConfiguration.class)
                .run(args);
    }
}
