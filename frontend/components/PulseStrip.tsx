const COLS = 18;
const ROWS = 4;
const CELL = 14;

// A single calm pulse row; authored for DevPulse as a dot-matrix readout,
// not a contribution heatmap.
const PULSE = [
  0.22, 0.2, 0.28, 0.46, 0.72, 0.95, 0.7, 0.44, 0.3, 0.24, 0.26, 0.42, 0.68,
  0.9, 0.62, 0.38, 0.24, 0.2,
];

export function PulseStrip({ className }: { className?: string }) {
  const width = COLS * CELL;
  const height = ROWS * CELL;
  const dots = [];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const isPulse = row === 1;
      const opacity = isPulse ? PULSE[col] : 0.14 + ((row * COLS + col) % 3) * 0.05;

      dots.push(
        <circle
          key={`${row}-${col}`}
          cx={col * CELL + CELL / 2}
          cy={row * CELL + CELL / 2}
          r={isPulse ? 2 : 1.4}
          fill={isPulse ? "var(--accent)" : "var(--muted)"}
          fillOpacity={opacity}
        />
      );
    }
  }

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${width} ${height}`}
      className={className}
    >
      {dots}
    </svg>
  );
}
