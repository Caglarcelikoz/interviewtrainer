type TallyProps = {
  total: number;
  /** How many strokes are drawn. The others stay faint. */
  done?: number;
  color?: string;
  /** How many of the drawn strokes are red. They come first. */
  weak?: number;
  label: string;
};

const GROUP_WIDTH = 46;
const HEIGHT = 34;

/** Small offsets that repeat, so strokes look drawn by hand but are the same on the server and in the browser. */
const WOBBLE = [0.8, -1.2, 0.4, 1.4, -0.6, 1, -1.5];
const wobble = (index: number) => WOBBLE[index % WOBBLE.length]!;

function strokePath(index: number) {
  const left = Math.floor(index / 5) * GROUP_WIDTH;
  const place = index % 5;
  if (place === 4) {
    return `M${left + 1} ${25 + wobble(index)} Q${left + 18} 16 ${left + 37} ${8 + wobble(index + 3)}`;
  }
  const x = left + 6 + place * 8;
  return `M${x + wobble(index)} ${4 + wobble(index + 1)} Q${x + wobble(index + 2)} 17 ${x - wobble(index)} ${30 + wobble(index + 4)}`;
}

/** Counts the way you do on a whiteboard: four strokes and a fifth across. */
export function Tally({ total, done = total, color = "currentColor", weak = 0, label }: TallyProps) {
  const groups = Math.ceil(total / 5);
  const width = Math.max(groups * GROUP_WIDTH - 4, 8);
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${HEIGHT}`}
      style={{ width, maxWidth: "100%" }}
      className="block h-auto"
      fill="none"
      strokeWidth="2.6"
      strokeLinecap="round"
    >
      {Array.from({ length: total }, (_, index) => (
        <path
          key={`${index}-${index < done}`}
          d={strokePath(index)}
          pathLength={1}
          stroke={index < weak ? "var(--color-marker-red)" : index < done ? color : "var(--color-faint)"}
          className={index < done ? "draw" : undefined}
        />
      ))}
    </svg>
  );
}
