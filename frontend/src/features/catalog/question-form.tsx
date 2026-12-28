import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useBlocker, useNavigate } from "@tanstack/react-router";
import { useEffect, useReducer, useRef } from "react";
import { createQuestion, editQuestion, getQuestion } from "~/server/catalog.functions";
import type { Problem, Question, Topic } from "~/shared/api";
import { ConfirmDialog } from "~/shared/confirm-dialog";
import { Explanation } from "~/shared/explanation";
import { BlockFields } from "./block-fields";
import { type Draft, draftOf, draftReducer, emptyDraft, finishedBlocks, isChanged, NEW_TOPIC, toWrite } from "./draft";
import { storeQuestion } from "./use-question-flags";

type QuestionFormProps = {
  topics: Topic[];
  /** Missing for a new question. */
  question?: Question;
  /** The topic a new question starts with. */
  topicId?: string;
  /** Replaces what was typed by the version that was saved elsewhere. */
  onTakeLatest?: (latest: Question) => void;
};

export function QuestionForm({ topics, question, topicId, onTakeLatest }: QuestionFormProps) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const original = question ? draftOf(question) : emptyDraft(topicId ?? topics[0]?.id ?? NEW_TOPIC);
  const [draft, dispatch] = useReducer(draftReducer, original);
  const change = (field: "topicId" | "newTopicName" | "prompt" | "hint" | "sourceUrl" | "tags") => ({
    value: draft[field],
    onChange: (event: { target: { value: string } }) => dispatch({ type: "change", field, value: event.target.value }),
  });

  const focusNext = useRef<string | null>(null);
  useEffect(() => {
    if (!focusNext.current) return;
    document.getElementById(focusNext.current)?.focus();
    focusNext.current = null;
  });

  const saved = useRef(false);
  const mayLoseWork = () => !saved.current && isChanged(draft, original);
  const blocker = useBlocker({ shouldBlockFn: mayLoseWork, enableBeforeUnload: mayLoseWork, withResolver: true });

  const save = useMutation({
    mutationFn: (version?: number) =>
      question && version !== undefined
        ? editQuestion({ data: { questionId: question.id, version, question: toWrite(draft) } })
        : createQuestion({ data: toWrite(draft) }),
    onSuccess: async (result) => {
      if (!result.ok) return;
      saved.current = true;
      storeQuestion(queryClient, result.data);
      await navigate({ to: "/questions/$questionId", params: { questionId: result.data.id } });
    },
  });

  const latest = useMutation({
    mutationFn: async (use: (latest: Question) => void) => {
      const result = await getQuestion({ data: { questionId: question!.id } });
      if (!result.ok) throw new Error("QUESTION_GONE");
      use(result.data);
    },
  });

  const problem = save.data && !save.data.ok ? save.data.problem : null;
  const isStale = problem?.code === "STALE_VERSION" && !save.isPending;

  return (
    <div className="page page-wide">
      <h1 className="title">{question ? "Vraag aanpassen" : "Nieuwe vraag"}</h1>

      <div className="mt-10 grid gap-12 lg:grid-cols-2 lg:gap-16">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (!save.isPending) save.mutate(question?.version);
          }}
        >
          <label className="block">
            <span className="font-semibold">Vraag</span>
            <textarea required maxLength={500} rows={2} className="field field-grow mt-2" {...change("prompt")} />
          </label>

          <label className="mt-6 block">
            <span className="font-semibold">Onderwerp</span>
            <select className="field mt-2" {...change("topicId")}>
              {topics.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
              <option value={NEW_TOPIC}>Nieuw onderwerp</option>
            </select>
          </label>
          {draft.topicId === NEW_TOPIC && (
            <label className="mt-6 block">
              <span className="font-semibold">Naam van het nieuwe onderwerp</span>
              <input required maxLength={100} className="field mt-2" {...change("newTopicName")} />
            </label>
          )}

          <label className="mt-6 block">
            <span className="font-semibold">Hint</span>
            <span className="block text-soft">Een paar woorden die je op weg helpen. Je ziet ze vóór de uitleg.</span>
            <input maxLength={300} className="field mt-2" {...change("hint")} />
          </label>

          <BlockFields blocks={draft.blocks} nextKey={draft.nextKey} dispatch={dispatch} focusNext={focusNext} />

          <label className="mt-8 block">
            <span className="font-semibold">Bron (niet verplicht)</span>
            <input
              type="url"
              pattern="https://\S+"
              title="Een adres dat begint met https://"
              placeholder="https://"
              className="field mt-2"
              {...change("sourceUrl")}
            />
          </label>
          <label className="mt-6 block">
            <span className="font-semibold">Labels (niet verplicht)</span>
            <span className="block text-soft">Gescheiden door komma’s</span>
            <input className="field mt-2" {...change("tags")} />
          </label>

          <div role="alert" className="mt-8">
            {isStale ? (
              <div className="border-y border-line py-5">
                <p>
                  Deze vraag is intussen ergens anders gewijzigd, bijvoorbeeld in een ander tabblad. Wat jij schreef,
                  staat nog in het formulier.
                </p>
                <div className="mt-4 flex flex-wrap gap-3">
                  <button
                    type="button"
                    className="button"
                    onClick={() => latest.mutate((newest) => save.mutate(newest.version))}
                  >
                    Bewaar mijn versie toch
                  </button>
                  <button type="button" className="button" onClick={() => latest.mutate((newest) => onTakeLatest?.(newest))}>
                    Neem de andere versie over
                  </button>
                </div>
              </div>
            ) : (
              <p className="text-marker-red">{errorOf(problem, save.isError || latest.isError)}</p>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-3">
            <button type="submit" className="button button-primary" aria-disabled={save.isPending}>
              {save.isPending ? "Bezig met bewaren" : "Bewaar de vraag"}
            </button>
            <button
              type="button"
              className="button"
              onClick={() =>
                question
                  ? navigate({ to: "/questions/$questionId", params: { questionId: question.id } })
                  : navigate({ to: "/questions" })
              }
            >
              Annuleer
            </button>
          </div>
        </form>

        <Preview draft={draft} question={question} />
      </div>

      {blocker.status === "blocked" && (
        <ConfirmDialog
          title="Je wijzigingen zijn nog niet bewaard."
          cancelLabel="Verder schrijven"
          confirmLabel="Weggaan zonder bewaren"
          onCancel={blocker.reset}
          onConfirm={blocker.proceed}
        >
          Als je nu weggaat, ben je ze kwijt.
        </ConfirmDialog>
      )}
    </div>
  );
}

function Preview({ draft, question }: { draft: Draft; question?: Question }) {
  return (
    <section aria-label="Voorbeeld" className="preview">
      <p className="text-soft">Zo ziet je vraag eruit</p>
      <h2 className="mt-3 text-2xl font-semibold break-words">{draft.prompt.trim() || "Je vraag"}</h2>
      {draft.hint.trim() && <p className="marker mt-3">{draft.hint}</p>}
      <div className="mt-6 break-words">
        <Explanation explanation={{ blocks: finishedBlocks(draft), diagram: null, sourceUrl: null }} />
      </div>
      {question?.diagram && (
        <p className="mt-6 text-soft">Het diagram van deze vraag blijft staan. Dat kun je hier niet aanpassen.</p>
      )}
    </section>
  );
}

function errorOf(problem: Problem | null, failed: boolean): string | null {
  if (failed) return "Bewaren is niet gelukt. Je tekst staat nog in het formulier, probeer het opnieuw.";
  if (problem) return "De vraag is nog niet volledig. Controleer de velden en probeer het opnieuw.";
  return null;
}
