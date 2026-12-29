import { noop, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { DeleteQuestion } from "~/features/catalog/delete-question";
import { FavoriteButton } from "~/features/catalog/favorite";
import { questionQuery } from "~/features/catalog/queries";
import { useQuestionFlags } from "~/features/catalog/use-question-flags";
import { RateQuestion } from "~/features/practice/rate-question";
import { ratingOf } from "~/features/practice/ratings";
import { questionProgressQuery, reviewsQuery } from "~/features/progress/queries";
import type { Question } from "~/shared/api";
import { Explanation } from "~/shared/explanation";
import { formatMoment } from "~/shared/format";

export const Route = createFileRoute("/questions/$questionId/")({
  loader: ({ context: { queryClient }, params }) =>
    Promise.all([
      queryClient.query({ ...questionQuery(params.questionId), staleTime: "static" }),
      queryClient.query(reviewsQuery(params.questionId)).catch(noop),
      queryClient.query(questionProgressQuery).catch(noop),
    ]),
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
      <div className="mt-12 border-t border-line pt-6">
        <RateQuestion key={question.id} questionId={question.id} />
      </div>
      <Manage key={`manage-${question.id}`} question={question} />
      <Reviews questionId={question.id} />
    </article>
  );
}

function Manage({ question }: { question: Question }) {
  const flags = useQuestionFlags(question.id);
  const navigate = Route.useNavigate();
  return (
    <div className="mt-12 border-t border-line pt-6">
      <p aria-live="polite" className="empty:hidden mb-4">
        {question.archived && "Deze vraag staat in je archief. Ze komt niet meer in nieuwe rondes."}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <FavoriteButton question={question} />
        <Link to="/questions/$questionId/edit" params={{ questionId: question.id }} className="button">
          Pas aan
        </Link>
        <button
          type="button"
          className="button"
          aria-disabled={flags.isPending}
          onClick={() => !flags.isPending && flags.mutate({ archived: !question.archived })}
        >
          {question.archived ? "Haal uit het archief" : "Archiveer"}
        </button>
        <DeleteQuestion
          question={question}
          className="button"
          onDeleted={() => navigate({ to: "/questions", replace: true })}
        />
      </div>
      {flags.isError && (
        <p role="alert" className="mt-3 text-marker-red">
          Dat is niet gelukt. Probeer het opnieuw.
        </p>
      )}
    </div>
  );
}

function Reviews({ questionId }: { questionId: string }) {
  const { data: reviews = [] } = useQuery(reviewsQuery(questionId));
  if (reviews.length === 0) return null;
  return (
    <section aria-labelledby="reviews" className="mt-12">
      <h2 id="reviews" className="text-xl font-semibold">
        Je beoordelingen
      </h2>
      <ul className="mt-3 border-t border-line">
        {reviews.map(({ roundId, rating, note, reviewedAt }) => (
          <li key={`${roundId} ${reviewedAt}`} className="border-b border-line py-3">
            <div className="flex justify-between gap-6">
              {roundId ? (
                <Link to="/rounds/$roundId/result" params={{ roundId }} className="link">
                  {formatMoment(reviewedAt)}
                </Link>
              ) : (
                <span>{formatMoment(reviewedAt)}</span>
              )}
              <span style={{ color: ratingOf(rating).color }}>{ratingOf(rating).label}</span>
            </div>
            {note && <p className="marker mt-1 text-[1.4rem]">{note}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}
