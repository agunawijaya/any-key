import { memo, useId } from "react";
import { createRng } from "@/lib/kit/rng";
import { FONT_STACKS } from "../fonts";
import { glint, smoothClosed, star, sunburst, type Point } from "./geometry";
import type { Inks } from "./inks";

/*
 * Always 1089's props: the envelope that hangs over the stage from the
 * start, sealed with wax, the prediction card inside it with the number in
 * gold ink, the strip that tears off its top, and the chalk slate where the
 * player's sums are done.
 *
 * The envelope is never opened at the seal: its top edge tears off by
 * itself, so the wax stays whole for everyone to see.
 */

export const ENVELOPE = { w: 500, h: 316, tear: 30 };

const uidOf = (id: string) => id.replace(/[^a-zA-Z0-9_-]/g, "");

/** The zigzag of the tear, left to right, `ENVELOPE.tear` below the top edge. */
function tearLine(w: number, y: number) {
  const rng = createRng("envelope-tear");
  const points: Point[] = [];
  const steps = 26;
  for (let i = 0; i <= steps; i++) {
    const x = -w / 2 + (w * i) / steps;
    points.push({ x, y: y + (i % 2 === 0 ? -4 : 5) + (rng.float() - 0.5) * 5 });
  }
  return points;
}

const TEAR = tearLine(ENVELOPE.w, -ENVELOPE.h / 2 + ENVELOPE.tear);
const tearPath = (points: Point[]) => points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");

/** The wax seal's outline: a round blob that spread a little unevenly when it was pressed. */
const SEAL_EDGE = (() => {
  const rng = createRng("wax-seal");
  return smoothClosed(
    Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      const r = 46 + (rng.float() - 0.5) * 9;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r };
    }),
  );
})();

/** The wax seal, centred on its middle: pressed with the show's star. */
export function WaxSeal({ inks, scale = 1 }: { inks: Inks; scale?: number }) {
  return (
    <g transform={`scale(${scale})`}>
      <path d={SEAL_EDGE} fill="#000000" opacity={0.25} transform="translate(4 5)" />
      <path d={SEAL_EDGE} fill={inks.gold} stroke={inks.ink} strokeWidth={4} />
      <circle r={32} fill={inks.goldShade} stroke={inks.ink} strokeWidth={2.2} />
      <circle r={28} fill={inks.gold} />
      <path d={star(0, 1, 22, 9)} fill={inks.goldShade} stroke={inks.ink} strokeWidth={1.8} />
      <path d={star(-1, 0, 19, 8)} fill={inks.goldLight} />
      <path d="M-34 -18Q-26 -34 -8 -38" stroke="#fffbe8" strokeWidth={4} fill="none" strokeLinecap="round" opacity={0.75} />
    </g>
  );
}

type EnvelopeProps = {
  inks: Inks;
  /** 0 whole, 1 the top strip torn right off (the strip itself is drawn by `TornStrip`). */
  torn: number;
  /** Drawn inside the envelope, behind its back panel: the card, rising. */
  inside?: React.ReactNode;
};

/**
 * The envelope, seen from the back with its flap sealed, centred on its
 * middle. Red stock with a gold rule, so it stands out on the matinee's
 * sunburst and under the evening's spotlight alike.
 */
export function SealedEnvelope({ inks, torn, inside }: EnvelopeProps) {
  const { w, h } = ENVELOPE;
  const uid = uidOf(useId());
  const top = -h / 2;
  // Once torn, the envelope's top is the zigzag; before, the straight edge.
  const outline = torn > 0 ? `${tearPath(TEAR)}L${w / 2} ${h / 2}L${-w / 2} ${h / 2}Z` : `M${-w / 2} ${top}H${w / 2}V${h / 2}H${-w / 2}Z`;
  return (
    <g>
      <defs>
        <clipPath id={`${uid}body`}>
          <path d={outline} />
        </clipPath>
        <clipPath id={`${uid}mouth`}>
          {/* Everything above the envelope's opening, plus the inside of the pocket. */}
          <rect x={-w / 2 - 400} y={-900} width={w + 800} height={900 + top + ENVELOPE.tear + 6} />
        </clipPath>
      </defs>
      {/* The inside of the pocket, dark, then whatever rises out of it. */}
      {torn > 0 && <path d={`${tearPath(TEAR)}L${w / 2 - 8} ${top + ENVELOPE.tear + 26}L${-w / 2 + 8} ${top + ENVELOPE.tear + 26}Z`} fill={inks.redShade} />}
      {inside && <g clipPath={`url(#${uid}mouth)`}>{inside}</g>}
      <EnvelopeBack inks={inks} outline={outline} clip={`${uid}body`} />
      {torn > 0 && <path d={tearPath(TEAR)} stroke={inks.cardFace} strokeWidth={5} fill="none" strokeLinejoin="round" />}
      {torn > 0 && <path d={tearPath(TEAR)} stroke={inks.ink} strokeWidth={2} fill="none" strokeLinejoin="round" transform="translate(0 4)" opacity={0.5} />}
    </g>
  );
}

const EnvelopeBack = memo(function EnvelopeBack({ inks, outline, clip }: { inks: Inks; outline: string; clip: string }) {
  const { w, h } = ENVELOPE;
  const top = -h / 2;
  const flapTip = { x: 0, y: 34 };
  const flap = `M${-w / 2} ${top}L${flapTip.x - 30} ${flapTip.y - 10}Q${flapTip.x} ${flapTip.y + 12} ${flapTip.x + 30} ${flapTip.y - 10}L${w / 2} ${top}Z`;
  const sides = `M${-w / 2} ${h / 2}L-36 ${22}M${w / 2} ${h / 2}L36 ${22}`;
  return (
    <g>
      <path d={outline} fill="#000000" opacity={0.28} transform="translate(10 12)" />
      <path d={outline} fill={inks.red} stroke={inks.ink} strokeWidth={5} strokeLinejoin="round" />
      <g clipPath={`url(#${clip})`}>
        {/* The bottom and side flaps' folds, then the sealed top flap over them. */}
        <path d={`M${-w / 2} ${h / 2}L-36 22L36 22L${w / 2} ${h / 2}Z`} fill={inks.redShade} opacity={0.35} />
        <path d={sides} stroke={inks.ink} strokeWidth={3} fill="none" opacity={0.7} />
        <path d={flap} fill="#000000" opacity={0.2} transform="translate(0 7)" />
        <path d={flap} fill={inks.red} stroke={inks.ink} strokeWidth={3.4} strokeLinejoin="round" />
        <path d={`M${-w / 2 + 26} ${top + 10}L${flapTip.x - 18} ${flapTip.y - 18}`} stroke={inks.velvetLight} strokeWidth={5} opacity={0.55} strokeLinecap="round" />
        {/* A gold rule just inside the edge. */}
        <rect x={-w / 2 + 14} y={top + 14} width={w - 28} height={h - 28} rx={4} fill="none" stroke={inks.gold} strokeWidth={3} />
        <rect x={-w / 2 + 21} y={top + 21} width={w - 42} height={h - 42} rx={3} fill="none" stroke={inks.gold} strokeWidth={1.2} strokeDasharray="2 6" />
        <text x={-w / 2 + 40} y={h / 2 - 40} fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={26} fill={inks.goldLight}>
          to be opened on stage
        </text>
        <g transform={`translate(${w / 2 - 104} ${h / 2 - 66}) rotate(-9)`}>
          <rect x={-74} y={-25} width={148} height={50} rx={5} fill="none" stroke={inks.goldLight} strokeWidth={3.4} />
          <rect x={-67} y={-18} width={134} height={36} rx={3} fill="none" stroke={inks.goldLight} strokeWidth={1.4} />
          <text y={9} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={26} letterSpacing={4} fill={inks.goldLight}>
            SEALED
          </text>
        </g>
      </g>
      <g transform={`translate(${flapTip.x} ${flapTip.y - 4})`}>
        <WaxSeal inks={inks} />
      </g>
    </g>
  );
});

/** The strip torn off the envelope's top, centred on its middle, flapping as it falls. */
export function TornStrip({ inks, curl }: { inks: Inks; curl: number }) {
  const { w } = ENVELOPE;
  const n = 18;
  const edge = (i: number) => {
    const x = -w / 2 + (w * i) / n;
    return { x, y: Math.sin((i / n) * Math.PI * 2 + curl) * 16 * Math.min(1, Math.abs(curl) + 0.2) };
  };
  const topEdge = Array.from({ length: n + 1 }, (_, i) => edge(i));
  const bottomEdge = TEAR.map((p) => ({ x: p.x, y: p.y + ENVELOPE.h / 2 + edge(((p.x + w / 2) / w) * n).y }));
  const d = `M${topEdge.map((p) => `${p.x.toFixed(1)} ${(p.y - ENVELOPE.tear / 2).toFixed(1)}`).join("L")}L${[...bottomEdge]
    .reverse()
    .map((p) => `${p.x.toFixed(1)} ${(p.y - ENVELOPE.tear / 2).toFixed(1)}`)
    .join("L")}Z`;
  return (
    <g>
      <path d={d} fill={inks.red} stroke={inks.ink} strokeWidth={3.4} strokeLinejoin="round" />
      <path d={`M${topEdge.map((p) => `${p.x.toFixed(1)} ${(p.y - ENVELOPE.tear / 2 + 9).toFixed(1)}`).join("L")}`} stroke={inks.gold} strokeWidth={2.4} fill="none" />
    </g>
  );
}

/**
 * Scraps shaken loose by the tear, centred on the tear line: they puff up
 * from its two ends, flip as they drift outwards and sink slowly. `age` is
 * seconds since the tear. Red outside and cream inside, like the envelope.
 */
export function PaperFlecks({ inks, age }: { inks: Inks; age: number }) {
  if (age <= 0 || age > 6) return null;
  const rng = createRng("paper-flecks-tear");
  const puff = 1 - Math.exp(-age * 2.2);
  return (
    <g opacity={Math.min(1, (6 - age) / 1.5)}>
      {Array.from({ length: 14 }, (_, i) => {
        const side = i % 2 === 0 ? -1 : 1;
        const startX = side * (110 + rng.float() * 130);
        const drift = side * (10 + rng.float() * 28);
        const lift = 70 + rng.float() * 110;
        const x = startX + drift * age + Math.sin(age * 2.4 + i) * 12;
        const y = -lift * puff + 7 * age * age;
        const turn = age * (90 + rng.float() * 200) * side;
        const size = 6 + rng.float() * 7;
        const flip = Math.cos(age * (3 + rng.float() * 3) + i);
        return (
          <g key={i} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)}) scale(1 ${Math.max(0.2, Math.abs(flip)).toFixed(2)})`}>
            <path d={`M${-size} ${-size * 0.6}L${size} ${-size * 0.4}L${size * 0.7} ${size * 0.6}L${-size * 0.8} ${size * 0.5}Z`} fill={flip > 0 ? inks.red : inks.cardFace} stroke={inks.ink} strokeWidth={1.6} />
          </g>
        );
      })}
    </g>
  );
}

export const PREDICTION_CARD = { w: 420, h: 236 };

/**
 * The prediction card, centred on its middle: cream board, a red border, and
 * the number written in gold ink. `shine` (0 to 1) sweeps a gleam across
 * the wet ink.
 */
export function PredictionCard({ inks, number, shine = 0 }: { inks: Inks; number: string; shine?: number }) {
  const { w, h } = PREDICTION_CARD;
  const uid = uidOf(useId());
  const sweep = -w / 2 - 120 + shine * (w + 240);
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}ink`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={inks.goldLight} />
          <stop offset="0.5" stopColor={inks.gold} />
          <stop offset="1" stopColor={inks.goldShade} />
        </linearGradient>
        <clipPath id={`${uid}digits`}>
          <text y={22} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={128} letterSpacing={3}>
            {number}
          </text>
        </clipPath>
      </defs>
      <rect x={-w / 2 + 8} y={-h / 2 + 10} width={w} height={h} rx={12} fill="#000000" opacity={0.3} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={12} fill={inks.cardFace} stroke={inks.ink} strokeWidth={4.4} />
      <rect x={-w / 2 + 11} y={-h / 2 + 11} width={w - 22} height={h - 22} rx={7} fill="none" stroke={inks.red} strokeWidth={3.4} />
      <rect x={-w / 2 + 18} y={-h / 2 + 18} width={w - 36} height={h - 36} rx={5} fill="none" stroke={inks.gold} strokeWidth={1.4} />
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sy]) => (
        <path key={`${sx}${sy}`} d={star(sx * (w / 2 - 34), sy * (h / 2 - 34), 11, 4.5)} fill={inks.red} />
      ))}
      <text y={-h / 2 + 50} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={27} fill={inks.cardText}>
        my prediction
      </text>
      <path d={`M-118 ${-h / 2 + 60}H-44M44 ${-h / 2 + 60}H118`} stroke={inks.cardText} strokeWidth={1.6} opacity={0.6} />
      {/* The number: a hard shadow, the gold ink in its outline, then a highlight edge. */}
      <text x={6} y={29} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={128} letterSpacing={3} fill={inks.ink}>
        {number}
      </text>
      <text y={22} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={128} letterSpacing={3} fill={`url(#${uid}ink)`} stroke={inks.ink} strokeWidth={5} paintOrder="stroke">
        {number}
      </text>
      <text x={-3} y={18} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={128} letterSpacing={3} fill="none" stroke="#fffbe8" strokeWidth={2} opacity={0.75}>
        {number}
      </text>
      {shine > 0 && shine < 1 && (
        <g clipPath={`url(#${uid}digits)`}>
          <path d={`M${sweep} -120l60 0l-90 260l-60 0Z`} fill="#fffbe8" opacity={0.8} />
        </g>
      )}
    </g>
  );
}

/** The light the card rises in: a lamp glow, slow rays and a few glints, centred on the card. */
export function RisingGlow({ inks, amount, time }: { inks: Inks; amount: number; time: number }) {
  if (amount <= 0) return null;
  return (
    <g opacity={Math.min(1, amount * 1.3)}>
      <path d={sunburst(0, 0, 330 + amount * 90, 30, time * 0.25)} fill={inks.goldLight} opacity={inks.haloRays * 0.9} />
      <circle r={250} fill={inks.lamp} opacity={0.32} />
      <ellipse rx={290} ry={190} fill={inks.lamp} opacity={0.3} />
    </g>
  );
}

/** Glints that twinkle round the risen card. */
export function CardGlints({ inks, amount, time }: { inks: Inks; amount: number; time: number }) {
  const spots = [
    [-250, -110, 26],
    [236, -136, 20],
    [262, 70, 24],
    [-238, 96, 16],
    [-60, -168, 14],
    [120, 150, 12],
  ];
  return (
    <g>
      {spots.map(([dx, dy, r], i) => {
        const twinkle = 0.7 + 0.3 * Math.sin(time * 5 + i * 1.7);
        return <path key={i} d={glint(dx, dy, r * amount * twinkle)} fill="#fffbe8" stroke={inks.gold} strokeWidth={1.4} />;
      })}
    </g>
  );
}

/* ---------- The slate ---------- */

/** One line of chalk: its digits, a sign in front, a rule under it, and how many leading zeros are written faintly. */
export type SlateLine = { text: string; sign?: "−" | "+"; rule?: "single" | "double"; strong?: boolean; faint?: number };

/**
 * A chalk slate on an easel, centred on its board: the player's sums worked
 * down in columns, a rule under each subtraction and addition.
 */
export function ChalkSlate({ inks, lines, written = lines.length, heading, rows = lines.length }: { inks: Inks; lines: SlateLine[]; written?: number; heading?: string; rows?: number }) {
  const w = 236;
  const rowH = 62;
  // A slate keeps its size while the sums are written on it one line at a time.
  const h = 96 + Math.max(rows, lines.length) * rowH;
  const top = -h / 2;
  const right = 84;
  return (
    <g>
      <path d={`M-74 ${h / 2 - 10}L-100 ${h / 2 + 150}M74 ${h / 2 - 10}L100 ${h / 2 + 150}M0 ${h / 2}V${h / 2 + 140}`} stroke={inks.ink} strokeWidth={12} strokeLinecap="round" />
      <path d={`M-74 ${h / 2 - 10}L-100 ${h / 2 + 150}M74 ${h / 2 - 10}L100 ${h / 2 + 150}M0 ${h / 2}V${h / 2 + 140}`} stroke={inks.floorLight} strokeWidth={6} strokeLinecap="round" />
      <rect x={-w / 2 + 8} y={top + 10} width={w} height={h} rx={12} fill="#000000" opacity={0.25} />
      <rect x={-w / 2} y={top} width={w} height={h} rx={12} fill={inks.floor} stroke={inks.ink} strokeWidth={5} />
      <rect x={-w / 2 + 14} y={top + 14} width={w - 28} height={h - 28} rx={6} fill={inks.slate} />
      {heading && (
        <text y={top + 52} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={25} fill={inks.chalk} opacity={0.85}>
          {heading}
        </text>
      )}
      {lines.slice(0, written).map((line, i) => {
        const y = top + 76 + (i + 0.5) * rowH;
        return (
          <g key={i}>
            {line.sign && (
              <text x={-96} y={y} dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={40} fill={inks.chalk}>
                {line.sign}
              </text>
            )}
            <text x={right} y={y} textAnchor="end" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={line.strong ? 50 : 44} letterSpacing={6} fill={line.strong ? inks.goldLight : inks.chalk}>
              {line.faint ? <tspan opacity={0.4}>{line.text.slice(0, line.faint)}</tspan> : null}
              {line.text.slice(line.faint ?? 0)}
            </text>
            {line.rule && <path d={`M-86 ${y + rowH / 2 - 4}H${right + 6}`} stroke={inks.chalk} strokeWidth={3} strokeLinecap="round" opacity={0.9} />}
            {line.rule === "double" && <path d={`M-86 ${y + rowH / 2 + 4}H${right + 6}`} stroke={inks.chalk} strokeWidth={3} strokeLinecap="round" opacity={0.9} />}
          </g>
        );
      })}
    </g>
  );
}
