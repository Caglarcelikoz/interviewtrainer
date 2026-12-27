import type { Diagram } from "~/shared/api";

type Step = NonNullable<Diagram["steps"]>[number];
export type Decision = NonNullable<Step["decision"]>;

/** What the board shows at one step. */
export type Frame = {
  title: string;
  question: string | null;
  explanation: string;
  decision: Decision | null;
  /** The whole drawing, so lines and blocks keep their place while it grows. */
  diagram: Diagram;
  visibleIds: string[];
  /** Blocks that were not there in the previous step. Empty for the first step. */
  added: Diagram["nodes"];
};

export function framesOf(diagram: Diagram): Frame[] {
  const visibleIds: string[] = [];
  return (diagram.steps ?? []).map((step, index) => {
    visibleIds.push(...step.added);
    return {
      title: step.title,
      question: step.question,
      explanation: step.explanation,
      decision: step.decision,
      diagram,
      visibleIds: [...visibleIds],
      added: index === 0 ? [] : diagram.nodes.filter((node) => step.added.includes(node.id)),
    };
  });
}

export function describe({ diagram, visibleIds }: Frame): string {
  return diagram.nodes
    .filter((node) => visibleIds.includes(node.id))
    .map((node) => node.title)
    .join(", ");
}
