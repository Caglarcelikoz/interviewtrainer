import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { questionsQuery } from "~/features/catalog/queries";

const casesQuery = questionsQuery({ q: "", tag: "classic-case", page: 1 });

export const Route = createFileRoute("/system-design/")({
  loader: ({ context }) => context.queryClient.query({ ...casesQuery, staleTime: "static" }),
  component: SystemDesignPage,
});

function SystemDesignPage() {
  const { data: cases } = useSuspenseQuery(casesQuery);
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

      <h2 className="mt-14 text-2xl font-semibold">Klassieke cases</h2>
      <ul className="mt-4 border-t border-line">
        {cases.items.map((question) => (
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
    </div>
  );
}
