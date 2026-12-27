import type { Diagram } from "~/shared/api";

export const BOX = { width: 220, height: 84 };
const COLUMN = 344;
/** Diagonal lines use their own spot on a box, so they never run over a straight line. */
const SIDE_PORT = 55;
/** Room beside the outer columns for lines that pass a whole box. */
const OUTER_LANE = 36;

type Node = Diagram["nodes"][number];
type Edge = Diagram["edges"][number];
type Point = { x: number; y: number };

export type Label = Point & { anchor: "start" | "middle" | "end"; rotated: boolean };
export type PlacedEdge = { edge: Edge; points: Point[]; path: string; label: Label };

/** Decides where every line and label goes. Boxes stand in a grid, lines use the free strips between them. */
export function layoutDiagram({ nodes, edges }: Pick<Diagram, "nodes" | "edges">) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const routes = edges.map((edge) => {
    const points = route(byId.get(edge.source)!, byId.get(edge.target)!, nodes);
    return { edge, points };
  });
  const placed: PlacedEdge[] = routes.map(({ edge, points }) => ({
    edge,
    points,
    path: points.map(({ x, y }, index) => `${index === 0 ? "M" : "L"}${x} ${y}`).join(""),
    label: placeLabel(points, routes.map((other) => other.points)),
  }));
  const height = Math.max(...nodes.map((node) => node.y)) + BOX.height / 2 + 24;
  return { width: 1048, height, edges: placed };
}

function route(from: Node, to: Node, nodes: Node[]): Point[] {
  const right = Math.sign(to.x - from.x);
  const down = Math.sign(to.y - from.y);

  if (down === 0) {
    return [
      { x: from.x + (right * BOX.width) / 2, y: from.y },
      { x: to.x - (right * BOX.width) / 2, y: to.y },
    ];
  }

  const start = from.y + (down * BOX.height) / 2;
  const end = to.y - (down * BOX.height) / 2;

  if (right !== 0) {
    const strip = (start + end) / 2;
    const startX = from.x + right * SIDE_PORT;
    const endX = to.x - right * SIDE_PORT;
    return [
      { x: startX, y: start },
      { x: startX, y: strip },
      { x: endX, y: strip },
      { x: endX, y: end },
    ];
  }

  const blocked = nodes.some((node) => node.x === from.x && (node.y - from.y) * (node.y - to.y) < 0);
  if (blocked) {
    const side = from.x < 524 ? -1 : 1;
    const edgeX = from.x + (side * BOX.width) / 2;
    const lane = edgeX + side * OUTER_LANE;
    return [
      { x: edgeX, y: from.y },
      { x: lane, y: from.y },
      { x: lane, y: to.y },
      { x: edgeX, y: to.y },
    ];
  }
  return [
    { x: from.x, y: start },
    { x: to.x, y: end },
  ];
}

function placeLabel(points: Point[], all: Point[][]): Label {
  const first = points[0]!;
  const last = points.at(-1)!;

  if (points.length === 2 && first.y === last.y) {
    return { x: (first.x + last.x) / 2, y: first.y - 12, anchor: "middle", rotated: false };
  }

  const middleY = (first.y + last.y) / 2;
  if (points.length === 2) {
    const diagonals = all.filter((other) => other.length === 4 && other[1]!.y === middleY && other[2]!.y === middleY);
    // Beside the line, on the side where no diagonal line starts, and above a line that crosses.
    const crowded = diagonals.some((other) => other.some(({ x }) => x === first.x + SIDE_PORT));
    const crossed = diagonals.some((other) => (other[1]!.x - first.x) * (other[2]!.x - first.x) < 0);
    return {
      x: first.x + (crowded ? -12 : 12),
      y: middleY + (crossed ? -12 : 8),
      anchor: crowded ? "end" : "start",
      rotated: false,
    };
  }

  if (points[1]!.x === points[2]!.x) {
    // Turned text stands to the right of its position, so the left lane needs more distance.
    const lane = points[1]!.x;
    return { x: lane + (lane < first.x ? -24 : 12), y: middleY, anchor: "middle", rotated: true };
  }
  // On the horizontal part, in the gap next to the first box.
  const direction = Math.sign(last.x - first.x);
  return { x: first.x + direction * (COLUMN / 2 - SIDE_PORT), y: middleY - 9, anchor: "middle", rotated: false };
}
