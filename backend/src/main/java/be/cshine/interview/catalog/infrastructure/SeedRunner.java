package be.cshine.interview.catalog.infrastructure;

import be.cshine.interview.catalog.application.SeedImporter;
import java.nio.file.Path;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/** Runs the import at startup, after Flyway. Only active when interview.seed.enabled is true. */
@Component
@ConditionalOnProperty("interview.seed.enabled")
class SeedRunner implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(SeedRunner.class);

    private final SeedImporter importer;
    private final SeedProperties properties;

    SeedRunner(SeedImporter importer, SeedProperties properties) {
        this.importer = importer;
        this.properties = properties;
    }

    @Override
    public void run(ApplicationArguments args) {
        SeedImporter.Result result = importer.importFrom(Path.of(properties.path()));
        log.info(
                "Seed import: {} added, {} completed, {} unchanged",
                result.added(),
                result.completed(),
                result.unchanged());
    }
}
