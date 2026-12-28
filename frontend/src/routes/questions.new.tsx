import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { topicsQuery } from "~/features/catalog/queries";
import { QuestionForm } from "~/features/catalog/question-form";

export const Route = createFileRoute("/questions/new")({
  validateSearch: z.object({ topicId: z.uuid().optional().catch(undefined) }),
  loader: ({ context }) => context.queryClient.query({ ...topicsQuery, staleTime: "static" }),
  component: NewQuestionPage,
});

function NewQuestionPage() {
  const { topicId } = Route.useSearch();
  const { data: topics } = useSuspenseQuery(topicsQuery);
  return <QuestionForm topics={topics} topicId={topics.find(({ id }) => id === topicId)?.id} />;
}
