import { useMemo, type ReactNode } from "react";
import { createRng } from "@/lib/kit/rng";
import { FONT_STACKS } from "../fonts";
import { glint, polygon, smoothOpen, star, sunburst, type Point } from "./geometry";
import type { Inks } from "./inks";

/*
 * The poster and its theatre, on a 1920 × 1080 sheet. Layers from the back:
 * the sunburst backdrop, whatever stands upstage (the gear machine), the
 * boards, the main curtain, the performer, the side drapes and valance, the
 * gilded proscenium, the footlights and the front row, then the light, and
 * last the poster's own lettering and border, which no stage light touches.
 */

export const SHEET = { width: 1920, height: 1080 };

/** The proscenium's opening: where the stage can be seen. */
export const OPENING = { left: 330, right: 1590, top: 262, shoulder: 336, floorBack: 780, floorFront: 922 };

const openingPath = () =>
  `M${OPENING.left} ${OPENING.floorFront}V${OPENING.shoulder}` +
  `Q${OPENING.left} ${OPENING.top - 6} 960 ${OPENING.top - 6}Q${OPENING.right} ${OPENING.top - 6} ${OPENING.right} ${OPENING.shoulder}` +
  `V${OPENING.floorFront}Z`;

export type Lighting =
  /**
   * The matinee: a shaft of daylight from a high window, on the left unless a
   * scene needs that side in shade; "shut" closes the shutters for scenes
   * where a blackboard must stay easy to read.
   */
  | { kind: "daylight"; window?: "left" | "right" | "shut" }
  /** The evening show: one spotlight on the point given, the rest in shadow. */
  | { kind: "spot"; at: Point; radius: number };

export type StageProps = {
  inks: Inks;
  dark: boolean;
  /** Where the sunburst radiates from. */
  burst: Point;
  /** How far the main curtain has opened: 0 shut, 1 gone into the wings. */
  curtain: number;
  lighting: Lighting;
  /** The ribbon across the bottom of the arch. */
  ribbon: string;
  /** Small print under the title. */
  billing: string;
  upstage?: ReactNode;
  performer?: ReactNode;
  /** In front of everything on stage but under the lettering: flights, dust, sparkle. */
  air?: ReactNode;
  /** Turns the sunburst slowly, in degrees. */
  burstTurn?: number;
  /** The title, if it should read something other than the show's name. */
  title?: ReactNode;
  /** What the picture shows, for screen readers. */
  label?: string;
  className?: string;
  /** A window onto part of the sheet, for small frames such as the Hall's card. */
  viewBox?: string;
};

export function Stage(props: StageProps) {
  const { inks, dark, burst, curtain, lighting, upstage, performer, air } = props;
  // The theatre itself never moves; reusing its elements lets React skip them on every animation frame.
  const paper = useMemo(() => <Paper inks={inks} />, [inks]);
  const floor = useMemo(() => <Floor inks={inks} />, [inks]);
  const drapes = useMemo(() => <SideDrapes inks={inks} />, [inks]);
  const frame = useMemo(
    () => (
      <>
        <Valance inks={inks} />
        <Proscenium inks={inks} />
        <Footlights inks={inks} dark={dark} />
        <FrontRow inks={inks} />
      </>
    ),
    [inks, dark],
  );
  const lettering = useMemo(() => <Lettering inks={inks} ribbon={props.ribbon} billing={props.billing} title={props.title} />, [inks, props.ribbon, props.billing, props.title]);
  return (
    <svg
      viewBox={props.viewBox ?? `0 0 ${SHEET.width} ${SHEET.height}`}
      preserveAspectRatio="xMidYMid slice"
      width="100%"
      height="100%"
      role="img"
      aria-label={props.label}
      className={props.className}
    >
      <defs>
        <clipPath id="gr-opening">
          <path d={openingPath()} />
        </clipPath>
        <radialGradient id="gr-footglow" cx="0.5" cy="1" r="0.9">
          <stop offset="0" stopColor={inks.lamp} stopOpacity={props.dark ? 0.85 : 0.6} />
          <stop offset="1" stopColor={inks.lamp} stopOpacity={0} />
        </radialGradient>
        <linearGradient id="gr-velvet" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor={inks.velvetShade} />
          <stop offset="0.45" stopColor={inks.velvet} />
          <stop offset="0.6" stopColor={inks.velvetLight} />
          <stop offset="1" stopColor={inks.velvetShade} />
        </linearGradient>
      </defs>
      {paper}
      <g clipPath="url(#gr-opening)">
        <Backdrop inks={inks} burst={burst} turn={props.burstTurn ?? 0} />
        {floor}
        {upstage}
        <MainCurtain inks={inks} open={curtain} />
        {performer}
        {drapes}
        <Light inks={inks} lighting={lighting} />
      </g>
      {frame}
      {air}
      {lettering}
    </svg>
  );
}

/* ---------- Paper and backdrop ---------- */

function Paper({ inks }: { inks: Inks }) {
  const rng = createRng("paper-flecks");
  const flecks = Array.from({ length: 140 }, () => ({ x: rng.float() * 1920, y: rng.float() * 1080, r: 0.6 + rng.float() * 1.6 }));
  return (
    <g>
      <rect width={1920} height={1080} fill={inks.paper} />
      <path d={`M0 0H1920V1080H0Z M40 40V1040H1880V40Z`} fill={inks.paperShade} fillRule="evenodd" opacity={0.6} />
      {flecks.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={inks.goldShade} opacity={0.18} />
      ))}
    </g>
  );
}

function Backdrop({ inks, burst, turn }: { inks: Inks; burst: Point; turn: number }) {
  const rng = createRng("backdrop-stars");
  const stars = Array.from({ length: 26 }, () => ({
    x: OPENING.left + 60 + rng.float() * (OPENING.right - OPENING.left - 120),
    y: OPENING.top + 40 + rng.float() * 440,
    r: 5 + rng.float() * 9,
  }));
  return (
    <g>
      <rect x={0} y={0} width={1920} height={1080} fill={inks.rayB} />
      <path d={sunburst(burst.x, burst.y, 1600, 48, (turn * Math.PI) / 180)} fill={inks.rayA} />
      {/* A ring of numerals painted on the backdrop, like a clock face behind the act. */}
      <circle cx={burst.x} cy={burst.y} r={250} fill="none" stroke={inks.goldShade} strokeWidth={3} opacity={0.55} />
      <circle cx={burst.x} cy={burst.y} r={236} fill="none" stroke={inks.goldShade} strokeWidth={1.5} opacity={0.55} strokeDasharray="2 10" />
      {stars.map((s, i) => (
        <path key={i} d={i % 3 === 0 ? glint(s.x, s.y, s.r * 1.4) : star(s.x, s.y, s.r, s.r * 0.42)} fill={inks.goldLight} opacity={0.75} />
      ))}
    </g>
  );
}

function Floor({ inks }: { inks: Inks }) {
  const { floorBack: back, floorFront: front, left, right } = OPENING;
  const vanish = { x: 960, y: 300 };
  const boards: string[] = [];
  for (let x = left - 400; x <= right + 400; x += 64) {
    const t = (front - back) / (front - vanish.y);
    const bx = x + (vanish.x - x) * t;
    boards.push(`M${x} ${front}L${bx.toFixed(1)} ${back}`);
  }
  const seams = [0.3, 0.62].map((k) => back + (front - back) * k * k + 6);
  return (
    <g>
      <rect x={0} y={back} width={1920} height={front - back + 20} fill={inks.floor} />
      <rect x={0} y={back} width={1920} height={16} fill={inks.floorShade} />
      <path d={boards.join("")} stroke={inks.floorShade} strokeWidth={2.4} />
      {seams.map((y) => (
        <path key={y} d={`M0 ${y}H1920`} stroke={inks.floorShade} strokeWidth={1.6} opacity={0.7} />
      ))}
      <path d={`M0 ${front - 30}H1920`} stroke={inks.floorLight} strokeWidth={4} opacity={0.6} />
    </g>
  );
}

/* ---------- Curtains ---------- */

/** One half of the main curtain, gathered toward its wing as it opens. */
function CurtainHalf({ inks, side, open }: { inks: Inks; side: 1 | -1; open: number }) {
  const outer = side === -1 ? OPENING.left - 20 : OPENING.right + 20;
  const shut = 960 + side * 2;
  const inner = shut + side * open * 600;
  const top = OPENING.top - 20;
  const bottom = OPENING.floorFront + 4;
  const width = Math.abs(inner - outer);
  const folds = Math.max(4, Math.round(width / 62));
  const sway = open * side * -26;
  const edge = smoothOpen([
    { x: inner, y: top },
    { x: inner + sway * 0.4, y: top + 260 },
    { x: inner + sway, y: top + 470 },
    { x: inner + sway * 0.4 - side * open * 10, y: bottom },
  ]);
  const body = `${edge}L${outer} ${bottom}L${outer} ${top}Z`;
  const shades: string[] = [];
  for (let i = 0; i < folds; i++) {
    const k = (i + 0.5) / folds;
    const x0 = outer + (inner - outer) * k;
    const w = (width / folds) * 0.34;
    const bend = sway * k;
    shades.push(
      `M${x0 - w} ${top}C${x0 - w * 0.6 + bend * 0.2} ${top + 200} ${x0 - w * 0.5 + bend} ${top + 420} ${x0 - w * 0.8 + bend * 0.5} ${bottom}` +
        `L${x0 + w * 0.3 + bend * 0.5} ${bottom}C${x0 + w * 0.2 + bend} ${top + 420} ${x0 + bend * 0.2} ${top + 200} ${x0} ${top}Z`,
    );
  }
  const fringe: string[] = [];
  for (let x = Math.min(inner, outer); x < Math.max(inner, outer); x += 9) fringe.push(`M${x} ${bottom - 18}v16`);
  return (
    <g>
      <path d={body} fill={inks.velvet} stroke={inks.ink} strokeWidth={4} />
      <path d={shades.join("")} fill={inks.velvetShade} opacity={0.85} />
      <path d={shades.join("")} fill={inks.velvetLight} opacity={0.45} transform={`translate(${(width / folds) * 0.42} 0)`} />
      <path d={fringe.join("")} stroke={inks.gold} strokeWidth={3.4} />
      <path d={`M${Math.min(inner, outer)} ${bottom - 20}H${Math.max(inner, outer)}`} stroke={inks.goldShade} strokeWidth={5} />
      <path d={edge} stroke={inks.ink} strokeWidth={4} fill="none" />
    </g>
  );
}

function MainCurtain({ inks, open }: { inks: Inks; open: number }) {
  if (open >= 1) return null;
  return (
    <g>
      <CurtainHalf inks={inks} side={-1} open={open} />
      <CurtainHalf inks={inks} side={1} open={open} />
    </g>
  );
}

function SideDrapes({ inks }: { inks: Inks }) {
  const drape = (s: 1 | -1) => {
    const x = (dx: number) => (s === -1 ? OPENING.left + dx : OPENING.right - dx);
    const top = OPENING.top - 20;
    const bottom = OPENING.floorFront + 4;
    const tie = { x: x(118), y: 600 };
    const outline = `M${x(-30)} ${top}L${x(210)} ${top}C${x(190)} ${top + 160} ${x(140)} ${tie.y - 120} ${tie.x} ${tie.y}C${x(150)} ${tie.y + 110} ${x(220)} ${bottom - 120} ${x(240)} ${bottom}L${x(-30)} ${bottom}Z`;
    const folds = [40, 90, 140].map(
      (d) =>
        `M${x(d)} ${top}C${x(d * 0.9)} ${top + 160} ${x(d * 0.6)} ${tie.y - 100} ${x(d * 0.5 + 20)} ${tie.y}C${x(d * 0.6 + 30)} ${tie.y + 120} ${x(d + 40)} ${bottom - 100} ${x(d + 56)} ${bottom}`,
    );
    return (
      <g key={s}>
        <path d={outline} fill={inks.velvet} stroke={inks.ink} strokeWidth={4.5} />
        {folds.map((d, i) => (
          <path key={i} d={d} stroke={inks.velvetShade} strokeWidth={22 - i * 4} fill="none" opacity={0.9} strokeLinecap="round" />
        ))}
        {folds.map((d, i) => (
          <path key={`l${i}`} d={d} stroke={inks.velvetLight} strokeWidth={6} fill="none" opacity={0.55} transform={`translate(${-s * 14} 0)`} strokeLinecap="round" />
        ))}
        {/* The tie-back: a gold rope and tassel. */}
        <path d={`M${x(-10)} ${tie.y - 14}Q${x(60)} ${tie.y + 18} ${tie.x + s * 6} ${tie.y - 4}`} stroke={inks.ink} strokeWidth={14} fill="none" strokeLinecap="round" />
        <path d={`M${x(-10)} ${tie.y - 14}Q${x(60)} ${tie.y + 18} ${tie.x + s * 6} ${tie.y - 4}`} stroke={inks.gold} strokeWidth={8} fill="none" strokeLinecap="round" strokeDasharray="5 4" />
        <Tassel inks={inks} x={tie.x - s * 4} y={tie.y} size={1.2} />
      </g>
    );
  };
  return <g>{[-1, 1].map((s) => drape(s as 1 | -1))}</g>;
}

function Tassel({ inks, x, y, size }: { inks: Inks; x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <circle cx={0} cy={4} r={8} fill={inks.gold} stroke={inks.ink} strokeWidth={3} />
      <path d="M-9 12L-14 52H14L9 12Z" fill={inks.gold} stroke={inks.ink} strokeWidth={3} />
      <path d="M-8 22H8M-10 30V50M-4 30V50M2 30V50M8 30V50" stroke={inks.goldShade} strokeWidth={2} />
    </g>
  );
}

/** The valance hangs to these depths below its rail: at the swags' ends and at their lowest. */
const SWAG_EDGE = 46;
const SWAG_DIP = 104;

function Valance({ inks }: { inks: Inks }) {
  const left = OPENING.left - 40;
  const right = OPENING.right + 40;
  const top = 212;
  // An even count, so a joint rather than a dip hangs over the middle of the stage.
  const swags = 4;
  const span = (right - left) / swags;
  const fringe: string[] = [];
  const tassels: Point[] = [];
  for (let i = 0; i < swags; i++) {
    const x0 = left + i * span;
    for (let k = 1; k < 24; k++) {
      const t = k / 24;
      const fx = x0 + span * t;
      const fy = (1 - t) * (1 - t) * (top + SWAG_EDGE) + 2 * (1 - t) * t * (top + SWAG_DIP) + t * t * (top + SWAG_EDGE);
      fringe.push(`M${fx.toFixed(1)} ${(fy - 4).toFixed(1)}v18`);
    }
    if (i > 0 && i !== swags / 2) tassels.push({ x: x0, y: top + SWAG_EDGE });
  }
  const swagPath = `M${left} ${top}H${right}L${right} ${top + SWAG_EDGE}` + reverseSwags(left, top, span, swags) + "Z";
  return (
    <g>
      <path d={swagPath} fill={inks.velvet} stroke={inks.ink} strokeWidth={4.5} />
      {Array.from({ length: swags }, (_, i) => {
        const x0 = left + i * span;
        return (
          <g key={i}>
            <path d={`M${x0 + 18} ${top + 34}Q${x0 + span / 2} ${top + SWAG_DIP - 40} ${x0 + span - 18} ${top + 34}`} stroke={inks.velvetShade} strokeWidth={12} fill="none" />
            <path d={`M${x0 + 24} ${top + 18}Q${x0 + span / 2} ${top + SWAG_DIP - 64} ${x0 + span - 24} ${top + 18}`} stroke={inks.velvetLight} strokeWidth={6} fill="none" opacity={0.7} />
          </g>
        );
      })}
      <path d={fringe.join("")} stroke={inks.gold} strokeWidth={3.4} />
      {tassels.map((t) => (
        <Tassel key={t.x} inks={inks} x={t.x} y={t.y - 6} size={0.95} />
      ))}
    </g>
  );
}

/** The scalloped hem, walked from right to left so the valance closes as one shape. */
function reverseSwags(left: number, top: number, span: number, swags: number) {
  let d = "";
  for (let i = swags - 1; i >= 0; i--) {
    const x0 = left + i * span;
    d += `Q${x0 + span / 2} ${top + SWAG_DIP} ${x0} ${top + SWAG_EDGE}`;
  }
  return d;
}

/* ---------- The proscenium ---------- */

function Medallion({ inks, x, y, label }: { inks: Inks; x: number; y: number; label: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={50} fill={inks.plasterShade} stroke={inks.ink} strokeWidth={4} />
      <circle r={42} fill={inks.plaster} stroke={inks.ink} strokeWidth={2.4} />
      <circle r={35} fill="none" stroke={inks.plasterShade} strokeWidth={2} strokeDasharray="3 5" />
      <text
        y={label.length > 2 ? 12 : 15}
        textAnchor="middle"
        fontFamily={FONT_STACKS.banner}
        fontSize={label.length > 2 ? 30 : 42}
        fill={inks.red}
        stroke={inks.ink}
        strokeWidth={1.6}
        paintOrder="stroke"
      >
        {label}
      </text>
    </g>
  );
}

function Column({ inks, x, labels }: { inks: Inks; x: number; labels: string[] }) {
  const w = 150;
  const top = 300;
  const bottom = 1004;
  return (
    <g>
      <rect x={x} y={top} width={w} height={bottom - top} fill={inks.plaster} stroke={inks.ink} strokeWidth={4.5} />
      {[0.2, 0.4, 0.6, 0.8].map((k) => (
        <path key={k} d={`M${x + w * k} ${top + 40}V${bottom - 50}`} stroke={inks.plasterShade} strokeWidth={6} strokeLinecap="round" />
      ))}
      <rect x={x + w - 26} y={top} width={26} height={bottom - top} fill={inks.plasterShade} opacity={0.5} />
      <rect x={x - 12} y={top - 16} width={w + 24} height={34} fill={inks.plaster} stroke={inks.ink} strokeWidth={4} />
      <rect x={x - 12} y={bottom - 40} width={w + 24} height={40} fill={inks.plaster} stroke={inks.ink} strokeWidth={4} />
      {labels.map((label, i) => (
        <Medallion key={label} inks={inks} x={x + w / 2} y={420 + i * 170} label={label} />
      ))}
    </g>
  );
}

function Proscenium({ inks }: { inks: Inks }) {
  const band = 54;
  const archOuter = `M${OPENING.left - band} ${OPENING.shoulder + 20}Q${OPENING.left - band} ${OPENING.top - band - 24} 960 ${OPENING.top - band - 24}Q${OPENING.right + band} ${OPENING.top - band - 24} ${OPENING.right + band} ${OPENING.shoulder + 20}`;
  const archInner = `M${OPENING.left} ${OPENING.shoulder + 20}Q${OPENING.left} ${OPENING.top - 6} 960 ${OPENING.top - 6}Q${OPENING.right} ${OPENING.top - 6} ${OPENING.right} ${OPENING.shoulder + 20}`;
  const rosettes: Point[] = [];
  for (let i = 1; i < 12; i++) {
    const t = i / 12;
    // Points along the arch band's middle, from a quadratic in two halves.
    const half = t < 0.5 ? t * 2 : (t - 0.5) * 2;
    const p0 = t < 0.5 ? { x: OPENING.left - band / 2, y: OPENING.shoulder + 10 } : { x: 960, y: OPENING.top - band / 2 - 16 };
    const c = t < 0.5 ? { x: OPENING.left - band / 2, y: OPENING.top - band / 2 - 16 } : { x: OPENING.right + band / 2, y: OPENING.top - band / 2 - 16 };
    const p1 = t < 0.5 ? { x: 960, y: OPENING.top - band / 2 - 16 } : { x: OPENING.right + band / 2, y: OPENING.shoulder + 10 };
    const x = (1 - half) * (1 - half) * p0.x + 2 * (1 - half) * half * c.x + half * half * p1.x;
    const y = (1 - half) * (1 - half) * p0.y + 2 * (1 - half) * half * c.y + half * half * p1.y;
    if (Math.abs(x - 960) > 90) rosettes.push({ x, y });
  }
  return (
    <g>
      <path
        d={`${archOuter}L${OPENING.right} ${OPENING.shoulder + 20}Q${OPENING.right} ${OPENING.top - 6} 960 ${OPENING.top - 6}Q${OPENING.left} ${OPENING.top - 6} ${OPENING.left} ${OPENING.shoulder + 20}Z`}
        fill={inks.plaster}
        stroke={inks.ink}
        strokeWidth={4.5}
      />
      <path d={archInner} transform="translate(0 -12)" stroke={inks.plasterShade} strokeWidth={6} fill="none" />
      {rosettes.map((r) => (
        <g key={`${r.x}`}>
          <path d={star(r.x, r.y, 15, 7, 8)} fill={inks.gold} stroke={inks.ink} strokeWidth={2} />
          <circle cx={r.x} cy={r.y} r={5} fill={inks.red} stroke={inks.ink} strokeWidth={1.6} />
        </g>
      ))}
      <Column inks={inks} x={OPENING.left - 150} labels={["3", "5", "7"]} />
      <Column inks={inks} x={OPENING.right} labels={["70", "21", "15"]} />
      {/* The keystone, carved with the number where every gear lines up again. */}
      <g transform={`translate(960 ${OPENING.top - 40})`}>
        <path d="M-62 -54H62L46 52H-46Z" fill={inks.plaster} stroke={inks.ink} strokeWidth={4.5} />
        <path d="M-50 -44H50L38 42H-38Z" fill="none" stroke={inks.plasterShade} strokeWidth={3} />
        <text y={20} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={50} fill={inks.red} stroke={inks.ink} strokeWidth={1.8} paintOrder="stroke">
          105
        </text>
      </g>
    </g>
  );
}

/* ---------- Footlights and the front row ---------- */

function Footlights({ inks, dark }: { inks: Inks; dark: boolean }) {
  const y = OPENING.floorFront;
  const lamps = Array.from({ length: 11 }, (_, i) => OPENING.left + 80 + (i * (OPENING.right - OPENING.left - 160)) / 10);
  return (
    <g>
      <rect x={OPENING.left - 20} y={y} width={OPENING.right - OPENING.left + 40} height={46} fill={inks.plaster} stroke={inks.ink} strokeWidth={4.5} />
      <path d={`M${OPENING.left - 20} ${y + 12}H${OPENING.right + 20}`} stroke={inks.plasterShade} strokeWidth={4} />
      {lamps.map((x) => (
        <g key={x}>
          <ellipse cx={x} cy={y - 10} rx={70} ry={dark ? 90 : 60} fill="url(#gr-footglow)" />
          <path d={`M${x - 26} ${y + 4}Q${x} ${y - 30} ${x + 26} ${y + 4}Z`} fill={inks.goldShade} stroke={inks.ink} strokeWidth={3} />
          <circle cx={x} cy={y - 4} r={7} fill={inks.lamp} />
        </g>
      ))}
    </g>
  );
}

function FrontRow({ inks }: { inks: Inks }) {
  const rng = createRng("front-row");
  const heads = Array.from({ length: 19 }, (_, i) => ({
    x: 200 + i * 84 + rng.float() * 30,
    y: 1012 + rng.float() * 10,
    r: 22 + rng.float() * 6,
    hat: rng.float() < 0.3,
    bun: rng.float() < 0.25,
  }));
  return (
    <g fill={inks.ink} stroke={inks.goldShade} strokeWidth={2} strokeOpacity={0.5}>
      {heads.map((h) => (
        <g key={h.x}>
          <path d={`M${h.x - h.r * 2} 1080Q${h.x - h.r * 1.8} ${h.y + h.r * 0.9} ${h.x} ${h.y + h.r * 0.8}Q${h.x + h.r * 1.8} ${h.y + h.r * 0.9} ${h.x + h.r * 2} 1080Z`} />
          <circle cx={h.x} cy={h.y} r={h.r} />
          {h.hat && (
            <path d={`M${h.x - h.r * 1.3} ${h.y - h.r * 0.5}H${h.x + h.r * 1.3}V${h.y - h.r * 0.8}H${h.x + h.r * 0.7}V${h.y - h.r * 1.6}H${h.x - h.r * 0.7}V${h.y - h.r * 0.8}H${h.x - h.r * 1.3}Z`} />
          )}
          {h.bun && !h.hat && <circle cx={h.x + h.r * 0.2} cy={h.y - h.r * 0.95} r={h.r * 0.45} />}
        </g>
      ))}
    </g>
  );
}

/* ---------- Light ---------- */

function Light({ inks, lighting }: { inks: Inks; lighting: Lighting }) {
  if (lighting.kind === "daylight") {
    if (lighting.window === "shut") return null;
    const beam = polygon([
      { x: 300, y: 230 },
      { x: 520, y: 230 },
      { x: 1360, y: OPENING.floorFront },
      { x: 900, y: OPENING.floorFront },
    ]);
    const pane = polygon([
      { x: 960, y: 830 },
      { x: 1230, y: 830 },
      { x: 1300, y: 905 },
      { x: 1000, y: 905 },
    ]);
    return (
      <g style={{ mixBlendMode: "screen" }} transform={lighting.window === "right" ? "translate(1920 0) scale(-1 1)" : undefined}>
        <path d={beam} fill="#fff4d6" opacity={0.2} />
        <path d={pane} fill="#fff4d6" opacity={0.28} />
        <path d="M1110 830L1140 905M985 866H1265" stroke={inks.floor} strokeWidth={8} opacity={0.6} />
      </g>
    );
  }
  const { at, radius } = lighting;
  const cone = polygon([
    { x: at.x - 40, y: 150 },
    { x: at.x + 40, y: 150 },
    { x: at.x + radius, y: OPENING.floorFront },
    { x: at.x - radius, y: OPENING.floorFront },
  ]);
  return (
    <g>
      <defs>
        <radialGradient id="gr-spot-hole" cx={at.x} cy={at.y} r={radius * 1.5} gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.55" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <mask id="gr-spot-mask">
          <rect width={1920} height={1080} fill="url(#gr-spot-hole)" />
        </mask>
        <linearGradient id="gr-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={inks.lamp} stopOpacity={0.2} />
          <stop offset="1" stopColor={inks.lamp} stopOpacity={0.1} />
        </linearGradient>
      </defs>
      <rect width={1920} height={1080} fill="#05030a" opacity={inks.gloom} mask="url(#gr-spot-mask)" />
      <path d={cone} fill="url(#gr-cone)" style={{ mixBlendMode: "screen" }} />
      <ellipse cx={at.x} cy={OPENING.floorFront - 40} rx={radius * 0.95} ry={34} fill={inks.lamp} opacity={0.22} style={{ mixBlendMode: "screen" }} />
    </g>
  );
}

/* ---------- Lettering ---------- */

function Lettering({ inks, ribbon, billing, title }: { inks: Inks; ribbon: string; billing: string; title?: ReactNode }) {
  return (
    <g>
      <rect x={26} y={26} width={1868} height={1028} fill="none" stroke={inks.printText} strokeWidth={3} />
      <rect x={36} y={36} width={1848} height={1008} fill="none" stroke={inks.printText} strokeWidth={1.2} />
      {[
        [36, 36],
        [1884, 36],
        [36, 1044],
        [1884, 1044],
      ].map(([x, y]) => (
        <path key={`${x}${y}`} d={star(x, y, 16, 6, 4, 0)} fill={inks.red} stroke={inks.printText} strokeWidth={2} />
      ))}
      <text x={960} y={64} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={27} fill={inks.printText} letterSpacing={3}>
        {billing}
      </text>
      {title ?? <ShowTitle inks={inks} />}
      <Ribbon inks={inks} text={ribbon} />
    </g>
  );
}

/** The arched title. Other words can take its place for a moment: the number, when the trick lands. */
export function ShowTitle({ inks, text = "THE GREAT REMAINDER", opacity = 1, size = 96 }: { inks: Inks; text?: string; opacity?: number; size?: number }) {
  const arc = "M250 218Q960 92 1670 218";
  return (
    <g opacity={opacity}>
      <defs>
        <path id="gr-title-arc" d={arc} />
        {/* A hard offset shadow, as a second printing plate would give, without a blur. */}
        <filter id="gr-title-shadow" x="-5%" y="-20%" width="110%" height="150%">
          <feDropShadow dx={5} dy={6} stdDeviation={0} floodColor={inks.ink} floodOpacity={1} />
        </filter>
      </defs>
      <text
        fontFamily={FONT_STACKS.headline}
        fontSize={size}
        letterSpacing={6}
        textAnchor="middle"
        fill={inks.red}
        stroke={inks.ink}
        strokeWidth={3}
        paintOrder="stroke"
        filter="url(#gr-title-shadow)"
      >
        <textPath href="#gr-title-arc" startOffset="50%">
          {text}
        </textPath>
      </text>
    </g>
  );
}

/**
 * A number in place of the title: big, straight and starred, standing on
 * the arch the way the title's letters do. It grows in as `appear` goes from
 * 0 to 1.
 */
export function NumberTitle({ inks, text, appear = 1 }: { inks: Inks; text: string; appear?: number }) {
  const grow = 0.6 + 0.4 * appear;
  return (
    <g opacity={Math.min(1, appear * 1.6)} transform={`translate(960 196) scale(${grow.toFixed(3)})`}>
      <path d={star(-170, -46, 28, 11)} fill={inks.gold} stroke={inks.ink} strokeWidth={3} />
      <path d={star(170, -46, 28, 11)} fill={inks.gold} stroke={inks.ink} strokeWidth={3} />
      <text
        y={-4}
        fontFamily={FONT_STACKS.headline}
        fontSize={128}
        letterSpacing={4}
        textAnchor="middle"
        fill={inks.red}
        stroke={inks.ink}
        strokeWidth={4}
        paintOrder="stroke"
        filter="url(#gr-title-shadow)"
      >
        {text}
      </text>
    </g>
  );
}

function Ribbon({ inks, text }: { inks: Inks; text: string }) {
  const y = 1012;
  const half = 460;
  return (
    <g>
      <path d={`M${960 - half - 70} ${y - 4}L${960 - half} ${y - 26}V${y + 26}L${960 - half - 70} ${y + 30}L${960 - half - 44} ${y + 12}Z`} fill={inks.redShade} stroke={inks.ink} strokeWidth={3.5} />
      <path d={`M${960 + half + 70} ${y - 4}L${960 + half} ${y - 26}V${y + 26}L${960 + half + 70} ${y + 30}L${960 + half + 44} ${y + 12}Z`} fill={inks.redShade} stroke={inks.ink} strokeWidth={3.5} />
      <path d={`M${960 - half} ${y - 32}Q960 ${y - 46} ${960 + half} ${y - 32}V${y + 22}Q960 ${y + 8} ${960 - half} ${y + 22}Z`} fill={inks.red} stroke={inks.ink} strokeWidth={4} />
      <text x={960} y={y + 4} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={30} letterSpacing={3} fill="#fbf0d4">
        {text}
      </text>
    </g>
  );
}
