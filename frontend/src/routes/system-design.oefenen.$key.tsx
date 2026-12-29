import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { questionQuery } from "~/features/catalog/queries";
import { DesignExercise } from "~/features/system-design/design-exercise";
import { BASE_EXERCISES, type BaseExercise, randomOtherExercise } from "~/features/system-design/steps";
import { framesOf } from "~/shared/diagram/frames";

const baseExercise = (key: string) => BASE_EXERCISES.find((exercise) => exercise.key === key);

/** The key is that of a base exercise or the id of a question with a walkthrough. */
export const Route = createFileRoute("/system-design/oefenen/$key")({
  // The round to return to, when the exercise was opened from one.
  validateSearch: z.object({ round: z.uuid().optional().catch(undefined) }),
  loader: async ({ context, params }) => {
    if (!baseExercise(params.key)) await context.queryClient.query({ ...questionQuery(params.key), staleTime: "static" });
  },
  // The options are shuffled, so the server and the browser would not draw the same page.
  ssr: "data-only",
  component: ExerciseRoute,
});

function ExerciseRoute() {
  const { key } = Route.useParams();
  const base = baseExercise(key);
  return base ? <BaseExerciseView key={key} exercise={base} /> : <CaseExercise questionId={key} />;
}

function BaseExerciseView({ exercise: { key, name, frames } }: { exercise: BaseExercise }) {
  const [next] = useState(() => randomOtherExercise(key));
  return (
    <DesignExercise
      name={`Basisdiagram · ${name}`}
      frames={frames}
      backLink={
        frames === BASE_EXERCISES[0]!.frames ? (
          <Link to="/system-design/basis" className="link">
            Terug naar de uitleg
          </Link>
        ) : (
          <Link to="/system-design" className="link">
            Terug naar het overzicht
          </Link>
        )
      }
      nextLink={
        <Link to="/system-design/oefenen/$key" params={{ key: next.key }} className="button">
          Andere situatie
        </Link>
      }
    />
  );
}

function CaseExercise({ questionId }: { questionId: string }) {
  const { round } = Route.useSearch();
  const { data: question } = useSuspenseQuery(questionQuery(questionId));
  const backLink = round ? (
    <Link to="/rounds/$roundId" params={{ roundId: round }} className="link">
      Terug naar de oefenronde
    </Link>
  ) : (
    <Link to="/questions/$questionId" params={{ questionId }} className="link">
      Terug naar de uitleg
    </Link>
  );
  const frames = question.diagram ? framesOf(question.diagram) : [];

  if (frames.length < 2 || frames.slice(1).some((frame) => !frame.decision)) {
    return (
      <div className="page">
        <h1 className="title">Voor deze vraag is er geen ontwerpoefening.</h1>
        <p className="mt-6">{backLink}</p>
      </div>
    );
  }
  return <DesignExercise key={questionId} name={question.prompt} frames={frames} backLink={backLink} />;
}
