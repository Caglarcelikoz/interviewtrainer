import { noop, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, stripSearchParams } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { type QuestionListSearch, questionQuery, questionsQuery, topicsQuery } from "~/features/catalog/queries";
import { QuestionRowItem } from "~/features/catalog/question-row-item";
import { moveBetweenRows } from "~/features/catalog/row-keys";
import { SearchField } from "~/features/catalog/search-field";
import { useSearchHighlight } from "~/features/catalog/use-search-highlight";
import { questionProgressQuery } from "~/features/progress/queries";
import type { QuestionRow } from "~/shared/api";

const VIEWS = [
  { show: undefined, name: "Alles" },
  { show: "favorites", name: "Favorieten" },
  { show: "archived", name: "Archief" },
] as const;

/** Otherwise the router also marks "all" as current, because its address is part of every other one. */
const EXACT = { exact: true };

const DEFAULTS = { q: "", page: 1 };

const search = z.object({
  // A search for a number arrives as a number.
  q: z.coerce.string().max(100).default(DEFAULTS.q).catch(DEFAULTS.q),
  topicId: z.uuid().optional().catch(undefined),
  show: z.enum(["favorites", "archived"]).optional().catch(undefined),
  page: z.number().int().min(1).default(DEFAULTS.page).catch(DEFAULTS.page),
});

export const Route = createFileRoute("/questions/")({
  validateSearch: search,
  search: { middlewares: [stripSearchParams(DEFAULTS)] },
  loaderDeps: ({ search }) => search,
  loader: ({ context: { queryClient }, deps }) =>
    Promise.all([
      queryClient.query({ ...topicsQuery, staleTime: "static" }),
      queryClient.query({ ...questionsQuery(deps), staleTime: "static" }),
      // Looking something up has to work without the progress too, and a prefetch never fails.
      queryClient.query(questionProgressQuery).catch(noop),
    ]),
  component: QuestionListPage,
});

function QuestionListPage() {
  const selection = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: topics } = useSuspenseQuery(topicsQuery);
  const { data: result } = useSuspenseQuery(questionsQuery(selection));
  const { data: progress = [] } = useQuery(questionProgressQuery);
  const progressOf = new Map(progress.map((entry) => [entry.questionId, entry]));
  const topic = topics.find(({ id }) => id === selection.topicId);
  const total = topics.reduce((sum, { activeQuestionCount }) => sum + activeQuestionCount, 0);
  const pageCount = Math.max(1, Math.ceil(result.totalElements / result.size));

  const queryClient = useQueryClient();
  const results = useRef<HTMLDivElement>(null);
  const [opened, setOpened] = useState<Opened>({ list: "", ids: [], first: false });
  const list = listName(selection);
  const isOpen = (id: string) =>
    opened.list === list && (opened.ids.includes(id) || (opened.first && id === result.items[0]?.id));

  useSearchHighlight(results, selection.q);

  // The first result is ready before Enter is pressed.
  const firstId = selection.q ? result.items[0]?.id : undefined;
  useEffect(() => {
    if (firstId) void queryClient.query(questionQuery(firstId)).catch(noop);
  }, [firstId, queryClient]);

  function toggle(id: string) {
    const ids = result.items.map((item) => item.id).filter(isOpen);
    setOpened({ list, first: false, ids: isOpen(id) ? ids.filter((other) => other !== id) : [...ids, id] });
  }

  const showTopic = (topicId?: string) => navigate({ search: { ...selection, topicId, page: 1 } });

  return (
    <div className="page page-wide" onKeyDown={moveBetweenRows}>
      <h1 className="title">{topic?.name ?? "Alle vragen"}</h1>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[17rem_minmax(0,1fr)] lg:gap-16">
        <div className="sidebar">
          <SearchField
            value={selection.q}
            onSubmit={(q) => setOpened({ list: listName({ ...selection, q, page: 1 }), ids: [], first: true })}
            onSearch={(q) =>
              navigate({ search: { ...selection, q, page: 1 }, replace: true, viewTransition: false })
            }
          />

          <nav aria-label="Selectie" className="mt-5 flex flex-wrap gap-x-5 gap-y-1">
            {VIEWS.map(({ show, name }) => (
              <Link
                key={name}
                to="/questions"
                search={{ ...selection, show, page: 1 }}
                className="link"
                activeOptions={EXACT}
                aria-current={show === selection.show ? "true" : undefined}
              >
                {name}
              </Link>
            ))}
          </nav>

          <label className="mt-6 block lg:hidden">
            <span className="font-semibold">Categorie</span>
            <select
              value={selection.topicId ?? ""}
              onChange={(event) => showTopic(event.target.value || undefined)}
              className="field mt-2"
            >
              <option value="">Alle categorieën ({total})</option>
              {topics.map(({ id, name, activeQuestionCount }) => (
                <option key={id} value={id}>
                  {name} ({activeQuestionCount})
                </option>
              ))}
            </select>
          </label>

          <nav aria-label="Categorieën" className="mt-8 hidden lg:block">
            <TopicLink selection={selection} name="Alle categorieën" count={total} active={!selection.topicId} />
            {topics.map(({ id, name, activeQuestionCount }) => (
              <TopicLink
                key={id}
                selection={selection}
                topicId={id}
                name={name}
                count={activeQuestionCount}
                active={id === selection.topicId}
              />
            ))}
          </nav>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p aria-live="polite">{summary(result.totalElements, selection)}</p>
            <div className="flex flex-wrap gap-3">
              {topic && (
                <Link to="/practice" search={{ mode: "MIXED", size: 5, topics: [topic.id] }} className="button">
                  Oefen deze categorie
                </Link>
              )}
              {selection.show === "favorites" && result.totalElements > 0 && (
                <Link to="/practice" search={{ favorites: true }} className="button">
                  Oefen je favorieten
                </Link>
              )}
              <Link to="/questions/new" search={{ topicId: selection.topicId }} className="button">
                Nieuwe vraag
              </Link>
            </div>
          </div>

          <div ref={results}>
            {result.items.length === 0 ? (
              <div className="mt-8">
                <p>
                  {emptyText(result.totalElements, selection)}
                </p>
                <Link to="/questions" className="button mt-5">
                  Toon alle vragen
                </Link>
              </div>
            ) : (
              groupByTopic(result.items, selection.q !== "").map(({ topicName, rows }) => (
                <section key={topicName} className="mt-8">
                  {!topic && topicName && <h2 className="text-xl font-semibold">{topicName}</h2>}
                  <ul className="mt-2 border-t border-line">
                    {rows.map((question) => (
                      <QuestionRowItem
                        key={question.id}
                        question={question}
                        progress={progressOf.get(question.id)}
                        showTopic={!topic && !topicName}
                        open={isOpen(question.id)}
                        onToggle={() => toggle(question.id)}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>

          {pageCount > 1 && (
            <nav aria-label="Pagina's" className="mt-10 flex items-center gap-5">
              {selection.page > 1 && (
                <Link to="/questions" search={{ ...selection, page: selection.page - 1 }} className="button">
                  Vorige
                </Link>
              )}
              <span>
                Pagina {selection.page} van {pageCount}
              </span>
              {selection.page < pageCount && (
                <Link to="/questions" search={{ ...selection, page: selection.page + 1 }} className="button">
                  Volgende
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}

type TopicLinkProps = { selection: QuestionListSearch; topicId?: string; name: string; count: number; active: boolean };

function TopicLink({ selection, topicId, name, count, active }: TopicLinkProps) {
  return (
    <Link
      to="/questions"
      search={{ ...selection, topicId, page: 1 }}
      className="topic-link"
      activeOptions={EXACT}
      aria-current={active ? "true" : undefined}
    >
      <span>{name}</span>
      <span className="text-soft">{count}</span>
    </Link>
  );
}

/** Which answers are open. Another search or page starts with a closed list. */
type Opened = { list: string; ids: string[]; first: boolean };

const listName = ({ q, topicId, show, page }: QuestionListSearch) => JSON.stringify([q, topicId, show, page]);

/** Search results are one list with the best match on top, so they are not split up. */
function groupByTopic(rows: QuestionRow[], isSearch: boolean) {
  if (isSearch) return [{ topicName: "", rows }];
  const groups: { topicName: string; rows: QuestionRow[] }[] = [];
  for (const row of rows) {
    const last = groups.at(-1);
    if (last?.topicName === row.topicName) last.rows.push(row);
    else groups.push({ topicName: row.topicName, rows: [row] });
  }
  return groups;
}

function emptyText(total: number, { q, topicId, show }: QuestionListSearch): string {
  if (total > 0) return "Deze pagina bestaat niet meer.";
  if (q || topicId) return "Probeer een ander woord of zoek in alle categorieën.";
  if (show === "favorites") return "Je hebt nog geen favorieten. Klap een vraag open en kies Favoriet.";
  return "Je archief is leeg.";
}

function summary(count: number, { q, show }: QuestionListSearch): string {
  const found = count === 0 ? "Geen vragen" : count === 1 ? "1 vraag" : `${count} vragen`;
  const place = show === "favorites" ? " in je favorieten" : show === "archived" ? " in je archief" : "";
  return q ? `${found}${place} met “${q}”` : found + place;
}
