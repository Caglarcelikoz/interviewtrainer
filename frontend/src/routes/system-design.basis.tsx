import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";
import { BaseDiagramPage } from "~/features/system-design/base-diagram-page";

const FIRST_STEP = 1;
const LAST_STEP = 5;

export const Route = createFileRoute("/system-design/basis")({
  validateSearch: z.object({
    step: z.number().int().min(FIRST_STEP).max(LAST_STEP).default(FIRST_STEP).catch(FIRST_STEP),
  }),
  search: { middlewares: [stripSearchParams({ step: FIRST_STEP })] },
  component: BaseDiagramRoute,
});

function BaseDiagramRoute() {
  const { step } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <BaseDiagramPage
      step={step}
      // The diagram animates its own changes, so the page itself stays still.
      onStepChange={(next) => navigate({ search: { step: next }, resetScroll: false, viewTransition: false })}
    />
  );
}
