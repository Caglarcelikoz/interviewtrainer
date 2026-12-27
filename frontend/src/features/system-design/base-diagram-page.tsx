import { Link } from "@tanstack/react-router";
import { StepBoard } from "~/shared/diagram/step-board";
import lesson from "./base-diagram.json";
import { BASE_FRAMES } from "./steps";

type BaseDiagramPageProps = { step: number; onStepChange: (step: number) => void };

/** Works without the backend and never changes study progress. */
export function BaseDiagramPage({ step, onStepChange }: BaseDiagramPageProps) {
  return (
    <div className="page page-wide">
      <h1 className="title">Van één request naar een schaalbaar ontwerp</h1>
      <p className="mt-5 max-w-prose">{lesson.intro}</p>

      <Link to="/system-design/oefenen/$key" params={{ key: "basis" }} className="button mt-6">
        Ontwerp het zelf
      </Link>

      <div className="mt-10">
        <StepBoard name="Basisdiagram" frames={BASE_FRAMES} step={step} onStepChange={onStepChange} />
      </div>

      <div className="max-w-3xl">
        <h2 className="mt-16 text-2xl font-semibold">Zo open je het gesprek</h2>
        <p className="mt-3">“{lesson.opening}”</p>

        <h2 className="mt-12 text-2xl font-semibold">Wanneer voeg je iets toe?</h2>
        <div className="mt-4 border-t border-line">
          {lesson.rules.map((rule) => (
            <details key={rule.name} className="border-b border-line py-4">
              <summary className="cursor-pointer">
                <span className="font-semibold">{rule.name}.</span> {rule.question}
              </summary>
              <p className="mt-3">{rule.reason}</p>
              <p className="mt-3">
                <strong className="font-semibold">Voorbeeld: </strong>
                {rule.example}
              </p>
            </details>
          ))}
        </div>

        <h2 className="mt-12 text-2xl font-semibold">Hetzelfde diagram, een andere vraag</h2>
        <dl className="mt-4 space-y-4">
          {lesson.applications.map((application) => (
            <div key={application.name}>
              <dt className="font-semibold">{application.name}</dt>
              <dd>{application.advice}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-12 text-2xl font-semibold">Als er iets uitvalt</h2>
        <p className="mt-3">“{lesson.failure}”</p>

        <h2 className="mt-12 text-2xl font-semibold">Altijd meenemen</h2>
        <p className="mt-3">{lesson.checklist}</p>

        <Link
          to="/practice"
          search={{ mode: "RANDOM", size: 1, topics: [], tag: "classic-case" }}
          className="button button-primary mt-12"
        >
          Oefen een klassieke case
        </Link>
      </div>
    </div>
  );
}
