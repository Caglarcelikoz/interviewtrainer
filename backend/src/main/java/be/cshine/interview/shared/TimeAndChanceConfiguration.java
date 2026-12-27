package be.cshine.interview.shared;

import java.time.Clock;
import java.time.ZoneOffset;
import java.util.Random;
import java.util.random.RandomGenerator;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Time and chance are injected, so tests can control them. */
@Configuration
class TimeAndChanceConfiguration {

    /** Milliseconds only: PostgreSQL drops nanoseconds, and a repeated request must return the same time. */
    @Bean
    Clock clock() {
        return Clock.tickMillis(ZoneOffset.UTC);
    }

    @Bean
    RandomGenerator random() {
        return new Random();
    }
}
