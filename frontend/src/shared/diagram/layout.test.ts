import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import type { Diagram } from "~/shared/api";
import lesson from "~/features/system-design/base-diagram.json";
import situations from "~/features/system-design/base-situations.json";
import { BOX, type Label, layoutDiagram } from "./layout";

type Drawing = Pick<Diagram, "nodes" | "edges">;

const cases: [string, Drawing][] = readFileSync("../seed/sample/questions.jsonl", "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line) as { key: string; diagram?: Diagram })
  .flatMap(({ key, diagram }) => (diagram ? [[key, diagram] as [string, Diagram]] : []));

const steps = lesson.steps.map((step, index): [string, Drawing] => [`step ${index + 1}`, step.diagram]);

const variants = situations.map(({ key, diagram }): [string, Drawing] => [key, diagram]);

type Box = { left: number; right: number; top: number; bottom: number };

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** A generous estimate of the space a handwritten label needs. */
function labelBox({ x, y, anchor, rotated }: Label, text: string): Box {
  const width = text.length * 10.5;
  if (rotated) return { left: x - 6, right: x + 18, top: y - width / 2, bottom: y + width / 2 };
  const left = anchor === "start" ? x : anchor === "end" ? x - width : x - width / 2;
  return { left, right: left + width, top: y - 17, bottom: y + 4 };
}

test("there are twelve cases to check", () => expect(cases).toHaveLength(12));

describe.each([...steps, ...variants, ...cases])("%s", (_, diagram) => {
  const { edges, width, height } = layoutDiagram(diagram);
  const boxes = diagram.nodes.map((node) => ({
    left: node.x - BOX.width / 2 + 1,
    right: node.x + BOX.width / 2 - 1,
    top: node.y - BOX.height / 2 + 1,
    bottom: node.y + BOX.height / 2 - 1,
  }));
  const segments = edges.flatMap(({ points, edge }) =>
    points.slice(1).map((end, index) => {
      const start = points[index]!;
      return {
        edge,
        left: Math.min(start.x, end.x) - 0.5,
        right: Math.max(start.x, end.x) + 0.5,
        top: Math.min(start.y, end.y) - 0.5,
        bottom: Math.max(start.y, end.y) + 0.5,
      };
    }),
  );
  const labels = edges.map(({ label, edge }) => ({ edge, ...labelBox(label, edge.label) }));
  const name = ({ edge }: { edge: Diagram["edges"][number] }) => `${edge.source}-${edge.target} ${edge.label}`;

  test("no line runs through a box", () => {
    expect(segments.filter((line) => boxes.some((box) => overlaps(line, box))).map(name)).toEqual([]);
  });

  test("lines may cross, but never run over each other", () => {
    const shared = segments.filter((a, index) =>
      segments.slice(index + 1).some((b) => {
        if (a.edge === b.edge || !overlaps(a, b)) return false;
        const across = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const down = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return across > 1.5 || down > 1.5;
      }),
    );
    expect(shared.map(name)).toEqual([]);
  });

  test("labels are readable", () => {
    const hidden = labels.filter(
      (label, index) =>
        boxes.some((box) => overlaps(label, box)) ||
        segments.some((line) => overlaps(label, line)) ||
        labels.slice(index + 1).some((other) => overlaps(label, other)) ||
        label.left < 0 ||
        label.right > width ||
        label.bottom > height,
    );
    expect(hidden.map(name)).toEqual([]);
  });
});
