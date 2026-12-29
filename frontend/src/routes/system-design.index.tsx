import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { questionsQuery } from "~/features/catalog/queries";
import { BASE_EXERCISES } from "~/features/system-design/steps";
import type { QuestionRow } from "~/shared/api";

const classicQuery = questionsQuery({ q: "", tag: "classic-case", page: 1 });
const advancedQuery = questionsQuery({ q: "", tag: "advanced-case", page: 1 });

export const Route = createFileRoute("/system-design/")({
  loader: ({ context: { queryClient } }) =>
    Promise.all([
      queryClient.query({ ...classicQuery, staleTime: "static" }),
      queryClient.query({ ...advancedQuery, staleTime: "static" }),
    ]),
  component: SystemDesignPage,
});

function SystemDesignPage() {
  const { data: classic } = useSuspenseQuery(classicQuery);
  const { data: advanced } = useSuspenseQuery(advancedQuery);
  return (
    <div className="page">
      <h1 className="title">Teken je ontwerp stap voor stap.</h1>
      <p className="mt-5 max-w-prose">
        Begin met het basisdiagram. Kies daarna een case, ontwerp ze eerst zelf en vergelijk met de uitleg.
      </p>

      <h2 className="mt-12 text-2xl font-semibold">Het basisdiagram</h2>
      <p className="mt-2">Van één request naar een schaalbaar ontwerp, in vijf stappen.</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Link to="/system-design/basis" className="button button-primary">
          Bekijk de stappen
        </Link>
        <Link to="/system-design/oefenen/$key" params={{ key: "basis" }} className="button">
          Ontwerp het zelf
        </Link>
      </div>
      <p className="mt-6">Zelfde begin, andere situatie. Wat heb je hier echt nodig?</p>
      <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
        {BASE_EXERCISES.slice(1).map(({ key, name }) => (
          <li key={key}>
            <Link to="/system-design/oefenen/$key" params={{ key }} className="link">
              {name}
            </Link>
          </li>
        ))}
      </ul>

      <h2 className="mt-14 text-2xl font-semibold">Klassieke cases</h2>
      <CaseList cases={classic.items} />

      {advanced.items.length > 0 && (
        <>
          <h2 className="mt-14 text-2xl font-semibold">Gevorderde cases</h2>
          <p className="mt-2">Andere onderwerpen, voor als je de klassieke cases al uit je hoofd kent.</p>
          <CaseList cases={advanced.items} />
        </>
      )}
    </div>
  );
}

function CaseList({ cases }: { cases: QuestionRow[] }) {
  return (
    <ul className="mt-4 border-t border-line">
      {cases.map((question) => (
        <li
          key={question.id}
          className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1 border-b border-line py-4"
        >
          <Link
            to="/questions/$questionId"
            params={{ questionId: question.id }}
            className="font-semibold hover:underline"
          >
            {question.prompt}
          </Link>
          <Link
            to="/system-design/oefenen/$key"
            params={{ key: question.id }}
            className="link"
            aria-label={`Ontwerp zelf: ${question.prompt}`}
          >
            Ontwerp zelf
          </Link>
        </li>
      ))}
    </ul>
  );
}
