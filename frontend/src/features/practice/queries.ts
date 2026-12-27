import { queryOptions } from "@tanstack/react-query";
import {
  getActiveRound,
  getRound,
  getRoundResult,
  previewRound,
} from "~/server/practice.functions";
import type { Problem, RoundRequest } from "~/shared/api";
import { orNotFound } from "~/shared/or-not-found";

/** Always asked again, because a round can be finished in another tab. */
export const activeRoundQuery = queryOptions({
  queryKey: ["rounds", "active"],
  queryFn: () => getActiveRound(),
  staleTime: 0,
});

export const previewQuery = (request: RoundRequest) =>
  queryOptions({
    queryKey: ["rounds", "preview", request],
    queryFn: () => previewRound({ data: request }),
    staleTime: 0,
  });

export const roundQuery = (roundId: string) =>
  queryOptions({
    queryKey: ["rounds", roundId],
    queryFn: async () => orNotFound(await getRound({ data: { roundId } })),
  });

export const resultQuery = (roundId: string) =>
  queryOptions({
    queryKey: ["rounds", roundId, "result"],
    queryFn: async () => orNotFound(await getRoundResult({ data: { roundId } })),
  });

const MESSAGES: Record<string, string> = {
  ROUND_ACTIVE: "Er loopt al een oefenronde. Maak die eerst af of stop ze.",
  ROUND_CLOSED: "Deze ronde is al afgelopen.",
  ITEM_OUT_OF_ORDER: "Er staat intussen een andere vraag klaar. Laad de pagina opnieuw.",
  ALREADY_REVIEWED: "Je hebt deze vraag al anders beoordeeld, misschien in een ander tabblad. Laad de pagina opnieuw.",
  NO_ELIGIBLE_QUESTIONS: "Er zijn geen vragen voor deze keuze.",
};

export function messageFor(problem: Problem): string {
  return MESSAGES[problem.code ?? ""] ?? "Dat is niet gelukt. Probeer het opnieuw.";
}
