import { type CSSProperties, useId, useMemo } from "react";
import type { Diagram } from "~/shared/api";
import { BOX, layoutDiagram, type PlacedEdge } from "./layout";

type Node = Diagram["nodes"][number];

const W = BOX.width / 2;
const H = BOX.height / 2;

/** One slightly crooked stroke, starting and ending at the top left. */
const BOX_PATH = `M${-W + 12} ${-H + 1}Q0 ${-H - 2} ${W - 9} ${-H}Q${W} ${-H} ${W} ${-H + 11}Q${W + 2} 0 ${W - 1} ${H - 13}Q${W - 2} ${H} ${W - 15} ${H}Q0 ${H + 2} ${-W + 9} ${H - 1}Q${-W} ${H} ${-W} ${H - 10}Q${-W - 2} 0 ${-W + 1} ${-H + 12}Q${-W} ${-H} ${-W + 12} ${-H + 1}Z`;
const CYLINDER_PATH = `M${-W} ${-H + 11}A${W} 11 0 0 1 ${W} ${-H + 11}V${H - 11}A${W} 11 0 0 1 ${-W} ${H - 11}Z`;
const CYLINDER_RIM = `M${-W} ${-H + 11}A${W} 11 0 0 0 ${W} ${-H + 11}`;

const COLORS: Record<string, { stroke: string; fill: string }> = {
  store: { stroke: "var(--color-store)", fill: "var(--color-store-fill)" },
  cache: { stroke: "var(--color-cache)", fill: "var(--color-cache-fill)" },
  worker: { stroke: "var(--color-async)", fill: "var(--color-paper)" },
};
const DEFAULT_COLOR = { stroke: "var(--color-ink)", fill: "var(--color-paper)" };

type ArchitectureDiagramProps = {
  diagram: Diagram;
  /** Short description for people who cannot see the drawing. The connections are also listed as text. */
  label: string;
  newNodeIds?: string[];
  /** Leaves the other blocks and their lines out, but keeps their space. Everything is visible by default. */
  visibleIds?: string[];
};

/**
 * Draws any architecture of the app. Blocks with the same id move to their new place when the diagram changes,
 * and lines that are new or take another route draw themselves again.
 */
export function ArchitectureDiagram({ diagram, label, newNodeIds = [], visibleIds }: ArchitectureDiagramProps) {
  const layout = useMemo(() => layoutDiagram(diagram), [diagram]);
  const id = useId();
  const isVisible = (nodeId: string) => !visibleIds || visibleIds.includes(nodeId);
  const nodes = diagram.nodes.filter((node) => isVisible(node.id));
  const edges = layout.edges.filter(({ edge }) => isVisible(edge.source) && isVisible(edge.target));
  return (
    <figure>
      <div className="diagram-scroll" tabIndex={0} role="region" aria-label="Schema, schuif opzij om alles te zien">
        <svg
          role="img"
          aria-label={label}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          className="diagram"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <defs>
            <ArrowHead id={`${id}-direct`} color="var(--color-direct)" />
            <ArrowHead id={`${id}-async`} color="var(--color-async)" />
          </defs>
          {edges.map((placed) => (
            <EdgeLine
              key={`${placed.edge.source}-${placed.edge.target}-${placed.path}`}
              placed={placed}
              markers={id}
              width={layout.width}
              height={layout.height}
            />
          ))}
          {nodes.map((node) => (
            <NodeBox key={node.id} node={node} isNew={newNodeIds.includes(node.id)} />
          ))}
          {edges.map(({ edge, label, path }) => (
            <text
              key={`${edge.source}-${edge.target}-${path}`}
              className="diagram-label"
              textAnchor={label.anchor}
              transform={`translate(${label.x} ${label.y})${label.rotated ? " rotate(90)" : ""}`}
              fill={edge.asyncEdge ? "var(--color-async)" : "var(--color-direct)"}
            >
              {edge.label}
            </text>
          ))}
        </svg>
      </div>
      <figcaption>
        <Legend highlightsNew={newNodeIds.length > 0} />
        <Connections nodes={nodes} edges={edges.map(({ edge }) => edge)} />
      </figcaption>
    </figure>
  );
}

function ArrowHead({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 12 12" refX="13" refY="6" markerWidth="12" markerHeight="12" markerUnits="userSpaceOnUse" orient="auto">
      <path d="M2 1.5 10 6 2 10.5" stroke={color} strokeWidth="2.4" />
    </marker>
  );
}

type EdgeLineProps = { placed: PlacedEdge; markers: string; width: number; height: number };

/** A wide solid stroke in the mask uncovers the line, so a dashed line and its arrow head can be drawn too. */
function EdgeLine({ placed: { edge, path }, markers, width, height }: EdgeLineProps) {
  const mask = useId();
  return (
    <>
      <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width={width} height={height}>
        <path d={path} pathLength={1} className="draw draw-edge" stroke="#fff" strokeWidth="22" strokeLinecap="square" />
      </mask>
      <path
        d={path}
        mask={`url(#${mask})`}
        stroke={edge.asyncEdge ? "var(--color-async)" : "var(--color-direct)"}
        strokeWidth="2.6"
        strokeDasharray={edge.asyncEdge ? "9 8" : undefined}
        markerEnd={`url(#${markers}-${edge.asyncEdge ? "async" : "direct"})`}
      />
    </>
  );
}

function NodeBox({ node, isNew }: { node: Node; isNew: boolean }) {
  const { stroke, fill } = COLORS[node.type] ?? DEFAULT_COLOR;
  const isStore = node.type === "store";
  const line = isNew ? "var(--color-new)" : stroke;
  return (
    <g className="diagram-node" style={{ transform: `translate(${node.x}px, ${node.y}px)` } as CSSProperties}>
      <path
        d={isStore ? CYLINDER_PATH : BOX_PATH}
        pathLength={1}
        className="draw draw-node"
        fill={fill}
        stroke={line}
        strokeWidth={isNew ? 4 : 2.4}
      />
      {isStore && <path d={CYLINDER_RIM} stroke={line} strokeWidth={isNew ? 3 : 2} />}
      <text y={isStore ? 6 : -3} textAnchor="middle" className="diagram-title">
        {node.title}
      </text>
      <text y={isStore ? 27 : 22} textAnchor="middle" className="diagram-subtitle">
        {node.subtitle}
      </text>
    </g>
  );
}

function Legend({ highlightsNew }: { highlightsNew: boolean }) {
  return (
    <ul className="legend">
      <li style={{ "--mark": "var(--color-direct)" } as CSSProperties}>Directe aanvraag</li>
      <li className="legend-dashed" style={{ "--mark": "var(--color-async)" } as CSSProperties}>
        Werk op de achtergrond
      </li>
      <li style={{ "--mark": "var(--color-store)" } as CSSProperties}>Duurzame opslag</li>
      <li style={{ "--mark": "var(--color-cache)" } as CSSProperties}>Cache</li>
      {highlightsNew && <li style={{ "--mark": "var(--color-new)" } as CSSProperties}>Nieuw in deze stap</li>}
    </ul>
  );
}

function Connections({ nodes, edges }: Pick<Diagram, "nodes" | "edges">) {
  const titles = new Map(nodes.map((node) => [node.id, node.title]));
  return (
    <details className="mt-3">
      <summary className="cursor-pointer font-semibold">Verbindingen als tekst ({edges.length})</summary>
      <ul className="mt-3 list-disc space-y-1 pl-5">
        {edges.map((edge) => (
          <li key={`${edge.source}-${edge.target}`}>
            {titles.get(edge.source)} → {titles.get(edge.target)}: {edge.label}
            {edge.asyncEdge && " (op de achtergrond)"}
          </li>
        ))}
      </ul>
    </details>
  );
}
