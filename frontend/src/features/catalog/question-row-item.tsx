import { noop, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { type MouseEvent, useId } from "react";
import { ratingOf } from "~/features/practice/ratings";
import type { QuestionProgress, QuestionRow } from "~/shared/api";
import { Explanation } from "~/shared/explanation";
import { formatMoment } from "~/shared/format";
import { DeleteQuestion } from "./delete-question";
import { FavoriteButton, Star } from "./favorite";
import { questionQuery } from "./queries";

type QuestionRowItemProps = {
  question: QuestionRow;
  /** Missing for a question that was never reviewed. */
  progress?: QuestionProgress;
  showTopic: boolean;
  open: boolean;
  onToggle: () => void;
};

/** A question whose answer unfolds inside the list. */
export function QuestionRowItem({ question, progress, showTopic, open, onToggle }: QuestionRowItemProps) {
  const answerId = useId();
  const queryClient = useQueryClient();
  const prepare = () => void queryClient.query(questionQuery(question.id)).catch(noop);
  const rating = progress && ratingOf(progress.lastRating);
  return (
    <li className="border-b border-line">
      <button
        type="button"
        className="question-row"
        aria-expanded={open}
        aria-controls={open ? answerId : undefined}
        onClick={onToggle}
        onPointerEnter={prepare}
        onFocus={prepare}
      >
        <span className="question-prompt">{question.prompt}</span>
        {question.favorite && (
          <span>
            <Star filled />
            <span className="sr-only">Favoriet</span>
          </span>
        )}
        {showTopic && <span className="hidden text-soft sm:inline">{question.topicName}</span>}
        {rating && <span style={{ color: rating.color }}>{rating.label}</span>}
        <svg className="chevron" viewBox="0 0 14 9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M1.5 1.5 7 7.2 12.5 1.5" />
        </svg>
      </button>
      {open && (
        <div id={answerId} className="quick-answer">
          <QuickAnswer questionId={question.id} />
          {progress && (
            <p className="mt-4 text-soft">
              {progress.attempts} keer geoefend, opnieuw vanaf {formatMoment(progress.nextDueAt)}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

function QuickAnswer({ questionId }: { questionId: string }) {
  const { data: question, isError, refetch } = useQuery(questionQuery(questionId));
  if (isError && !question) {
    return (
      <p role="alert">
        De uitleg kon niet laden.{" "}
        <button type="button" className="link" onClick={() => refetch()}>
          Probeer opnieuw
        </button>
      </p>
    );
  }
  if (!question) return <p className="text-soft">Uitleg laden</p>;
  return (
    <>
      <p className="marker mb-4">{question.hint}</p>
      <Explanation explanation={question} />
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <FavoriteButton question={question} />
        <Link to="/questions/$questionId/edit" params={{ questionId }} className="link">
          Pas aan
        </Link>
        <Link to="/questions/$questionId" params={{ questionId }} onClick={growIntoTitle} className="link">
          Open op een eigen pagina
        </Link>
        <DeleteQuestion question={question} className="link" />
      </div>
    </>
  );
}

/** Gives the question the same name as the title of the next page, so the browser turns one into the other. */
function growIntoTitle(event: MouseEvent<HTMLAnchorElement>) {
  if (event.metaKey || event.ctrlKey || event.shiftKey) return;
  const prompt = event.currentTarget.closest("li")?.querySelector<HTMLElement>(".question-prompt");
  if (prompt) prompt.style.viewTransitionName = "question";
}
