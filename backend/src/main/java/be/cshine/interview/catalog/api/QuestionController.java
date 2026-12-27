package be.cshine.interview.catalog.api;

import be.cshine.interview.catalog.application.QuestionCatalog;
import be.cshine.interview.catalog.application.QuestionPage;
import be.cshine.interview.catalog.application.QuestionSearch;
import be.cshine.interview.catalog.domain.AnswerBlock;
import be.cshine.interview.catalog.domain.Diagram;
import be.cshine.interview.catalog.domain.Question;
import jakarta.validation.Valid;
import java.util.List;
import java.util.UUID;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/questions")
class QuestionController {

    private final QuestionCatalog catalog;

    QuestionController(QuestionCatalog catalog) {
        this.catalog = catalog;
    }

    @GetMapping
    QuestionPage search(@Valid QuestionSearch search) {
        return catalog.search(search);
    }

    @GetMapping("/{id}")
    QuestionView get(@PathVariable UUID id) {
        return QuestionView.of(catalog.get(id));
    }

    record QuestionView(
            UUID id,
            UUID topicId,
            String topicName,
            String prompt,
            String hint,
            List<AnswerBlock> blocks,
            Diagram diagram,
            String sourceUrl) {

        static QuestionView of(Question question) {
            return new QuestionView(
                    question.getId(),
                    question.getTopic().getId(),
                    question.getTopic().getName(),
                    question.getPrompt(),
                    question.getHint(),
                    question.getBlocks(),
                    question.getDiagram(),
                    question.getSourceUrl());
        }
    }
}
