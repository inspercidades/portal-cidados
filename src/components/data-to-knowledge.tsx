/** Dados, Informação, Conhecimento: a mesma malha de pontos, cada vez mais conectada. */

type Cell = readonly [row: number, col: number];

const R = 50;
const DX = 124;
const DY = 102;
const ROWS = 5;
const COLS = 4;
const WIDTH = 2 * R + (COLS - 1) * DX + DX / 2;
const HEIGHT = 2 * R + (ROWS - 1) * DY;

const at = ([row, col]: Cell) => ({
  x: R + col * DX + (row % 2) * (DX / 2),
  y: R + row * DY,
});

const STEPS: { dots: Cell[]; lines: Cell[][] }[] = [
  { dots: [[0, 1], [1, 2], [2, 0], [2, 2], [4, 1]], lines: [] },
  {
    dots: [[0, 1], [1, 2], [2, 0], [2, 2], [4, 1]],
    lines: [
      [
        [2, 0],
        [0, 1],
        [1, 2],
      ],
      [
        [2, 2],
        [4, 1],
      ],
    ],
  },
  {
    dots: [
      [1, 1],
      [2, 1],
      [2, 2],
      [3, 1],
      [3, 2],
    ],
    lines: [
      [
        [1, 1],
        [2, 1],
        [2, 2],
        [3, 2],
        [3, 1],
      ],
    ],
  },
];

function Diagram({ dots, lines }: (typeof STEPS)[number]) {
  const all: Cell[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) all.push([row, col]);
  }
  const isDot = (cell: Cell) =>
    dots.some(([row, col]) => row === cell[0] && col === cell[1]);

  return (
    <svg
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="block h-auto w-full"
      aria-hidden="true"
    >
      {all
        .filter((cell) => !isDot(cell))
        .map((cell) => {
          const { x, y } = at(cell);
          return (
            <circle
              key={`${cell[0]}-${cell[1]}`}
              cx={x}
              cy={y}
              r={R}
              className="fill-foreground/10"
            />
          );
        })}
      {lines.map((path) => (
        <polyline
          key={path.map((cell) => cell.join("-")).join(" ")}
          points={path
            .map((cell) => {
              const { x, y } = at(cell);
              return `${x},${y}`;
            })
            .join(" ")}
          fill="none"
          strokeWidth={40}
          strokeLinejoin="round"
          className="stroke-foreground"
        />
      ))}
      {dots.map((cell) => {
        const { x, y } = at(cell);
        return (
          <circle
            key={`d-${cell[0]}-${cell[1]}`}
            cx={x}
            cy={y}
            r={R}
            className="fill-foreground"
          />
        );
      })}
    </svg>
  );
}

export function DataToKnowledge({ labels }: { labels: readonly string[] }) {
  return (
    <ul className="grid w-full grid-cols-3 gap-2">
      {STEPS.map((step, index) => (
        <li
          key={labels[index]}
          className="flex flex-col items-center gap-3 border border-foreground/10 p-4"
        >
          <Diagram {...step} />
          <span className="font-inter text-xs font-normal text-foreground/70">
            {labels[index]}
          </span>
        </li>
      ))}
    </ul>
  );
}
