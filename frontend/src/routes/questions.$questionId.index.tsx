import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { questionQuery } from "~/features/catalog/queries";
import { Explanation } from "~/shared/explanation";

export const Route = createFileRoute("/questions/$questionId")({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(questionQuery(params.questionId));
  },
  component: QuestionPage,
});

function QuestionPage() {
  const { questionId } = Route.useParams();
  const { data: question } = useSuspenseQuery(questionQuery(questionId));
  return (
    <article className="page">
      <Link to="/questions" search={{ q: "", topicId: question.topicId, page: 1 }} className="link">
        Alle vragen over {question.topicName}
      </Link>
      <div className="question mt-6">
        <h1 className="title">{question.prompt}</h1>
        <p className="marker mt-4">{question.hint}</p>
      </div>
      {question.diagram?.steps && (
        <Link to="/system-design/oefenen/$key" params={{ key: question.id }} className="button mt-6">
          Ontwerp het eerst zelf
        </Link>
      )}
      <div className="mt-10">
        <Explanation key={question.id} explanation={question} />
      </div>
    </article>
  );
}
