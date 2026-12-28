import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";
import { questionQuery } from "~/features/catalog/queries";
import { DesignExercise } from "~/features/system-design/design-exercise";
import { BASE_FRAMES } from "~/features/system-design/steps";
import { framesOf } from "~/shared/diagram/frames";

const BASE = "basis";

/** The key is "basis" or the id of a question with a walkthrough. */
export const Route = createFileRoute("/system-design/oefenen/$key")({
  // The round to return to, when the exercise was opened from one.
  validateSearch: z.object({ round: z.uuid().optional().catch(undefined) }),
  loader: async ({ context, params }) => {
    if (params.key !== BASE) await context.queryClient.query({ ...questionQuery(params.key), staleTime: "static" });
  },
  // The options are shuffled, so the server and the browser would not draw the same page.
  ssr: "data-only",
  component: ExerciseRoute,
});

function ExerciseRoute() {
  const { key } = Route.useParams();
  return key === BASE ? (
    <DesignExercise
      name="Basisdiagram"
      frames={BASE_FRAMES}
      backLink={
        <Link to="/system-design/basis" className="link">
          Terug naar de uitleg
        </Link>
      }
    />
  ) : (
    <CaseExercise questionId={key} />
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
