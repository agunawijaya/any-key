import { useId } from "react";
import { createRng } from "@/lib/kit/rng";
import { FONT_STACKS } from "../fonts";
import { glint, polar, star, type Point } from "./geometry";
import type { Inks } from "./inks";

/*
 * The things the magician handles: playing cards of our own design, the
 * three brass dials the audience sets, and the number that flies across
 * the stage trailing gold dust.
 */

const CARD = { w: 86, h: 122 };

/** A card standing on its bottom edge's middle; blank faces wait for a number. */
export function Card({ inks, face, number, tilt = 0 }: { inks: Inks; face: boolean; number?: string; tilt?: number }) {
  const { w, h } = CARD;
  return (
    <g transform={`rotate(${tilt}) translate(${-w / 2} ${-h})`}>
      {face ? (
        <g>
          <rect width={w} height={h} rx={8} fill="#fbf4e2" stroke={inks.ink} strokeWidth={3.4} />
          <rect x={6} y={6} width={w - 12} height={h - 12} rx={5} fill="none" stroke={inks.red} strokeWidth={2} />
          {number ? (
            <text x={w / 2} y={h / 2 + 4} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={52} fill={inks.red}>
              {number}
            </text>
          ) : (
            <path d={star(w / 2, h / 2, 14, 6)} fill={inks.gold} opacity={0.5} />
          )}
        </g>
      ) : (
        <g transform={`translate(${w / 2} ${h / 2})`}>
          <CardBack inks={inks} w={w} h={h} />
        </g>
      )}
    </g>
  );
}

/** The back every card in the show shares: red stock, a gold lattice and a star. Centred on its middle. */
export function CardBack({ inks, w, h }: { inks: Inks; w: number; h: number }) {
  const clip = `card${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <g transform={`translate(${-w / 2} ${-h / 2})`}>
      <rect width={w} height={h} rx={8} fill={inks.red} stroke={inks.ink} strokeWidth={3.4} />
      <rect x={7} y={7} width={w - 14} height={h - 14} rx={5} fill="none" stroke={inks.goldLight} strokeWidth={2.4} />
      <clipPath id={clip}>
        <rect x={9} y={9} width={w - 18} height={h - 18} rx={4} />
      </clipPath>
      <path d={backLattice(w, h)} stroke={inks.goldLight} strokeWidth={1.4} opacity={0.6} clipPath={`url(#${clip})`} />
      <path d={star(w / 2, h / 2, 14, 6, 8)} fill={inks.goldLight} stroke={inks.ink} strokeWidth={1.4} />
    </g>
  );
}

function backLattice(w: number, h: number) {
  let d = "";
  for (let k = -h; k < w + h; k += 14) d += `M${k} 0L${k + h} ${h}M${k + h} 0L${k} ${h}`;
  return `${d}`;
}

/** A fan of card backs, pivoting at the bottom, for a hand that shows the deck. */
export function CardFan({ inks, count = 5, spread = 14 }: { inks: Inks; count?: number; spread?: number }) {
  return (
    <g transform="scale(0.72)">
      {Array.from({ length: count }, (_, i) => (
        <Card key={i} inks={inks} face={false} tilt={(i - (count - 1) / 2) * spread} />
      ))}
    </g>
  );
}

/* ---------- The dials ---------- */

export function Dial({ inks, x, y, divisor, value, size = 1 }: { inks: Inks; x: number; y: number; divisor: number; value: number; size?: number }) {
  const r = 46;
  const ticks = Array.from({ length: divisor }, (_, i) => {
    const a = -Math.PI / 2 + ((i - value) * Math.PI * 2) / divisor;
    return { i, a };
  });
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <circle r={r + 12} fill={inks.goldShade} stroke={inks.ink} strokeWidth={4} />
      <circle r={r} fill="#fbf0d4" stroke={inks.ink} strokeWidth={3} />
      {ticks.map(({ i, a }) => {
        const p = polar(r - 15, a);
        return (
          <text key={i} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={i === value ? 26 : 15} fill={i === value ? inks.red : inks.ink}>
            {i}
          </text>
        );
      })}
      <path d={`M0 ${-r - 18}l-9 -14h18Z`} fill={inks.red} stroke={inks.ink} strokeWidth={2.6} />
      <circle r={8} fill={inks.gold} stroke={inks.ink} strokeWidth={2.4} />
      <rect x={-34} y={r + 18} width={68} height={34} rx={6} fill={inks.red} stroke={inks.ink} strokeWidth={3} />
      <text y={r + 43} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={24} fill="#fbf0d4">
        {`÷${divisor}`}
      </text>
    </g>
  );
}

/* ---------- The flight ---------- */

export type Arc = { from: Point; control: Point; to: Point };

export const pointOnArc = (arc: Arc, t: number): Point => ({
  x: (1 - t) * (1 - t) * arc.from.x + 2 * (1 - t) * t * arc.control.x + t * t * arc.to.x,
  y: (1 - t) * (1 - t) * arc.from.y + 2 * (1 - t) * t * arc.control.y + t * t * arc.to.y,
});

const headingOnArc = (arc: Arc, t: number) => {
  const dx = 2 * (1 - t) * (arc.control.x - arc.from.x) + 2 * t * (arc.to.x - arc.control.x);
  const dy = 2 * (1 - t) * (arc.control.y - arc.from.y) + 2 * t * (arc.to.y - arc.control.y);
  return Math.atan2(dy, dx);
};

/**
 * The number in flight at `t` along its arc, spinning like a boomerang, with
 * a wake of gold dust that lingers and drifts down behind it.
 */
export function Flight({ inks, arc, t, text, seed = 7 }: { inks: Inks; arc: Arc; t: number; text: string; seed?: number }) {
  const rng = createRng(`dust-${seed}`);
  const head = pointOnArc(arc, t);
  const motes = Array.from({ length: 420 }, () => {
    const along = rng.float();
    const back = t - along * Math.min(t, 0.75);
    const p = pointOnArc(arc, Math.max(0, back));
    const age = t - back;
    const spread = 6 + age * 160;
    const angle = rng.float() * Math.PI * 2;
    const fall = age * age * 260;
    return {
      x: p.x + Math.cos(angle) * spread * rng.float(),
      y: p.y + Math.sin(angle) * spread * rng.float() + fall,
      r: (1 - age) * (1.2 + rng.float() * 3.4),
      glint: rng.float() < 0.08,
      fade: Math.max(0, 1 - age * 1.3),
    };
  });
  const trail = Array.from({ length: 28 }, (_, i) => pointOnArc(arc, Math.max(0, t - (i / 28) * Math.min(t, 0.5))));
  const glow = `glow${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const spin = Math.sin(t * Math.PI * 3) * 14 + (headingOnArc(arc, t) * 180) / Math.PI / 6;
  return (
    <g>
      <defs>
        <radialGradient id={glow}>
          <stop offset="0" stopColor={inks.goldLight} stopOpacity={0.55} />
          <stop offset="1" stopColor={inks.goldLight} stopOpacity={0} />
        </radialGradient>
      </defs>
      <path d={`M${trail.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}`} stroke={inks.goldLight} strokeWidth={44} strokeLinecap="round" fill="none" opacity={0.35} />
      <path d={`M${trail.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}`} stroke={inks.gold} strokeWidth={6} strokeLinecap="round" fill="none" strokeDasharray="2 14" />
      {motes.map((m, i) =>
        m.glint ? (
          <path key={i} d={glint(m.x, m.y, 6 + m.r * 3)} fill={inks.goldLight} opacity={m.fade} />
        ) : (
          // Three golds, so the dust still reads against the matinee's pale sunburst.
          <circle key={i} cx={m.x} cy={m.y} r={Math.max(0.4, m.r)} fill={i % 3 === 0 ? inks.goldLight : i % 3 === 1 ? inks.gold : inks.goldShade} opacity={m.fade} />
        ),
      )}
      <g transform={`translate(${head.x.toFixed(1)} ${head.y.toFixed(1)}) rotate(${spin.toFixed(1)})`}>
        <circle r={130} fill={`url(#${glow})`} />
        <text textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={132} fill={inks.ink} transform="translate(7 8)">
          {text}
        </text>
        <text textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={132} fill={inks.gold} stroke={inks.ink} strokeWidth={5} paintOrder="stroke">
          {text}
        </text>
        <text
          textAnchor="middle"
          dominantBaseline="central"
          fontFamily={FONT_STACKS.banner}
          fontSize={132}
          fill="none"
          stroke={inks.goldLight}
          strokeWidth={2}
          transform="translate(-3 -4)"
          opacity={0.8}
        >
          {text}
        </text>
        <path d={glint(-58, -48, 22)} fill="#fffbe8" />
      </g>
    </g>
  );
}
