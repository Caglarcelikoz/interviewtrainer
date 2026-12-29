import { keepPreviousData, useMutation, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";
import { topicsQuery } from "~/features/catalog/queries";
import { activeRoundQuery, messageFor, previewQuery } from "~/features/practice/queries";
import { startRound } from "~/server/practice.functions";
import type { RoundRequest } from "~/shared/api";

const MODES = [
  { value: "MIXED", label: "Gemengd", help: "Eerst wat aan de beurt is, dan nieuwe vragen" },
  { value: "DUE", label: "Aan de beurt", help: "Vragen die je vandaag moet herhalen" },
  { value: "WEAK", label: "Lastige vragen", help: "Laatst beoordeeld als Opnieuw of Twijfel" },
  { value: "RANDOM", label: "Willekeurig", help: "Een greep uit alle vragen" },
] as const;

const DEFAULTS: { mode: "MIXED"; size: number; topics: string[]; favorites: boolean } = {
  mode: "MIXED",
  size: 5,
  topics: [],
  favorites: false,
};

// The choices live in the URL, so a refresh keeps them. A broken link falls back to the defaults.
const search = z.object({
  mode: z.enum(["MIXED", "DUE", "WEAK", "RANDOM"]).default(DEFAULTS.mode).catch(DEFAULTS.mode),
  size: z.number().int().min(1).max(50).default(DEFAULTS.size).catch(DEFAULTS.size),
  topics: z.array(z.uuid()).default([]).catch([]),
  favorites: z.boolean().default(false).catch(false),
  /** Only set by links from other pages, such as "practise a classic case". */
  tag: z.string().max(50).optional().catch(undefined),
});

type Search = z.infer<typeof search>;

const toRequest = ({ mode, size, topics, favorites, tag }: Search): RoundRequest => ({
  mode,
  size,
  topicIds: topics,
  tags: tag ? [tag] : undefined,
  favoriteOnly: favorites || undefined,
});

const TAG_NAMES: Record<string, string> = {
  "classic-case": "klassieke cases",
  "advanced-case": "gevorderde cases",
};

export const Route = createFileRoute("/practice")({
  validateSearch: search,
  search: { middlewares: [stripSearchParams(DEFAULTS)] },
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient }, deps }) =>
    Promise.all([
      queryClient.query({ ...topicsQuery, staleTime: "static" }),
      queryClient.query(activeRoundQuery),
      queryClient.query({ ...previewQuery(toRequest(deps)), staleTime: "static" }),
    ]),
  component: PracticePage,
});

function PracticePage() {
  const selection = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: topics } = useSuspenseQuery(topicsQuery);
  const { data: activeRound } = useSuspenseQuery(activeRoundQuery);
  const { data: preview } = useQuery({ ...previewQuery(toRequest(selection)), placeholderData: keepPreviousData });

  const start = useMutation({
    mutationFn: () => startRound({ data: toRequest(selection) }),
    onSuccess: (result) => {
      if (result.ok) navigate({ to: "/rounds/$roundId", params: { roundId: result.data.id } });
    },
  });

  function change(next: Partial<Search>) {
    start.reset();
    navigate({ search: { ...selection, ...next }, replace: true, resetScroll: false, viewTransition: false });
  }

  function toggleTopic(id: string) {
    const topics = selection.topics.includes(id)
      ? selection.topics.filter((topic) => topic !== id)
      : [...selection.topics, id];
    change({ topics });
  }

  if (activeRound) {
    return (
      <div className="page">
        <h1 className="title">Er loopt nog een oefenronde.</h1>
        <p className="mt-4">Maak die eerst af, of stop ze vanuit de ronde. Wat je al beoordeelde, blijft bewaard.</p>
        <Link to="/rounds/$roundId" params={{ roundId: activeRound.id }} className="button button-primary mt-8">
          Naar de ronde
        </Link>
      </div>
    );
  }

  const problem = start.data && !start.data.ok ? messageFor(start.data.problem) : null;
  const error = start.isError ? "De ronde kon niet starten. Probeer het opnieuw." : problem;
  const nothingFound = preview?.actualSize === 0;
  const filtered =
    selection.favorites ||
    selection.topics.length > 0 || selection.mode !== DEFAULTS.mode || selection.tag !== undefined;

  return (
    <form
      className="page"
      onSubmit={(event) => {
        event.preventDefault();
        if (!start.isPending && !nothingFound) start.mutate();
      }}
    >
      <h1 className="title">Wat wil je oefenen?</h1>
      {selection.tag && (
        <p className="mt-5">
          Je oefent nu alleen {TAG_NAMES[selection.tag] ?? `vragen met het label ${selection.tag}`}.{" "}
          <button type="button" className="link" onClick={() => change({ tag: undefined })}>
            Neem alle vragen mee
          </button>
        </p>
      )}

      <fieldset className="mt-10">
        <legend className="font-semibold">Soort ronde</legend>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {MODES.map((mode) => (
            <label key={mode.value} className="choice">
              <input
                type="radio"
                name="mode"
                checked={selection.mode === mode.value}
                onChange={() => change({ mode: mode.value })}
              />
              <span>
                <span className="block font-semibold">{mode.label}</span>
                <span className="block text-soft">{mode.help}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="mt-10">
        <legend className="font-semibold">Onderwerpen</legend>
        <p className="text-soft">Kies er geen om alles mee te nemen.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {topics.map((topic) => (
            <label key={topic.id} className="chip">
              <input
                type="checkbox"
                className="sr-only"
                checked={selection.topics.includes(topic.id)}
                onChange={() => toggleTopic(topic.id)}
              />
              {topic.name} <span className="font-normal">{topic.activeQuestionCount}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="choice mt-6">
        <input
          type="checkbox"
          checked={selection.favorites}
          onChange={(event) => change({ favorites: event.target.checked })}
        />
        <span className="font-semibold">Alleen mijn favorieten</span>
      </label>

      <label className="mt-10 block">
        <span className="font-semibold">Aantal vragen</span>
        <input
          type="number"
          min={1}
          max={50}
          required
          defaultValue={selection.size}
          onChange={(event) => {
            const size = event.target.valueAsNumber;
            if (Number.isInteger(size) && size >= 1 && size <= 50) change({ size });
          }}
          className="field mt-2 block w-24"
        />
      </label>

      <div className="mt-10 border-t border-line pt-6">
        <p aria-live="polite">{preview && availability(preview.eligibleCount, preview.actualSize, selection.size)}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          {!nothingFound && (
            <button type="submit" className="button button-primary" aria-disabled={start.isPending}>
              {start.isPending ? "Bezig met starten" : "Start de ronde"}
            </button>
          )}
          {nothingFound && filtered && (
            <button
              type="button"
              className="button button-primary"
              onClick={() => change({ mode: DEFAULTS.mode, topics: [], favorites: false, tag: undefined })}
            >
              Filters wissen
            </button>
          )}
        </div>
        <p role="alert" className="mt-4 text-marker-red">
          {error}
        </p>
      </div>
    </form>
  );
}

function availability(eligible: number, actual: number, wanted: number): string {
  if (eligible === 0) return "Er zijn geen vragen voor deze keuze.";
  if (actual < wanted) {
    return eligible === 1
      ? "Er is maar 1 vraag beschikbaar. De ronde krijgt dus 1 vraag."
      : `Er zijn maar ${eligible} vragen beschikbaar. De ronde krijgt er dus ${actual}.`;
  }
  return eligible === 1 ? "1 vraag beschikbaar." : `${eligible} vragen beschikbaar.`;
}
