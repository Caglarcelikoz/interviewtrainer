import type { Question } from "~/shared/api";
import { useQuestionFlags } from "./use-question-flags";

export function Star({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="star" fill={filled ? "var(--color-star)" : "none"}>
      <path d="M12.2 2.8 14.9 9l6.6.7-5 4.5 1.5 6.6-6-3.5-5.8 3.4 1.4-6.5-5-4.4 6.7-.8z" />
    </svg>
  );
}

export function FavoriteButton({ question }: { question: Question }) {
  const flags = useQuestionFlags(question.id);
  // The star answers the click at once. When saving fails it goes back.
  const favorite = flags.isPending ? (flags.variables.favorite ?? question.favorite) : question.favorite;
  return (
    <>
      <button
        type="button"
        className="button"
        aria-pressed={favorite}
        onClick={() => !flags.isPending && flags.mutate({ favorite: !favorite })}
      >
        <Star filled={favorite} />
        Favoriet
      </button>
      {flags.isError && (
        <p role="alert" className="text-marker-red">
          Dat is niet gelukt. Probeer het opnieuw.
        </p>
      )}
    </>
  );
}
