import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { questionQuery, topicsQuery } from "~/features/catalog/queries";
import { QuestionForm } from "~/features/catalog/question-form";

export const Route = createFileRoute("/questions/$questionId/edit")({
  loader: ({ context: { queryClient }, params }) =>
    Promise.all([
      queryClient.query({ ...topicsQuery, staleTime: "static" }),
      queryClient.query({ ...questionQuery(params.questionId), staleTime: 0 }),
    ]),
  component: EditQuestionPage,
});

function EditQuestionPage() {
  const { questionId } = Route.useParams();
  const { data: topics } = useSuspenseQuery(topicsQuery);
  const { data: current } = useSuspenseQuery(questionQuery(questionId));
  // The form keeps the version it was opened with. A refresh in the background must not replace what is being typed.
  const [opened, setOpened] = useState(current);
  return <QuestionForm key={opened.version} topics={topics} question={opened} onTakeLatest={setOpened} />;
}
