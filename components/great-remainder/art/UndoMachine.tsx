import { memo, useId } from "react";
import { label, opposite, undoChain, type Step } from "@/lib/great-remainder/undo";
import { FONT_STACKS } from "../fonts";
import { glint, type Point } from "./geometry";
import type { Inks } from "./inks";

/*
 * Act three's apparatus: a machine of brass pipes and valves on a walnut
 * board. A number poured into the funnel runs downhill through six valves,
 * each doing one sum, and out of the tap at the bottom. Throw the lever and
 * the liquid runs uphill instead, from the tap back to the funnel, and every
 * valve plate flips over to the sum that undoes it.
 *
 * The route snakes: along the top row to the right, down a tall glass riser,
 * and back along the bottom row to the left. Glass bulbs between the valves
 * show the number the liquid carries at that point.
 */

const uidOf = (raw: string) => raw.replace(/[^a-zA-Z0-9_-]/g, "");
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t);

/* ---------- The layout, in the machine's own units ---------- */

const BOARD = { left: -410, right: 410, top: -300, bottom: 282 };

/** Three levels, each sloping down the way the liquid runs forward: right, then left, then right again. */
type Level = { from: Point; to: Point };
const LEVELS: Level[] = [
  { from: { x: -350, y: -192 }, to: { x: 300, y: -172 } },
  { from: { x: 300, y: 12 }, to: { x: -290, y: 32 } },
  { from: { x: -290, y: 196 }, to: { x: 330, y: 216 } },
];

const onLevel = (level: number, x: number): Point => {
  const { from, to } = LEVELS[level];
  return { x, y: lerp(from.y, to.y, (x - from.x) / (to.x - from.x)) };
};

/** A tall glass pipe joining two levels: the liquid falls down it going forward and climbs it going back. */
type RiserSpec = { x: number; top: number; bottom: number };
const RISERS: RiserSpec[] = [
  { x: LEVELS[0].to.x, top: LEVELS[0].to.y + 24, bottom: LEVELS[1].from.y - 24 },
  { x: LEVELS[1].to.x, top: LEVELS[1].to.y + 24, bottom: LEVELS[2].from.y - 24 },
];

/**
 * Where each number shows: bulb k holds the number after k sums. Bulbs 2
 * and 4 are the risers, where the number rides the liquid like a cork.
 */
const BULBS: Point[] = [
  onLevel(0, -252),
  onLevel(0, 14),
  { x: RISERS[0].x, y: (RISERS[0].top + RISERS[0].bottom) / 2 },
  onLevel(1, 72),
  { x: RISERS[1].x, y: (RISERS[1].top + RISERS[1].bottom) / 2 },
  onLevel(2, -26),
  onLevel(2, 236),
];
const RISER_BULBS: Record<number, number> = { 2: 0, 4: 1 };
const VALVES: Point[] = [onLevel(0, -120), onLevel(0, 148), onLevel(1, 206), onLevel(1, -70), onLevel(2, -160), onLevel(2, 108)];
const FUNNEL = { x: LEVELS[0].from.x, y: LEVELS[0].from.y - 84 };
const TAP = { x: LEVELS[2].to.x, y: LEVELS[2].to.y + 44 };
const LEVER = { pivot: { x: 384, y: 150 }, length: 104 };

/** The liquid's whole route as a polyline, from the funnel to the tap. */
const ROUTE: Point[] = [FUNNEL, ...LEVELS.flatMap((level) => [level.from, level.to]), TAP];

const segmentLength = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const ROUTE_LENGTH = ROUTE.slice(1).reduce((sum, p, i) => sum + segmentLength(ROUTE[i], p), 0);

/** How far along the route (0 at the funnel) a point that lies on it is. */
function distanceTo(target: Point): number {
  let walked = 0;
  for (let i = 1; i < ROUTE.length; i++) {
    const a = ROUTE[i - 1];
    const b = ROUTE[i];
    const length = segmentLength(a, b);
    const along = ((target.x - a.x) * (b.x - a.x) + (target.y - a.y) * (b.y - a.y)) / (length * length);
    const off = segmentLength({ x: a.x + (b.x - a.x) * along, y: a.y + (b.y - a.y) * along }, target);
    if (along >= -0.001 && along <= 1.001 && off < 2) return walked + along * length;
    walked += length;
  }
  return 0;
}

/** The stretch of route between two distances, as a polyline path. */
function routeBetween(from: number, to: number): string {
  const lo = Math.max(0, Math.min(from, to));
  const hi = Math.min(ROUTE_LENGTH, Math.max(from, to));
  const points: Point[] = [];
  let walked = 0;
  for (let i = 1; i < ROUTE.length; i++) {
    const a = ROUTE[i - 1];
    const b = ROUTE[i];
    const length = segmentLength(a, b);
    const start = walked;
    const end = walked + length;
    if (end >= lo && start <= hi) {
      const t0 = clamp01((lo - start) / length);
      const t1 = clamp01((hi - start) / length);
      if (!points.length) points.push({ x: lerp(a.x, b.x, t0), y: lerp(a.y, b.y, t0) });
      points.push({ x: lerp(a.x, b.x, t1), y: lerp(a.y, b.y, t1) });
    }
    walked = end;
  }
  return points.length > 1 ? `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}` : "";
}

const BULB_DISTANCE = BULBS.map(distanceTo);

/* ---------- The run ---------- */

/**
 * Where the liquid has got to. `at` counts bulbs reached, 0 to 6: going
 * forward, bulb 0 (the starting number) first; going backward, bulb 6 (the
 * result) first.
 */
export type Run = { direction: "forward" | "backward"; at: number };

/** How full bulb `k` is, 0 to 1, as the liquid arrives at it. */
function bulbFill(k: number, run: Run) {
  const order = run.direction === "forward" ? k : 6 - k;
  return clamp01(run.at - order + 1);
}

/** How far valve `i` (between bulbs i and i + 1) has turned its plate to the opposite sum. */
function plateTurn(i: number, run: Run) {
  if (run.direction === "forward") return 0;
  return clamp01((run.at - (5 - i)) / 0.35);
}

/** The liquid front, as a distance along the route. */
function frontDistance(run: Run) {
  const order = (k: number) => (run.direction === "forward" ? BULB_DISTANCE[k] : BULB_DISTANCE[6 - k]);
  const whole = Math.floor(run.at);
  if (whole >= 6) return order(6);
  return lerp(order(whole), order(whole + 1), run.at - whole);
}

type UndoMachineProps = {
  inks: Inks;
  x: number;
  y: number;
  scale: number;
  chain: readonly Step[];
  /** What each bulb shows once the liquid reaches it: the starting number, then the value after each sum. */
  values: readonly string[];
  run: Run;
  /** 0 the lever thrown forward, 1 thrown back. */
  lever: number;
  /** Seconds, for the bubbles and the creep of the flow arrows. */
  time: number;
  /** The starting number bobbing up out of the funnel at the end of a backward run, 0 to 1. */
  popped?: { text: string; amount: number };
};

export function UndoMachine({ inks, x, y, scale, chain, values, run, lever, time, popped }: UndoMachineProps) {
  const uid = uidOf(useId());
  const front = frontDistance(run);
  const wet = run.direction === "forward" ? routeBetween(0, front) : routeBetween(front, ROUTE_LENGTH);
  const backward = run.direction === "backward";
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={`${uid}brass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={inks.brass[0]} />
          <stop offset="0.5" stopColor={inks.brass[1]} />
          <stop offset="1" stopColor={inks.brass[2]} />
        </linearGradient>
        <linearGradient id={`${uid}brassSide`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={inks.brass[2]} />
          <stop offset="0.3" stopColor={inks.brass[0]} />
          <stop offset="0.65" stopColor={inks.brass[1]} />
          <stop offset="1" stopColor={inks.brass[2]} />
        </linearGradient>
        <radialGradient id={`${uid}glow`}>
          <stop offset="0" stopColor={inks.elixirLight} stopOpacity={0.8} />
          <stop offset="1" stopColor={inks.elixirLight} stopOpacity={0} />
        </radialGradient>
      </defs>
      <Board inks={inks} />
      <Pipes inks={inks} uid={uid} />
      {/* The sight channel along every pipe: dark where it is dry, lit where the liquid has been. */}
      <path d={routeBetween(0, ROUTE_LENGTH)} stroke={inks.lockWell} strokeWidth={8} fill="none" strokeLinejoin="round" />
      {wet && <path d={wet} stroke={inks.elixir} strokeWidth={8} fill="none" strokeLinejoin="round" />}
      {wet && <FlowArrows inks={inks} path={wet} backward={backward} time={time} />}
      <Funnel inks={inks} uid={uid} full={bulbFill(0, run) >= 1 && backward} />
      <Tap inks={inks} uid={uid} />
      {RISERS.map((riser, r) => {
        const k = r === 0 ? 2 : 4;
        return <Riser key={r} inks={inks} uid={`${uid}r${r}`} riser={riser} fill={bulbFill(k, run)} rising={backward} value={values[k]} time={time} />;
      })}
      {BULBS.map((p, k) => (k in RISER_BULBS ? null : <Bulb key={k} inks={inks} uid={`${uid}b${k}`} at={p} fill={bulbFill(k, run)} value={values[k]} time={time} glow={`url(#${uid}glow)`} />))}
      {VALVES.map((p, i) => (
        <Valve key={i} inks={inks} uid={uid} at={p} step={chain[i]} turn={plateTurn(i, run)} spin={backward ? -time * 0.6 : time * 0.6} gauge={i === 1 || i === 4} />
      ))}
      <Lever inks={inks} uid={uid} thrown={lever} />
      <Recipe inks={inks} chain={chain} backward={backward} />
      <Nameplate inks={inks} />
      {popped && popped.amount > 0 && <Popped inks={inks} text={popped.text} amount={popped.amount} />}
    </g>
  );
}

/* ---------- The board ---------- */

function boardPath() {
  const { left, right, top, bottom } = BOARD;
  return `M${left} ${bottom}V${top + 70}Q${left} ${top + 10} ${left + 70} ${top + 10}H${-130}Q${-90} ${top - 44} 0 ${top - 44}Q${90} ${top - 44} ${130} ${top + 10}H${right - 70}Q${right} ${top + 10} ${right} ${top + 70}V${bottom}Z`;
}

// The board, its pipes and its plates never move; memoised so a frame redraws only the liquid and the valves.
const Board = memo(function Board({ inks }: { inks: Inks }) {
  const { left, right, bottom } = BOARD;
  return (
    <g>
      <path d={boardPath()} transform="translate(14 16)" fill="#000000" opacity={0.3} />
      <path d={boardPath()} fill={inks.walnut} stroke={inks.ink} strokeWidth={6} />
      <path d={boardPath()} fill="none" stroke={inks.gold} strokeWidth={4} transform="scale(0.95) translate(0 4)" />
      {/* Grain, as an engraver would cut it: long faint lines. */}
      {Array.from({ length: 9 }, (_, i) => (
        <path key={i} d={`M${left + 30} ${-200 + i * 50}C${left + 260} ${-214 + i * 50} ${right - 300} ${-186 + i * 50} ${right - 30} ${-200 + i * 50}`} stroke={inks.walnutGrain} strokeWidth={2} fill="none" opacity={0.6} />
      ))}
      <rect x={left - 24} y={bottom - 6} width={right - left + 48} height={46} rx={6} fill={inks.walnut} stroke={inks.ink} strokeWidth={6} />
      <path d={`M${left - 16} ${bottom + 8}H${right + 16}`} stroke={inks.gold} strokeWidth={4} />
      {[left + 14, right - 14].map((fx) => (
        <path key={fx} d={`M${fx - 30} ${bottom + 40}h60l-9 22h-42Z`} fill={inks.gold} stroke={inks.ink} strokeWidth={5} />
      ))}
    </g>
  );
});

function Nameplate({ inks }: { inks: Inks }) {
  const y = BOARD.top - 22;
  return (
    <g>
      <rect x={-176} y={y - 26} width={352} height={52} rx={10} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={4} />
      <rect x={-168} y={y - 18} width={336} height={36} rx={6} fill="none" stroke={inks.brass[0]} strokeWidth={2} />
      <text x={0} y={y + 2} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={24} letterSpacing={2} fill={inks.ink}>
        THE UNDO MACHINE
      </text>
    </g>
  );
}

/** A brass plate with the machine's sums written out both ways, the way being run lit up. */
function Recipe({ inks, chain, backward }: { inks: Inks; chain: readonly Step[]; backward: boolean }) {
  const at = { x: -246, y: -74 };
  const rows = [
    { name: "forward", text: chain.map(label).join("  "), lit: !backward },
    { name: "back", text: undoChain(chain).map(label).join("  "), lit: backward },
  ];
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <rect x={-134} y={-48} width={268} height={96} rx={10} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3.4} />
      <rect x={-127} y={-41} width={254} height={82} rx={6} fill="none" stroke={inks.brass[0]} strokeWidth={1.6} />
      {rows.map((row, i) => (
        <g key={row.name} transform={`translate(0 ${i === 0 ? -17 : 19})`} opacity={row.lit ? 1 : 0.6}>
          {row.lit && <rect x={-120} y={-16} width={240} height={31} rx={5} fill={i === 1 ? inks.red : inks.cardFace} />}
          <text x={-112} y={0} dominantBaseline="central" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={17} fill={row.lit && i === 1 ? inks.cardFace : inks.ink}>
            {row.name}
          </text>
          <text x={114} y={1} textAnchor="end" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={19} fill={row.lit && i === 1 ? inks.cardFace : inks.ink}>
            {row.text}
          </text>
        </g>
      ))}
    </g>
  );
}

/* ---------- Pipes ---------- */

const Pipes = memo(function Pipes({ inks, uid }: { inks: Inks; uid: string }) {
  const rows = [
    `M${FUNNEL.x} ${FUNNEL.y + 40}V${LEVELS[0].from.y}L${LEVELS[0].to.x} ${LEVELS[0].to.y}`,
    `M${LEVELS[1].from.x} ${LEVELS[1].from.y}L${LEVELS[1].to.x} ${LEVELS[1].to.y}`,
    `M${LEVELS[2].from.x} ${LEVELS[2].from.y}L${LEVELS[2].to.x} ${LEVELS[2].to.y}V${TAP.y}`,
  ];
  // A flange between every bulb and valve, where an engineer would bolt the lengths together.
  const stations = [...BULBS.filter((_, k) => !(k in RISER_BULBS)), ...VALVES].sort((a, b) => a.y - b.y || a.x - b.x);
  const flanges = LEVELS.flatMap((_, level) => {
    const xs = stations.filter((p) => Math.abs(p.y - onLevel(level, p.x).y) < 1).map((p) => p.x).sort((a, b) => a - b);
    return xs.slice(1).map((x, i) => onLevel(level, (x + xs[i]) / 2));
  });
  return (
    <g>
      {rows.map((d, i) => (
        <g key={i}>
          <path d={d} stroke={inks.ink} strokeWidth={34} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path d={d} stroke={`url(#${uid}brass)`} strokeWidth={26} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <path d={d} stroke={inks.brass[0]} strokeWidth={4} fill="none" strokeLinejoin="round" transform="translate(0 -7)" opacity={0.8} />
        </g>
      ))}
      {/* The elbows where the levels meet the risers. */}
      {LEVELS.flatMap((level, i) => (i === 0 ? [level.to] : i === 2 ? [level.from] : [level.from, level.to])).map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={24} fill={`url(#${uid}brassSide)`} stroke={inks.ink} strokeWidth={4} />
          <circle cx={p.x} cy={p.y} r={8} fill={inks.brass[2]} stroke={inks.ink} strokeWidth={2} />
        </g>
      ))}
      {flanges.map((p) => (
        <g key={`${p.x}${p.y}`}>
          <rect x={p.x - 6} y={p.y - 22} width={12} height={44} rx={3} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3} />
          <circle cx={p.x} cy={p.y - 15} r={2.4} fill={inks.ink} />
          <circle cx={p.x} cy={p.y + 15} r={2.4} fill={inks.ink} />
        </g>
      ))}
    </g>
  );
});

/** Little arrows creeping along the wet channel, pointing the way the liquid runs. */
function FlowArrows({ inks, path, backward, time }: { inks: Inks; path: string; backward: boolean; time: number }) {
  const offset = (time * 40) % 40;
  return <path d={path} stroke={inks.elixirLight} strokeWidth={4} fill="none" strokeDasharray="6 34" strokeDashoffset={backward ? offset : -offset} strokeLinecap="round" strokeLinejoin="round" />;
}

/* ---------- The funnel and the tap ---------- */

function Funnel({ inks, uid, full }: { inks: Inks; uid: string; full: boolean }) {
  const { x, y } = FUNNEL;
  const mouth = `M${x - 62} ${y - 30}H${x + 62}L${x + 16} ${y + 34}V${y + 50}H${x - 16}V${y + 34}Z`;
  return (
    <g>
      <path d={mouth} fill={`url(#${uid}brassSide)`} stroke={inks.ink} strokeWidth={5} strokeLinejoin="round" />
      <ellipse cx={x} cy={y - 30} rx={62} ry={13} fill={full ? inks.elixir : inks.lockWell} stroke={inks.ink} strokeWidth={4} />
      <path d={`M${x - 44} ${y - 18}L${x - 10} ${y + 28}`} stroke={inks.brass[0]} strokeWidth={5} opacity={0.8} strokeLinecap="round" />
      <text x={x + 76} y={y - 22} fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={24} fill={inks.boardText}>
        in
      </text>
    </g>
  );
}

/** The starting number, home at last: a cork bobbing up out of the funnel with a splash. */
function Popped({ inks, text, amount }: { inks: Inks; text: string; amount: number }) {
  const lift = Math.sin(Math.min(1, amount) * Math.PI * 0.5) * 36;
  const splash = Math.max(0, 1 - amount * 1.6);
  return (
    <g>
      {splash > 0 &&
        [-1, 1].map((s) => (
          <path key={s} d={`M${FUNNEL.x + s * 20} ${FUNNEL.y - 34}q${s * 26} -40 ${s * 50} -10`} stroke={inks.elixirLight} strokeWidth={8} fill="none" strokeLinecap="round" opacity={splash} />
        ))}
      <g transform={`translate(0 ${(-lift).toFixed(1)}) scale(1)`}>
        <Cork inks={inks} x={FUNNEL.x} y={FUNNEL.y - 40} text={text} />
        <path d={glint(FUNNEL.x + 48, FUNNEL.y - 66, 14 * amount)} fill="#fffbe8" stroke={inks.gold} strokeWidth={1.2} />
      </g>
    </g>
  );
}

function Tap({ inks, uid }: { inks: Inks; uid: string }) {
  const { x, y } = TAP;
  return (
    <g>
      <path d={`M${x - 20} ${y - 12}H${x + 20}V${y + 8}Q${x + 20} ${y + 26} ${x + 4} ${y + 30}H${x - 4}Q${x - 20} ${y + 26} ${x - 20} ${y + 8}Z`} fill={`url(#${uid}brassSide)`} stroke={inks.ink} strokeWidth={4.5} />
      <path d={`M${x - 30} ${y - 24}h60`} stroke={inks.ink} strokeWidth={10} strokeLinecap="round" />
      <path d={`M${x - 30} ${y - 24}h60`} stroke={inks.red} strokeWidth={5} strokeLinecap="round" />
      <text x={x + 34} y={y + 26} fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={24} fill={inks.boardText}>
        out
      </text>
    </g>
  );
}

/* ---------- The bulbs ---------- */

const BULB_R = 38;

function Bulb({ inks, uid, at, fill, value, time, glow }: { inks: Inks; uid: string; at: Point; fill: number; value: string; time: number; glow: string }) {
  const level = BULB_R - fill * BULB_R * 2;
  const wobble = Math.sin(time * 3 + at.x) * 2.5 * (fill > 0 && fill < 1 ? 1 : 0.4);
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <clipPath id={uid}>
        <circle r={BULB_R - 2} />
      </clipPath>
      {fill >= 1 && <circle r={BULB_R + 26} fill={glow} />}
      <circle r={BULB_R + 7} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={4} />
      <circle r={BULB_R} fill={inks.bulbGlass} />
      <g clipPath={`url(#${uid})`}>
        {fill > 0 && (
          <g>
            <path d={`M${-BULB_R} ${level + wobble}Q0 ${level - wobble} ${BULB_R} ${level + wobble}V${BULB_R}H${-BULB_R}Z`} fill={inks.elixir} />
            <path d={`M${-BULB_R} ${level + wobble}Q0 ${level - wobble} ${BULB_R} ${level + wobble}`} stroke={inks.elixirLight} strokeWidth={3} fill="none" />
            <Bubbles inks={inks} time={time} seed={at.x} spread={BULB_R * 0.7} from={BULB_R - 6} to={level + 8} />
          </g>
        )}
      </g>
      <circle r={BULB_R} fill="none" stroke={inks.ink} strokeWidth={3} />
      <path d={`M${-BULB_R * 0.62} ${-BULB_R * 0.2}A${BULB_R * 0.66} ${BULB_R * 0.66} 0 0 1 ${-BULB_R * 0.1} ${-BULB_R * 0.66}`} stroke="#ffffff" strokeWidth={4.5} strokeLinecap="round" fill="none" opacity={0.75} />
      {fill > 0.55 ? (
        <NumberInLiquid inks={inks} text={value} appear={clamp01((fill - 0.55) / 0.45)} />
      ) : (
        <text y={2} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={28} fill={inks.bulbEmptyText}>
          ?
        </text>
      )}
    </g>
  );
}

function NumberInLiquid({ inks, text, appear }: { inks: Inks; text: string; appear: number }) {
  const size = text.length > 3 ? 20 : text.length > 2 ? 25 : 32;
  return (
    <text y={2} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={size} fill={inks.cardFace} stroke={inks.ink} strokeWidth={4} paintOrder="stroke" opacity={appear}>
      {text}
    </text>
  );
}

function Bubbles({ inks, time, seed, spread, from, to }: { inks: Inks; time: number; seed: number; spread: number; from: number; to: number }) {
  if (to >= from) return null;
  return (
    <g>
      {Array.from({ length: 6 }, (_, i) => {
        const cycle = (time * (0.5 + (i % 3) * 0.18) + i * 0.37 + seed * 0.01) % 1;
        const by = from + (to - from) * cycle;
        const bx = Math.sin(i * 2.1 + seed) * spread + Math.sin(time * 4 + i) * 3;
        return <circle key={i} cx={bx} cy={by} r={2 + (i % 3)} fill="none" stroke={inks.elixirLight} strokeWidth={1.8} opacity={0.9 - cycle * 0.5} />;
      })}
    </g>
  );
}

/* ---------- The riser ---------- */

function Riser({ inks, uid, riser, fill, rising, value, time }: { inks: Inks; uid: string; riser: RiserSpec; fill: number; rising: boolean; value: string; time: number }) {
  const { x, top, bottom } = riser;
  const width = 66;
  const span = bottom - top;
  // Going backward the liquid climbs from the bottom; going forward it falls from the top.
  const surface = rising ? bottom - span * fill : top + span * fill;
  const liquid = rising ? { y: surface, h: bottom - surface } : { y: top, h: surface - top };
  const bob = Math.sin(time * 2.6) * 3;
  return (
    <g>
      <clipPath id={uid}>
        <rect x={x - width / 2 + 3} y={top} width={width - 6} height={span} rx={6} />
      </clipPath>
      <rect x={x - width / 2} y={top - 4} width={width} height={span + 8} rx={10} fill={inks.bulbGlass} stroke={inks.ink} strokeWidth={4} />
      {fill > 0 && (
        <g clipPath={`url(#${uid})`}>
          <rect x={x - width / 2} y={liquid.y} width={width} height={liquid.h} fill={inks.elixir} />
          <path d={`M${x - width / 2} ${surface}Q${x} ${surface + (rising ? -6 : 6)} ${x + width / 2} ${surface}`} stroke={inks.elixirLight} strokeWidth={3} fill="none" />
          {rising && <Bubbles inks={inks} time={time} seed={x} spread={12} from={bottom} to={surface + 10} />}
        </g>
      )}
      {/* Graduations up the glass. */}
      {Array.from({ length: 5 }, (_, i) => (
        <path key={i} d={`M${x - width / 2 + 4} ${top + (span * (i + 1)) / 6}h${i % 2 ? 8 : 14}`} stroke={inks.ink} strokeWidth={2} opacity={0.5} />
      ))}
      <path d={`M${x + 10} ${top + 14}V${bottom - 14}`} stroke="#ffffff" strokeWidth={5} strokeLinecap="round" opacity={0.45} />
      {[top - 6, bottom + 6].map((cy) => (
        <rect key={cy} x={x - width / 2 - 8} y={cy - 9} width={width + 16} height={18} rx={4} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3.4} />
      ))}
      {fill > 0 && fill < 1 && <RiserArrows inks={inks} x={x} from={rising ? bottom : top} to={surface} time={time} />}
      {/* The number rides the liquid's surface like a cork. */}
      {fill > 0.08 && fill < 1 && <Cork inks={inks} x={x} y={surface + (rising ? -2 : 2) + bob} text={value} />}
      {fill >= 1 && <Cork inks={inks} x={x} y={(top + bottom) / 2} text={value} />}
    </g>
  );
}

/** Chevrons in the glass between the liquid's start and its surface, pointing the way it runs. */
function RiserArrows({ inks, x, from, to, time }: { inks: Inks; x: number; from: number; to: number; time: number }) {
  const up = to < from;
  const span = Math.abs(from - to);
  const gap = 30;
  const drift = (time * 46) % gap;
  const count = Math.floor(span / gap);
  return (
    <g stroke={inks.elixirLight} strokeWidth={4.5} fill="none" strokeLinecap="round" strokeLinejoin="round">
      {Array.from({ length: count }, (_, i) => {
        const y = up ? from - 10 - i * gap - drift : from + 10 + i * gap + drift;
        if (up ? y < to + 30 : y > to - 30) return null;
        return <path key={i} d={up ? `M${x - 12} ${y + 7}L${x} ${y - 5}L${x + 12} ${y + 7}` : `M${x - 12} ${y - 7}L${x} ${y + 5}L${x + 12} ${y - 7}`} />;
      })}
    </g>
  );
}

function Cork({ inks, x, y, text }: { inks: Inks; x: number; y: number; text: string }) {
  return (
    <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
      <ellipse rx={42} ry={25} fill={inks.cardFace} stroke={inks.ink} strokeWidth={4} />
      <ellipse rx={34} ry={18} fill="none" stroke={inks.elixir} strokeWidth={2} />
      <text y={2} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={text.length > 3 ? 18 : 26} fill={inks.ink}>
        {text}
      </text>
    </g>
  );
}

/* ---------- The valves ---------- */

function Valve({ inks, uid, at, step, turn, spin, gauge }: { inks: Inks; uid: string; at: Point; step: Step; turn: number; spin: number; gauge: boolean }) {
  // The plate turns on its vertical axis: squash to nothing, swap faces, open again.
  const showingOpposite = turn >= 0.5;
  const squash = Math.abs(Math.cos(turn * Math.PI));
  const text = label(showingOpposite ? opposite(step) : step);
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      {/* Stem and hand-wheel. */}
      <rect x={-7} y={-74} width={14} height={34} fill={inks.brass[2]} stroke={inks.ink} strokeWidth={3} />
      <HandWheel inks={inks} y={-76} spin={spin} />
      {/* The body. */}
      <rect x={-42} y={-46} width={84} height={92} rx={18} fill={`url(#${uid}brassSide)`} stroke={inks.ink} strokeWidth={4.5} />
      <path d="M-42 -26H42M-42 26H42" stroke={inks.ink} strokeWidth={2.4} opacity={0.6} />
      <circle cx={-32} cy={-36} r={3} fill={inks.ink} />
      <circle cx={32} cy={-36} r={3} fill={inks.ink} />
      <circle cx={-32} cy={36} r={3} fill={inks.ink} />
      <circle cx={32} cy={36} r={3} fill={inks.ink} />
      {gauge && <Gauge inks={inks} x={48} y={-30} turn={spin} />}
      {/* The plate with the sum this valve does. */}
      <g transform={`scale(${Math.max(0.04, squash).toFixed(3)} 1)`}>
        <rect x={-36} y={-23} width={72} height={46} rx={8} fill={showingOpposite ? inks.red : inks.cardFace} stroke={inks.ink} strokeWidth={3.4} />
        <text y={1} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={30} fill={showingOpposite ? inks.cardFace : inks.ink}>
          {text}
        </text>
      </g>
    </g>
  );
}

function HandWheel({ inks, y, spin }: { inks: Inks; y: number; spin: number }) {
  const spokes = Array.from({ length: 5 }, (_, i) => (i / 5) * Math.PI * 2 + spin);
  return (
    <g transform={`translate(0 ${y})`}>
      <ellipse rx={30} ry={11} fill="none" stroke={inks.ink} strokeWidth={10} />
      <ellipse rx={30} ry={11} fill="none" stroke={inks.red} strokeWidth={5} />
      {spokes.map((a, i) => (
        <path key={i} d={`M0 0L${(Math.cos(a) * 28).toFixed(1)} ${(Math.sin(a) * 10).toFixed(1)}`} stroke={inks.ink} strokeWidth={3} />
      ))}
      <ellipse rx={7} ry={4} fill={inks.red} stroke={inks.ink} strokeWidth={2.4} />
    </g>
  );
}

function Gauge({ inks, x, y, turn }: { inks: Inks; x: number; y: number; turn: number }) {
  const needle = -0.6 + Math.sin(turn * 2) * 0.5;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M-14 6H-4" stroke={inks.ink} strokeWidth={8} />
      <path d="M-14 6H-4" stroke={inks.brass[1]} strokeWidth={4} />
      <circle r={20} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3.4} />
      <circle r={15} fill={inks.cardFace} stroke={inks.ink} strokeWidth={1.6} />
      <path d="M-11 4A12 12 0 0 1 11 4" stroke={inks.red} strokeWidth={2} fill="none" strokeDasharray="2 3" />
      <path d={`M0 0L${(Math.sin(needle) * 12).toFixed(1)} ${(-Math.cos(needle) * 12).toFixed(1)}`} stroke={inks.ink} strokeWidth={2.4} strokeLinecap="round" />
      <circle r={2.6} fill={inks.ink} />
    </g>
  );
}

/* ---------- The reversing lever ---------- */

function Lever({ inks, uid, thrown }: { inks: Inks; uid: string; thrown: number }) {
  const { pivot, length } = LEVER;
  const angle = lerp(28, -24, thrown) * (Math.PI / 180);
  const knob = { x: pivot.x + Math.sin(angle) * length, y: pivot.y - Math.cos(angle) * length };
  return (
    <g>
      {/* The quadrant plate, marked with which way the liquid runs. */}
      <path d={`M${pivot.x - 70} ${pivot.y - 92}A112 112 0 0 1 ${pivot.x + 70} ${pivot.y - 92}L${pivot.x + 16} ${pivot.y}H${pivot.x - 16}Z`} fill={inks.walnut} stroke={inks.ink} strokeWidth={4} />
      <path d={`M${pivot.x - 60} ${pivot.y - 82}A100 100 0 0 1 ${pivot.x + 60} ${pivot.y - 82}`} stroke={inks.gold} strokeWidth={3} fill="none" />
      <path d={`M${pivot.x - 50} ${pivot.y - 104}l-14 -4l10 -10`} stroke={thrown > 0.5 ? inks.elixirLight : inks.boardText} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${pivot.x + 50} ${pivot.y - 104}l14 -4l-10 -10`} stroke={thrown > 0.5 ? inks.boardText : inks.elixirLight} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d={`M${pivot.x} ${pivot.y}L${knob.x.toFixed(1)} ${knob.y.toFixed(1)}`} stroke={inks.ink} strokeWidth={20} strokeLinecap="round" />
      <path d={`M${pivot.x} ${pivot.y}L${knob.x.toFixed(1)} ${knob.y.toFixed(1)}`} stroke={`url(#${uid}brassSide)`} strokeWidth={12} strokeLinecap="round" />
      <circle cx={knob.x} cy={knob.y} r={20} fill={inks.red} stroke={inks.ink} strokeWidth={4} />
      <circle cx={knob.x - 6} cy={knob.y - 6} r={5} fill="#ffffff" opacity={0.5} />
      <circle cx={pivot.x} cy={pivot.y} r={14} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={4} />
      <path d={glint(knob.x + 14, knob.y - 18, 9)} fill="#fffbe8" opacity={thrown > 0.9 ? 0.9 : 0} />
    </g>
  );
}

/** Where the lever's knob is in the machine's units, for a hand to hold it. */
export function leverKnob(thrown: number): Point {
  const { pivot, length } = LEVER;
  const angle = lerp(28, -24, thrown) * (Math.PI / 180);
  return { x: pivot.x + Math.sin(angle) * length, y: pivot.y - Math.cos(angle) * length };
}

/* ---------- A short run of valves, for chains other than the 1978 one ---------- */

type ValveRowProps = {
  inks: Inks;
  x: number;
  y: number;
  scale: number;
  chain: readonly Step[];
  /** The bulb at the start, and the one at the end. */
  start: string;
  end: string;
  /** 0 the plates show the sums, 1 turned over to their opposites. */
  turned: number;
  /** How full the start bulb is: 0 empty, 1 the number home. */
  home: number;
  time: number;
};

/**
 * The apprentice's machine: a straight brass pipe with the end bulb on the
 * right, the start bulb on the left, and one valve per sum between them.
 */
export function ValveRow({ inks, x, y, scale, chain, start, end, turned, home, time }: ValveRowProps) {
  const uid = uidOf(useId());
  const gap = 150;
  const width = (chain.length + 1) * gap;
  const left = -width / 2;
  const glow = `url(#${uid}glow)`;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={`${uid}brass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={inks.brass[0]} />
          <stop offset="0.5" stopColor={inks.brass[1]} />
          <stop offset="1" stopColor={inks.brass[2]} />
        </linearGradient>
        <linearGradient id={`${uid}brassSide`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={inks.brass[2]} />
          <stop offset="0.3" stopColor={inks.brass[0]} />
          <stop offset="0.65" stopColor={inks.brass[1]} />
          <stop offset="1" stopColor={inks.brass[2]} />
        </linearGradient>
        <radialGradient id={`${uid}glow`}>
          <stop offset="0" stopColor={inks.elixirLight} stopOpacity={0.8} />
          <stop offset="1" stopColor={inks.elixirLight} stopOpacity={0} />
        </radialGradient>
      </defs>
      <rect x={left - 70} y={-150} width={width + 140} height={260} rx={30} fill={inks.walnut} stroke={inks.ink} strokeWidth={6} />
      <rect x={left - 60} y={-140} width={width + 120} height={240} rx={22} fill="none" stroke={inks.gold} strokeWidth={3} />
      <path d={`M${left} 20H${left + width}`} stroke={inks.ink} strokeWidth={34} strokeLinecap="round" />
      <path d={`M${left} 20H${left + width}`} stroke={`url(#${uid}brass)`} strokeWidth={26} strokeLinecap="round" />
      <path d={`M${left} 20H${left + width}`} stroke={turned > 0.5 ? inks.elixir : inks.lockWell} strokeWidth={8} />
      <Bulb inks={inks} uid={`${uid}s`} at={{ x: left, y: 20 }} fill={home} value={start} time={time} glow={glow} />
      <Bulb inks={inks} uid={`${uid}e`} at={{ x: left + width, y: 20 }} fill={1} value={end} time={time} glow={glow} />
      {chain.map((step, i) => (
        <Valve key={i} inks={inks} uid={uid} at={{ x: left + (i + 1) * gap, y: 20 }} step={step} turn={turned} spin={time * 0.6} gauge={false} />
      ))}
      <text x={left} y={-92} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={26} fill={inks.boardText}>
        start
      </text>
      <text x={left + width} y={-92} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={26} fill={inks.boardText}>
        end
      </text>
    </g>
  );
}
