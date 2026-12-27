package be.cshine.interview.catalog.application;

import be.cshine.interview.catalog.domain.QuestionContent;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/** Reads and validates a whole seed file, so a mistake is found before anything is saved. */
@Component
class SeedFileReader {

    record Entry(SeedRecord source, QuestionContent content) {}

    private final JsonMapper json;

    SeedFileReader(JsonMapper json) {
        this.json = json;
    }

    List<Entry> read(Path path) {
        List<String> lines = readLines(path);
        List<Entry> entries = new ArrayList<>();
        Set<String> keys = new HashSet<>();

        for (int i = 0; i < lines.size(); i++) {
            if (lines.get(i).isBlank()) {
                continue;
            }
            int lineNumber = i + 1;
            SeedRecord seed = parse(lines.get(i), lineNumber);
            if (!keys.add(seed.key())) {
                throw new SeedImportException("Line " + lineNumber + ": key " + seed.key() + " appears twice");
            }
            entries.add(new Entry(seed, validate(seed, lineNumber)));
        }
        return entries;
    }

    private List<String> readLines(Path path) {
        if (!Files.isRegularFile(path)) {
            throw new SeedImportException("Seed file not found: " + path.toAbsolutePath().normalize()
                    + ". Create it with: python3 scripts/export_questions.py");
        }
        try {
            return Files.readAllLines(path);
        } catch (IOException e) {
            throw new SeedImportException("Seed file cannot be read: " + path, e);
        }
    }

    private SeedRecord parse(String line, int lineNumber) {
        try {
            return json.readValue(line, SeedRecord.class);
        } catch (JacksonException e) {
            throw new SeedImportException("Line " + lineNumber + ": " + e.getOriginalMessage(), e);
        }
    }

    private QuestionContent validate(SeedRecord seed, int lineNumber) {
        try {
            return seed.content();
        } catch (IllegalArgumentException e) {
            throw new SeedImportException("Line " + lineNumber + " (" + seed.key() + "): " + e.getMessage(), e);
        }
    }
}
