import type { RasetId } from "@/lib/sol-y-sombra/course";
import type { RecorteMove } from "@/lib/sol-y-sombra/rig/recortes";

/*
 * The cards' little pictures for the Course Camarguaise and the Recortes,
 * in the same hand as the corrida's: a figure in a few strokes, the bull's
 * horns as curves, the rosette as a red dot, the barrier as a bar.
 */

const ink = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const red = { fill: "var(--sy-red)", stroke: "currentColor", strokeWidth: 1.4 };

function Runner({ x, y = 0, lean = 18 }: { x: number; y?: number; lean?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${lean} 0 28)`}>
      <circle cx="0" cy="9" r="3.6" {...ink} />
      <path d="M0 13 L0 27 M0 27 L-6 39 M0 27 L6 37 M0 17 L-6 23 M0 17 L7 13" {...ink} />
    </g>
  );
}

function Horns({ x, y, scale = 1, lyre = false }: { x: number; y: number; scale?: number; lyre?: boolean }) {
  const d = lyre ? "M-6 4 C-10 -2 -9 -9 -4 -12 M6 4 C10 -2 9 -9 4 -12 M-6 4 Q0 8 6 4" : "M-7 2 C-9 -3 -6 -7 -2 -8 M7 2 C9 -3 6 -7 2 -8 M-7 2 Q0 6 7 2";
  return <path transform={`translate(${x} ${y}) scale(${scale})`} d={d} {...ink} strokeWidth={2} />;
}

export function RasetIcon({ line }: { line: RasetId }) {
  return (
    <svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true" focusable="false">
      {/* The barrier along the top, the bull's head below it. */}
      <path d="M4 8 L60 8" {...ink} strokeWidth={3} />
      <Horns x={line === "long" ? 18 : 24} y={34} scale={0.9} lyre />
      <circle cx={line === "long" ? 18 : 24} cy={31} r={2.6} {...red} />
      {line === "tight" && (
        <>
          <path d="M44 44 Q30 34 34 14" {...ink} strokeDasharray="2 3" />
          <Runner x={40} y={4} />
        </>
      )}
      {line === "long" && (
        <>
          <path d="M60 44 Q30 40 40 14" {...ink} strokeDasharray="2 3" />
          <Runner x={48} y={4} />
        </>
      )}
      {line === "called" && (
        <>
          <path d="M46 44 Q32 34 36 14" {...ink} strokeDasharray="2 3" />
          <Runner x={44} y={4} />
          <g transform="translate(8 14)">
            <circle cx="0" cy="4" r="3" {...ink} />
            <path d="M0 7 L0 18 M0 10 L6 6" {...ink} />
          </g>
        </>
      )}
    </svg>
  );
}

export function RecorteIcon({ move }: { move: RecorteMove }) {
  return (
    <svg viewBox="0 0 64 48" width="64" height="48" aria-hidden="true" focusable="false">
      <path d="M4 44 L60 44" {...ink} strokeWidth={1.4} opacity={0.5} />
      {move === "quiebro" && (
        <>
          <path d="M8 34 Q30 30 56 34" {...ink} strokeDasharray="2 3" />
          <Horns x={12} y={30} scale={0.8} />
          <Runner x={34} y={4} lean={-16} />
        </>
      )}
      {move === "spin" && (
        <>
          <path d="M8 36 Q30 32 56 36" {...ink} strokeDasharray="2 3" />
          <Horns x={12} y={32} scale={0.8} />
          <path d="M24 10 A9 4 0 1 0 44 10" {...ink} strokeWidth={1.6} />
          <Runner x={34} y={6} lean={0} />
        </>
      )}
      {move === "leap" && (
        <>
          <Horns x={30} y={38} scale={0.9} />
          <path d="M14 40 Q30 -2 50 40" {...ink} strokeDasharray="2 3" />
          <Runner x={30} y={-4} lean={0} />
        </>
      )}
      {move === "vault" && (
        <>
          <path d="M10 40 Q12 30 22 30 L46 30 Q54 30 54 40" {...ink} />
          <Horns x={54} y={30} scale={0.8} />
          <g transform="translate(32 16) rotate(90)">
            <circle cx="0" cy="-12" r="3.4" {...ink} />
            <path d="M0 -8 L0 6 M0 6 L-3 16 M0 6 L3 16 M0 -5 L-9 -10 M0 -5 L9 -10" {...ink} />
          </g>
        </>
      )}
    </svg>
  );
}
