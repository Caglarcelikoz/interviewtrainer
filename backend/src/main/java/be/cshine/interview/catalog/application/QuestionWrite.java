package be.cshine.interview.catalog.application;

import be.cshine.interview.catalog.domain.AnswerBlock;
import be.cshine.interview.catalog.domain.Diagram;
import be.cshine.interview.catalog.domain.Question;
import be.cshine.interview.catalog.domain.QuestionContent;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

/** What the candidate fills in. The topic is an existing one or a new name. A diagram cannot be changed here. */
public record QuestionWrite(
        UUID topicId,
        @Size(max = 100) String newTopicName,
        @NotBlank @Size(max = Question.MAX_PROMPT_LENGTH) String prompt,
        @Size(max = Question.MAX_HINT_LENGTH) String hint,
        @NotEmpty @Size(max = Question.MAX_BLOCKS) List<@NotNull AnswerBlock> blocks,
        @Pattern(regexp = "https://\\S+") String sourceUrl,
        @Size(max = QuestionContent.MAX_TAGS) List<@NotNull @Size(max = 50) String> tags) {

    @AssertTrue(message = "choose an existing topic or give the name of a new one")
    boolean isTopicValid() {
        return (topicId == null) != (newTopicName == null || newTopicName.isBlank());
    }

    QuestionContent content(Diagram diagram) {
        return new QuestionContent(prompt, hint, blocks, diagram, sourceUrl, tags);
    }
}
