import type { AnswerBlock, Diagram, Explanation as ExplanationData } from "~/shared/api";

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
      {groupBlocks(explanation.blocks).map((group, index) => (
        <BlockGroup key={index} blocks={group} />
      ))}
      {explanation.diagram && <Connections diagram={explanation.diagram} />}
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

function BlockGroup({ blocks }: { blocks: AnswerBlock[] }) {
  const block = blocks[0]!;
  switch (block.kind) {
    case "term":
      return (
        <dl className="space-y-3">
          {blocks.map((term) => (
            <div key={term.label}>
              <dt className="font-semibold">{term.label}</dt>
              <dd>{term.text}</dd>
            </div>
          ))}
        </dl>
      );
    case "bullet":
      return (
        <ul className="list-disc space-y-2 pl-5">
          {blocks.map((bullet) => (
            <li key={bullet.text}>{bullet.text}</li>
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
          <code>{block.text}</code>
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

/** The text version of a diagram. The drawing itself follows with the system design screens. */
function Connections({ diagram }: { diagram: Diagram }) {
  const titles = new Map(diagram.nodes.map((node) => [node.id, node.title]));
  return (
    <details>
      <summary className="cursor-pointer font-semibold">Verbindingen in het schema ({diagram.edges.length})</summary>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        {diagram.edges.map((edge, index) => (
          <li key={index}>
            {titles.get(edge.source)} → {titles.get(edge.target)}: {edge.label}
            {edge.asyncEdge && " (op de achtergrond)"}
          </li>
        ))}
      </ul>
    </details>
  );
}
