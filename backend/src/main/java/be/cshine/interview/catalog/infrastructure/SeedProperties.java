package be.cshine.interview.catalog.infrastructure;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** The path is text because Spring's own conversion to Path rejects relative paths that start with "../". */
@ConfigurationProperties("interview.seed")
record SeedProperties(boolean enabled, String path) {}
