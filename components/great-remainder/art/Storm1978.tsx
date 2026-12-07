import { FONT_STACKS } from "../fonts";
import { glint } from "./geometry";
import type { Inks } from "./inks";

/*
 * The 1978 Undo Machine's finale, made harmless: a bolt of lightning typed
 * out of letters, the way a 1970s printout drew pictures, striking a teacup
 * on a stool. The bolt's shape is our own; only the idea of drawing it with
 * a typewriter's X is borrowed from the printouts of the time.
 */

/** The bolt as typed rows: how far each row is indented, and what is typed there. */
export const BOLT_ROWS: { indent: number; text: string }[] = [
  ...Array.from({ length: 7 }, (_, i) => ({ indent: 3 + i, text: "X X" })),
  { indent: 6, text: "XXXXX X" },
  { indent: 6, text: "X    X" },
  ...Array.from({ length: 6 }, (_, i) => ({ indent: 7 + i, text: "X X" })),
  { indent: 13, text: "XX" },
  { indent: 14, text: "*" },
];

const CHAR = { w: 15, h: 26 };

/** Where the bolt's tip lands, relative to where it is drawn from. */
export const boltTip = () => {
  const last = BOLT_ROWS.at(-1)!;
  return { x: last.indent * CHAR.w + CHAR.w / 2, y: BOLT_ROWS.length * CHAR.h };
};

/**
 * The typed bolt, its rows appearing top to bottom as `typed` goes from 0
 * to 1, glowing while `flash` is above 0.
 */
export function TypedBolt({ inks, x, y, typed, flash }: { inks: Inks; x: number; y: number; typed: number; flash: number }) {
  const shown = Math.round(typed * BOLT_ROWS.length);
  return (
    <g transform={`translate(${x} ${y})`}>
      {flash > 0 &&
        BOLT_ROWS.slice(0, shown).map((row, i) => (
          <rect key={`g${i}`} x={row.indent * CHAR.w - 10} y={i * CHAR.h - 4} width={row.text.length * CHAR.w + 20} height={CHAR.h + 8} rx={12} fill={inks.boltGlow} opacity={0.55 * flash} />
        ))}
      {BOLT_ROWS.slice(0, shown).map((row, i) => (
        <text
          key={i}
          x={row.indent * CHAR.w}
          y={(i + 0.8) * CHAR.h}
          fontFamily={FONT_STACKS.type}
          fontWeight={700}
          fontSize={26}
          fill={inks.bolt}
          stroke={inks.ink}
          strokeWidth={4}
          paintOrder="stroke"
          xmlSpace="preserve"
          style={{ whiteSpace: "pre" }}
        >
          {row.text}
        </text>
      ))}
    </g>
  );
}

/**
 * A teacup on a three-legged stool, its top at the origin. `struck` (0 to 1)
 * is how long since the bolt arrived: a flash, a puff of soot, a rattle and a
 * wisp of steam that never stops.
 */
export function TeacupOnStool({ inks, struck, time }: { inks: Inks; struck: number; time: number }) {
  const rattle = struck > 0 && struck < 0.6 ? Math.sin(time * 70) * 3 * (1 - struck / 0.6) : 0;
  const soot = Math.min(1, struck * 3);
  return (
    <g>
      {/* The stool. */}
      <path d="M-56 34L-70 150M56 34L70 150M0 38V150" stroke={inks.ink} strokeWidth={13} strokeLinecap="round" />
      <path d="M-56 34L-70 150M56 34L70 150M0 38V150" stroke={inks.floorLight} strokeWidth={7} strokeLinecap="round" />
      <ellipse cy={30} rx={74} ry={16} fill={inks.floor} stroke={inks.ink} strokeWidth={4} />
      <path d="M-62 92H62" stroke={inks.ink} strokeWidth={6} />
      <g transform={`translate(${rattle.toFixed(2)} 0)`}>
        {/* Saucer, cup and handle. */}
        <ellipse cy={24} rx={60} ry={11} fill={inks.cardFace} stroke={inks.ink} strokeWidth={4} />
        <path d="M30 -14Q58 -16 54 4Q50 16 30 12" fill="none" stroke={inks.ink} strokeWidth={10} strokeLinecap="round" />
        <path d="M30 -14Q58 -16 54 4Q50 16 30 12" fill="none" stroke={inks.cardFace} strokeWidth={4} strokeLinecap="round" />
        <path d="M-40 -26H40V-6Q40 22 0 22Q-40 22 -40 -6Z" fill={inks.cardFace} stroke={inks.ink} strokeWidth={4} strokeLinejoin="round" />
        <path d="M-36 -12H36" stroke={inks.red} strokeWidth={5} />
        <path d="M-30 -2Q0 6 30 -2" stroke={inks.gold} strokeWidth={3} fill="none" />
        <ellipse cy={-26} rx={40} ry={8} fill={soot > 0 ? inks.ink : inks.teaInCup} stroke={inks.ink} strokeWidth={3} opacity={soot > 0 ? 0.35 + 0.65 * soot : 1} />
      </g>
      {/* Steam: before the strike a polite curl, after it a little cloud with a bolt of its own. */}
      {struck <= 0 ? (
        <path d={`M-8 -40q-10 -16 0 -30t0 -30M10 -42q-10 -14 0 -26`} stroke={inks.steam} strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.75} transform={`translate(0 ${Math.sin(time * 2) * 2})`} />
      ) : (
        <g opacity={Math.min(1, struck * 4)} transform={`translate(0 ${-60 - struck * 30})`}>
          <path d="M-46 0q-18 0 -18 -16t20 -18q6 -18 26 -16q12 -14 30 -4q22 -6 26 14q18 4 14 22q-2 18 -24 18Z" fill={inks.soot} stroke={inks.ink} strokeWidth={4} strokeLinejoin="round" />
          <path d="M-6 -24l-10 16h10l-8 16" stroke={inks.bolt} strokeWidth={4} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      )}
      {struck > 0 && struck < 0.5 && <path d={glint(0, -30, 70 * (1 - struck * 2))} fill={inks.boltGlow} opacity={1 - struck * 2} />}
    </g>
  );
}
