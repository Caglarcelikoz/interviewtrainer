package be.cshine.interview.catalog.api;

import be.cshine.interview.catalog.application.QuestionCatalog;
import be.cshine.interview.catalog.application.QuestionPage;
import be.cshine.interview.catalog.application.QuestionSearch;
import be.cshine.interview.catalog.application.QuestionService;
import be.cshine.interview.catalog.application.QuestionWrite;
import be.cshine.interview.catalog.domain.AnswerBlock;
import be.cshine.interview.catalog.domain.Diagram;
import be.cshine.interview.catalog.domain.Question;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/questions")
class QuestionController {

    private final QuestionCatalog catalog;
    private final QuestionService questions;

    QuestionController(QuestionCatalog catalog, QuestionService questions) {
        this.catalog = catalog;
        this.questions = questions;
    }

    @GetMapping
    QuestionPage search(@Valid QuestionSearch search) {
        return catalog.search(search);
    }

    @GetMapping("/{id}")
    QuestionView get(@PathVariable UUID id) {
        return QuestionView.of(catalog.get(id));
    }

    @PostMapping
    ResponseEntity<QuestionView> create(@Valid @RequestBody QuestionWrite write) {
        QuestionView created = QuestionView.of(questions.create(write));
        return ResponseEntity.created(URI.create("/api/v1/questions/" + created.id())).body(created);
    }

    @PutMapping("/{id}")
    QuestionView edit(@PathVariable UUID id, @Valid @RequestBody QuestionEdit edit) {
        return QuestionView.of(questions.edit(id, edit.version(), edit.question()));
    }

    @PatchMapping("/{id}/flags")
    QuestionView setFlags(@PathVariable UUID id, @Valid @RequestBody QuestionFlags flags) {
        return QuestionView.of(questions.setFlags(id, flags.favorite(), flags.archived()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id) {
        questions.delete(id);
    }

    /** The version is the one the candidate started from. */
    record QuestionEdit(@NotNull Long version, @NotNull @Valid QuestionWrite question) {}

    record QuestionFlags(Boolean favorite, Boolean archived) {

        @AssertTrue(message = "at least one flag is required")
        boolean isAnyFlagGiven() {
            return favorite != null || archived != null;
        }
    }

    record QuestionView(
            UUID id,
            UUID topicId,
            String topicName,
            String prompt,
            String hint,
            List<AnswerBlock> blocks,
            Diagram diagram,
            String sourceUrl,
            List<String> tags,
            boolean favorite,
            boolean archived,
            long version) {

        static QuestionView of(Question question) {
            return new QuestionView(
                    question.getId(),
                    question.getTopic().getId(),
                    question.getTopic().getName(),
                    question.getPrompt(),
                    question.getHint(),
                    question.getBlocks(),
                    question.getDiagram(),
                    question.getSourceUrl(),
                    question.getTags(),
                    question.isFavorite(),
                    question.getArchivedAt() != null,
                    question.getVersion());
        }
    }
}
