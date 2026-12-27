import { useState } from "react";
import type { AnswerBlock, Diagram, Explanation as ExplanationData } from "./api";
import { ArchitectureDiagram } from "./diagram/architecture-diagram";
import { framesOf } from "./diagram/frames";
import { StepBoard } from "./diagram/step-board";
import { tokenize } from "./tokenize";

/** Neighbouring terms and bullets belong in one list. */
function groupBlocks(blocks: AnswerBlock[]): AnswerBlock[][] {
  const groups: AnswerBlock[][] = [];
  for (const block of blocks) {
    const last = groups.at(-1);
    const joins = (block.kind === "term" || block.kind === "bullet") && last?.[0]?.kind === block.kind;
    if (joins) last!.push(block);
    else groups.push([block]);
  }
  return groups;
}

/** Shows everything as text. Content is never treated as HTML. */
export function Explanation({ explanation }: { explanation: ExplanationData }) {
  return (
    <div className="space-y-5">
      {explanation.diagram?.steps && <CaseWalkthrough diagram={explanation.diagram} />}
      {groupBlocks(explanation.blocks).map((group, index) => (
        <BlockGroup key={index} blocks={group} />
      ))}
      {explanation.diagram && !explanation.diagram.steps && (
        <ArchitectureDiagram diagram={explanation.diagram} label="Schema van de oplossing" />
      )}
      {explanation.sourceUrl && (
        <p>
          <a href={explanation.sourceUrl} target="_blank" rel="noreferrer" className="link">
            Bekijk de bron
          </a>
        </p>
      )}
    </div>
  );
}

function CaseWalkthrough({ diagram }: { diagram: Diagram }) {
  const [step, setStep] = useState(1);
  return (
    <div className="pb-8">
      <StepBoard name="Ontwerp" frames={framesOf(diagram)} step={step} onStepChange={setStep} />
    </div>
  );
}

function BlockGroup({ blocks }: { blocks: AnswerBlock[] }) {
  const block = blocks[0]!;
  switch (block.kind) {
    case "term":
      return (
        <dl className="space-y-3">
          {blocks.map((term, index) => (
            <div key={index}>
              <dt className="font-semibold">{term.label}</dt>
              <dd>{term.text}</dd>
            </div>
          ))}
        </dl>
      );
    case "bullet":
      return (
        <ul className="list-disc space-y-2 pl-5">
          {blocks.map((bullet, index) => (
            <li key={index}>{bullet.text}</li>
          ))}
        </ul>
      );
    case "heading":
      return <h3 className="pt-3 text-lg font-semibold">{block.text}</h3>;
    case "difference":
      return (
        <p>
          <strong className="font-semibold">Het verschil: </strong>
          {block.text}
        </p>
      );
    case "code":
      return (
        <pre tabIndex={0} aria-label="Codevoorbeeld" className="code">
          <code>
            {tokenize(block.text).map(({ kind, text }, index) =>
              kind === "plain" ? (
                text
              ) : (
                <span key={index} className={`code-${kind}`}>
                  {text}
                </span>
              ),
            )}
          </code>
        </pre>
      );
    case "note":
      return (
        <p className="border-t border-line pt-4">
          <strong className="font-semibold">Let op: </strong>
          {block.text}
        </p>
      );
    case "flow":
      return (
        <ol className="flex flex-wrap items-center gap-x-2 gap-y-3">
          {block.text.split(/\s*→\s*/).map((step, index) => (
            <li key={index} className="flex items-center gap-2">
              {index > 0 && <span aria-hidden="true">→</span>}
              <span className="sketch border-ink px-3 py-1">{step}</span>
            </li>
          ))}
        </ol>
      );
    case "text":
      return <p>{block.text}</p>;
  }
}
