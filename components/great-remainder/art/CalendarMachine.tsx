import { memo, useId } from "react";
import { MONTHS, WEEKDAYS } from "@/lib/great-remainder/doomsday";
import { FONT_STACKS } from "../fonts";
import { glint, polar, rad, star } from "./geometry";
import type { Inks } from "./inks";

/*
 * Doomsday's perpetual calendar machine: a brass dial with three rings of
 * weekdays and a month clock at its hub. A glass gate at the top reads one
 * day from each ring, from the hub outwards: the century's anchor day, the
 * year's doomsday, and the answer.
 *
 * The hub is a clock whose twelve hours are the months; under each month is
 * the day that always falls on the year's doomsday (4 under April, 6 under
 * June, 11 under July, 28 or 29 under February).
 *
 * A ring "shows" a weekday when that day sits in the gate. Turning a ring one
 * day forward moves it a seventh of a turn anticlockwise, so the next day
 * comes up into the gate.
 */

export type RingName = "century" | "year" | "date";

export const RING_ORDER: readonly RingName[] = ["century", "year", "date"];

const R = {
  hub: 172,
  century: [172, 220],
  year: [220, 268],
  date: [268, 322],
  bezel: [322, 348],
  plate: 378,
} as const;

const SECTOR = 360 / 7;
const HALF_SECTOR = SECTOR / 2;

type RingLook = { face: string; text: string; rim: string; size: number };

const ringLooks = (inks: Inks): Record<RingName, RingLook> => ({
  century: { face: inks.suits[0], text: inks.cardFace, rim: inks.gold, size: 20 },
  year: { face: inks.red, text: inks.cardFace, rim: inks.gold, size: 23 },
  date: { face: inks.cardFace, text: inks.ink, rim: inks.gold, size: 28 },
});

/** An annulus between two radii, as one path. */
function annulus(inner: number, outer: number) {
  return `M${-outer} 0a${outer} ${outer} 0 1 0 ${2 * outer} 0a${outer} ${outer} 0 1 0 ${-2 * outer} 0ZM${-inner} 0a${inner} ${inner} 0 1 1 ${2 * inner} 0a${inner} ${inner} 0 1 1 ${-2 * inner} 0Z`;
}

/** A sector of a ring between two angles (degrees, 0 pointing right, clockwise). */
function sectorPath(inner: number, outer: number, from: number, to: number) {
  const a = polar(outer, rad(from));
  const b = polar(outer, rad(to));
  const c = polar(inner, rad(to));
  const d = polar(inner, rad(from));
  const large = to - from > 180 ? 1 : 0;
  return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}A${outer} ${outer} 0 ${large} 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}L${c.x.toFixed(1)} ${c.y.toFixed(1)}A${inner} ${inner} 0 ${large} 0 ${d.x.toFixed(1)} ${d.y.toFixed(1)}Z`;
}

/** The angle, in the ring's own frame, of weekday `day`'s middle: Sunday at the top, clockwise. */
const dayAngle = (day: number) => -90 + day * SECTOR;

/** One ring's face, drawn once: enamel, rims, rivets between the days and the seven names. */
const RingFace = memo(function RingFace({ inks, ring }: { inks: Inks; ring: RingName }) {
  const [inner, outer] = R[ring];
  const look = ringLooks(inks)[ring];
  const middle = (inner + outer) / 2;
  return (
    <g>
      <path d={annulus(inner, outer)} fill={look.face} fillRule="evenodd" />
      <circle r={outer - 5} fill="none" stroke={look.text} strokeWidth={1.2} strokeDasharray="2 7" opacity={0.45} />
      {WEEKDAYS.map((name, day) => {
        const angle = dayAngle(day);
        const p = polar(middle, rad(angle));
        const rivet = polar(middle, rad(angle + HALF_SECTOR));
        return (
          <g key={name}>
            <text
              x={p.x}
              y={p.y}
              transform={`rotate(${(angle + 90).toFixed(2)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
              textAnchor="middle"
              dominantBaseline="central"
              fontFamily={FONT_STACKS.banner}
              fontSize={look.size}
              letterSpacing={1.5}
              fill={look.text}
            >
              {name.toUpperCase()}
            </text>
            <circle cx={rivet.x} cy={rivet.y} r={6} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={2} />
            <circle cx={rivet.x - 1.8} cy={rivet.y - 1.8} r={2} fill="#ffffff" opacity={0.7} />
          </g>
        );
      })}
      <circle r={outer} fill="none" stroke={inks.ink} strokeWidth={4} />
      <circle r={outer - 2.5} fill="none" stroke={look.rim} strokeWidth={2.4} />
      <circle r={inner} fill="none" stroke={inks.ink} strokeWidth={4} />
    </g>
  );
});

/** A rounded bar between two points, for picking out a month and its doomsday date together. */
function capsule(a: { x: number; y: number }, b: { x: number; y: number }, r: number) {
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  const n = { x: -Math.sin(angle) * r, y: Math.cos(angle) * r };
  const f = (v: number) => v.toFixed(1);
  return `M${f(a.x + n.x)} ${f(a.y + n.y)}L${f(b.x + n.x)} ${f(b.y + n.y)}A${r} ${r} 0 0 0 ${f(b.x - n.x)} ${f(b.y - n.y)}L${f(a.x - n.x)} ${f(a.y - n.y)}A${r} ${r} 0 0 0 ${f(a.x + n.x)} ${f(a.y + n.y)}Z`;
}

/** Where the hub's two tracks sit: the months round the rim, a gold rule, the doomsday dates on their own band inside. */
const HUB = { month: R.hub - 23, rule: R.hub - 41, date: R.hub - 73, inner: R.hub - 105 };

/** The hub's month clock, drawn once: months as hours round the rim, each one's doomsday date on the inner track. */
const MonthClock = memo(function MonthClock({ inks, leap, litMonth }: { inks: Inks; leap: boolean; litMonth: number | "all" | null }) {
  const days = [leap ? 4 : 3, leap ? 29 : 28, 14, 4, 9, 6, 11, 8, 5, 10, 7, 12];
  return (
    <g>
      <circle r={R.hub} fill={inks.cardFace} />
      <path d={annulus(HUB.inner, HUB.rule)} fill={inks.doomsdayTrack} fillRule="evenodd" />
      <circle r={HUB.inner} fill="none" stroke={inks.red} strokeWidth={1.6} strokeDasharray="2 6" opacity={0.7} />
      <circle r={HUB.rule} fill="none" stroke={inks.ink} strokeWidth={6} />
      <circle r={HUB.rule} fill="none" stroke={inks.gold} strokeWidth={3} />
      {days.map((day, i) => {
        const month = i + 1;
        const angle = rad(-90 + month * 30);
        const outer = polar(HUB.month, angle);
        const inner = polar(HUB.date, angle);
        const lit = litMonth === month || litMonth === "all";
        return (
          <g key={month}>
            {lit && <path d={capsule(polar(HUB.month + 6, angle), polar(HUB.date - 6, angle), 24)} fill={inks.goldLight} stroke={inks.gold} strokeWidth={3} />}
            <text x={outer.x} y={outer.y} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={30} fill={inks.cardText}>
              {month}
            </text>
            <text x={inner.x} y={inner.y} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={27} fill={inks.red}>
              {day}
            </text>
          </g>
        );
      })}
      <circle r={R.hub} fill="none" stroke={inks.ink} strokeWidth={4} />
    </g>
  );
});

/** Small gold stars scattered on the plate's ring of sky between the bezel and the scallops. */
const PLATE_STARS = Array.from({ length: 21 }, (_, i) => {
  const a = rad((i + 0.5) * (360 / 21));
  const p = polar(R.bezel[1] + 15, a);
  return { x: p.x, y: p.y, r: i % 3 === 0 ? 7 : 4.5 };
});

/** The plate behind the rings and the brass bezel round them, drawn once. */
const Housing = memo(function Housing({ inks, uid }: { inks: Inks; uid: string }) {
  const scallops = 21;
  let edge = "";
  for (let i = 0; i < scallops; i++) {
    const a0 = rad((i / scallops) * 360);
    const a1 = rad(((i + 1) / scallops) * 360);
    const p0 = polar(R.plate - 8, a0);
    const p1 = polar(R.plate - 8, a1);
    edge += `${i === 0 ? "M" : "L"}${p0.x.toFixed(1)} ${p0.y.toFixed(1)}A24 24 0 0 1 ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return (
    <g>
      {/* The pedestal the dial stands on. */}
      <path d={`M-70 ${R.plate - 30}L-90 ${R.plate + 40}H90L70 ${R.plate - 30}Z`} fill={`url(#${uid}brass)`} stroke={inks.ink} strokeWidth={5} strokeLinejoin="round" />
      <rect x={-170} y={R.plate + 34} width={340} height={34} rx={6} fill={inks.walnut} stroke={inks.ink} strokeWidth={5} />
      <path d={`M-160 ${R.plate + 44}H160`} stroke={inks.walnutGrain} strokeWidth={4} />
      <path d={`${edge}Z`} fill="#000000" opacity={0.28} transform="translate(12 14)" />
      <path d={`${edge}Z`} fill={inks.banner} stroke={inks.ink} strokeWidth={5} />
      <path d={`${edge}Z`} fill="none" stroke={inks.gold} strokeWidth={3} transform="scale(0.965)" />
      {PLATE_STARS.map((p, i) => (
        <path key={i} d={star(p.x, p.y, p.r, p.r * 0.42)} fill={inks.goldLight} opacity={0.9} />
      ))}
      <path d={annulus(R.bezel[0], R.bezel[1])} fill={`url(#${uid}brass)`} fillRule="evenodd" stroke={inks.ink} strokeWidth={4} />
      {Array.from({ length: 28 }, (_, i) => {
        const a = rad(i * (360 / 28));
        const p0 = polar(R.bezel[0] + 6, a);
        const p1 = polar(R.bezel[1] - 6, a);
        return <path key={i} d={`M${p0.x.toFixed(1)} ${p0.y.toFixed(1)}L${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`} stroke={inks.brass[2]} strokeWidth={i % 4 === 0 ? 3 : 1.4} opacity={0.8} />;
      })}
    </g>
  );
});

export type CalendarMachineProps = {
  inks: Inks;
  x: number;
  y: number;
  scale: number;
  /** The weekday each ring shows in the gate, 0 Sunday to 6 Saturday; fractions while it turns. */
  shows: Record<RingName, number>;
  /** How fast each ring is turning, in days a second: fast rings blur and streak. */
  speed?: Partial<Record<RingName, number>>;
  /** 0 to 1 just after a ring clicks home: its cell in the gate flashes. */
  click?: Partial<Record<RingName, number>>;
  /** Rings settled on their day: their cells in the gate glow. */
  lit?: Partial<Record<RingName, boolean>>;
  /** The month the hub's hand points at, 1 to 12; fractions while it swings. */
  month: number;
  leap: boolean;
  /** The month whose doomsday date is picked out on the hub, or all twelve at once. */
  litMonth?: number | "all" | null;
  /** 0 to 1: the answer's burst of light behind the marquee. */
  burst?: number;
  /** The weekday on the marquee over the gate, once the answer is in; null shows a question. */
  answer?: number | null;
  /** True while rings are turning: the marquee's bulbs chase. */
  chase?: boolean;
  time: number;
};

export function CalendarMachine({ inks, x, y, scale, shows, speed = {}, click = {}, lit = {}, month, leap, litMonth = null, burst = 0, answer = null, chase = false, time }: CalendarMachineProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const looks = ringLooks(inks);
  const gateFrom = -90 - HALF_SECTOR;
  const gateTo = -90 + HALF_SECTOR;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={`${uid}brass`} x1="0" y1="0" x2="0.6" y2="1">
          <stop offset="0" stopColor={inks.brass[0]} />
          <stop offset="0.45" stopColor={inks.brass[1]} />
          <stop offset="1" stopColor={inks.brass[2]} />
        </linearGradient>
        <radialGradient id={`${uid}burst`}>
          <stop offset="0" stopColor={inks.lamp} stopOpacity={1} />
          <stop offset="1" stopColor={inks.goldLight} stopOpacity={0} />
        </radialGradient>
      </defs>
      {burst > 0 && <AnswerBurst inks={inks} uid={uid} amount={burst} time={time} />}
      <Housing inks={inks} uid={uid} />
      {RING_ORDER.map((ring) => (
        <SpinningRing key={ring} inks={inks} ring={ring} shows={shows[ring]} speed={speed[ring] ?? 0} />
      ))}
      <MonthClock inks={inks} leap={leap} litMonth={litMonth} />
      <MonthHand inks={inks} month={month} />
      {/* The gate: the top sector of every ring, behind glass, framed in brass. */}
      {RING_ORDER.map((ring) => {
        const [inner, outer] = R[ring];
        const glow = lit[ring] ? 1 : 0;
        const flash = click[ring] ?? 0;
        return (
          <g key={ring}>
            {glow > 0 && ring === "date" && <AnswerCell inks={inks} look={looks.date} day={Math.round(shows.date)} />}
            {glow > 0 && ring !== "date" && <path d={sectorPath(inner + 3, outer - 3, gateFrom + 1, gateTo - 1)} fill={inks.lamp} opacity={0.22} />}
            {flash > 0 && <path d={sectorPath(inner, outer, gateFrom, gateTo)} fill={inks.lamp} opacity={0.75 * (1 - flash)} />}
          </g>
        );
      })}
      <GateFrame inks={inks} uid={uid} from={gateFrom} to={gateTo} />
      {RING_ORDER.map((ring) => {
        const flash = click[ring] ?? 0;
        if (flash <= 0 || flash >= 1) return null;
        const [inner, outer] = R[ring];
        const spark = polar((inner + outer) / 2, rad(gateFrom));
        return <path key={ring} d={glint(spark.x, spark.y, 34 * (1 - flash) + 8)} fill="#fffbe8" stroke={inks.gold} strokeWidth={1.4} />;
      })}
      <Marquee inks={inks} answer={answer} lit={lit.date ? 1 : 0} chase={chase} time={time} />
    </g>
  );
}

/** A ring turned so that `shows` sits in the gate; a fast ring trails ghosts of its names and streaks. */
function SpinningRing({ inks, ring, shows, speed }: { inks: Inks; ring: RingName; shows: number; speed: number }) {
  const turn = -shows * SECTOR;
  // Only a free spin blurs; a ratchet's clicks are slow enough for the eye to follow, and ghosts of every name cost frames.
  const blur = Math.min(1, Math.max(0, (Math.abs(speed) - 4) / 6));
  const [inner, outer] = R[ring];
  const middle = (inner + outer) / 2;
  return (
    <g>
      <g transform={`rotate(${turn.toFixed(2)})`}>
        <RingFace inks={inks} ring={ring} />
      </g>
      {blur > 0.05 && (
        <g>
          <g transform={`rotate(${(turn + Math.sign(speed) * 7).toFixed(2)})`} opacity={0.35 * blur}>
            <RingFace inks={inks} ring={ring} />
          </g>
          <circle r={middle} fill="none" stroke={ringLooks(inks)[ring].face} strokeWidth={(outer - inner) * 0.7} opacity={0.45 * blur} />
          <circle r={middle} fill="none" stroke={inks.goldLight} strokeWidth={3} strokeDasharray="40 26" strokeDashoffset={-shows * 60} opacity={0.6 * blur} />
          <circle r={middle + 14} fill="none" stroke={inks.goldLight} strokeWidth={2} strokeDasharray="22 40" strokeDashoffset={shows * 80} opacity={0.5 * blur} />
        </g>
      )}
    </g>
  );
}

/** The answer's cell in the gate, lit gold with the day in red. */
function AnswerCell({ inks, look, day }: { inks: Inks; look: RingLook; day: number }) {
  const [inner, outer] = R.date;
  const middle = (inner + outer) / 2;
  return (
    <g>
      <path d={sectorPath(inner + 3, outer - 3, -90 - HALF_SECTOR + 1, -90 + HALF_SECTOR - 1)} fill={inks.goldLight} />
      <text y={-middle} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={look.size + 2} letterSpacing={1.5} fill={inks.red} stroke={inks.ink} strokeWidth={1} paintOrder="stroke">
        {WEEKDAYS[((day % 7) + 7) % 7].toUpperCase()}
      </text>
    </g>
  );
}

function MonthHand({ inks, month }: { inks: Inks; month: number }) {
  const angle = -90 + month * 30;
  return (
    <g transform={`rotate(${(angle + 90).toFixed(2)})`}>
      <path d="M-7 18L-3 -50L0 -60L3 -50L7 18Z" fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3} strokeLinejoin="round" />
      <circle r={24} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3.4} />
      <path d={star(0, 0, 13, 5.5, 8)} fill={inks.red} stroke={inks.ink} strokeWidth={1.6} />
    </g>
  );
}

/** The gate's frame: two brass arms along the top sector's edges, an arch over the bezel, a crest and a pointer. */
const GateFrame = memo(function GateFrame({ inks, uid, from, to }: { inks: Inks; uid: string; from: number; to: number }) {
  const outer = R.date[1] + 3;
  // The frame stops at the hub's rim, so its rivets never sit on the months at the top of the clock.
  const inner = R.hub + 5;
  const corner = (r: number, angle: number) => polar(r, rad(angle));
  const [a, b, c, d] = [corner(outer, from), corner(outer, to), corner(inner, to), corner(inner, from)];
  const frame = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}A${outer} ${outer} 0 0 1 ${b.x.toFixed(1)} ${b.y.toFixed(1)}L${c.x.toFixed(1)} ${c.y.toFixed(1)}A${inner} ${inner} 0 0 0 ${d.x.toFixed(1)} ${d.y.toFixed(1)}Z`;
  const top = -(R.bezel[1] + 8);
  return (
    <g>
      {/* The glass: a faint sheen across the whole sector. */}
      <path d={frame} fill="#ffffff" opacity={0.06} />
      <path d={`M-40 ${-R.date[1] + 10}L10 ${-R.hub - 4}L40 ${-R.hub - 4}L-10 ${-R.date[1] + 10}Z`} fill="#ffffff" opacity={0.14} />
      <path d={frame} fill="none" stroke={inks.ink} strokeWidth={19} strokeLinejoin="round" />
      <path d={frame} fill="none" stroke={`url(#${uid}brass)`} strokeWidth={11} strokeLinejoin="round" />
      {[a, b, c, d].map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r={9} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3} />
          <circle cx={p.x - 2.5} cy={p.y - 2.5} r={2.8} fill="#ffffff" opacity={0.7} />
        </g>
      ))}
      {/* The pointer at the top of the gate, under the marquee. */}
      <g transform={`translate(0 ${top})`}>
        <path d="M-30 -6H30L0 38Z" fill={inks.red} stroke={inks.ink} strokeWidth={4} strokeLinejoin="round" />
        <path d="M-16 2H16" stroke={inks.velvetLight} strokeWidth={4} strokeLinecap="round" opacity={0.8} />
      </g>
    </g>
  );
});

const MARQUEE = { w: 360, h: 104, y: -(R.bezel[1] + 64) };

/**
 * The marquee over the gate: a red sign framed in bulbs that names the
 * answer. While the rings turn its bulbs chase; when the date ring clicks
 * home they all light.
 */
function Marquee({ inks, answer, lit, chase, time }: { inks: Inks; answer: number | null; lit: number; chase: boolean; time: number }) {
  const { w, h, y } = MARQUEE;
  const bulbs: { x: number; y: number }[] = [];
  const along = 11;
  for (let i = 0; i <= along; i++) {
    bulbs.push({ x: -w / 2 + (w * i) / along, y: y - h / 2 });
    bulbs.push({ x: -w / 2 + (w * i) / along, y: y + h / 2 });
  }
  bulbs.push({ x: -w / 2, y }, { x: w / 2, y });
  const step = Math.floor(time * 10);
  return (
    <g>
      <rect x={-w / 2 + 8} y={y - h / 2 + 10} width={w} height={h} rx={14} fill="#000000" opacity={0.3} />
      <rect x={-w / 2 - 14} y={y - h / 2 - 14} width={w + 28} height={h + 28} rx={20} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={5} />
      <rect x={-w / 2} y={y - h / 2} width={w} height={h} rx={10} fill={inks.red} stroke={inks.ink} strokeWidth={3.4} />
      <rect x={-w / 2 + 10} y={y - h / 2 + 10} width={w - 20} height={h - 20} rx={6} fill="none" stroke={inks.goldLight} strokeWidth={2} />
      <text y={y + 2} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={answer === null ? 54 : 58} letterSpacing={3} fill="#fbf0d4" stroke={inks.ink} strokeWidth={2} paintOrder="stroke">
        {answer === null ? "? ? ?" : WEEKDAYS[answer].toUpperCase()}
      </text>
      {bulbs.map((b, i) => {
        const on = lit > 0 || (chase && (i + step) % 3 === 0);
        return (
          <g key={i}>
            {on && <circle cx={b.x} cy={b.y} r={15} fill={inks.lamp} opacity={0.45} />}
            <circle cx={b.x} cy={b.y} r={7.5} fill={on ? inks.lamp : inks.lampOff} stroke={inks.ink} strokeWidth={2.4} />
          </g>
        );
      })}
    </g>
  );
}

function AnswerBurst({ inks, uid, amount, time }: { inks: Inks; uid: string; amount: number; time: number }) {
  const centre = { x: 0, y: MARQUEE.y };
  const rays = Array.from({ length: 18 }, (_, i) => {
    const a = (i / 18) * Math.PI * 2 + time * 0.2;
    const inner = polar(170 + amount * 20, a, centre.x, centre.y);
    const outer = polar(220 + amount * 110 + (i % 2) * 50, a, centre.x, centre.y);
    return `M${inner.x.toFixed(1)} ${inner.y.toFixed(1)}L${outer.x.toFixed(1)} ${outer.y.toFixed(1)}`;
  });
  return (
    <g opacity={Math.min(1, amount * 1.4)}>
      <circle cx={centre.x} cy={centre.y} r={220 + amount * 110} fill={`url(#${uid}burst)`} opacity={0.75} />
      <path d={rays.join("")} stroke={inks.goldShade} strokeWidth={9} strokeLinecap="round" />
      <path d={rays.join("")} stroke={inks.gold} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}

/* ---------- The date asked ---------- */

/**
 * A leaf from a tear-off calendar, standing on its bottom edge's middle: the
 * month on a red band, the day large, the year beneath.
 */
export function CalendarLeaf({ inks, year = null, month = null, day = null }: { inks: Inks; year?: number | null; month?: number | null; day?: number | null }) {
  const w = 132;
  const h = 168;
  return (
    <g transform={`translate(${-w / 2} ${-h})`}>
      <rect x={6} y={8} width={w} height={h} rx={8} fill="#000000" opacity={0.3} />
      <path d={`M0 8Q0 0 8 0H${w - 8}Q${w} 0 ${w} 8V${h - 22}L${w - 22} ${h}H8Q0 ${h} 0 ${h - 8}Z`} fill={inks.cardFace} stroke={inks.ink} strokeWidth={3.6} strokeLinejoin="round" />
      <path d={`M${w} ${h - 22}L${w - 22} ${h}Q${w - 18} ${h - 16} ${w} ${h - 22}Z`} fill={inks.dimmer} stroke={inks.ink} strokeWidth={2.4} strokeLinejoin="round" />
      <path d={`M0 8Q0 0 8 0H${w - 8}Q${w} 0 ${w} 8V44H0Z`} fill={inks.red} stroke={inks.ink} strokeWidth={3.6} strokeLinejoin="round" />
      {[34, w - 34].map((rx) => (
        <g key={rx}>
          <ellipse cx={rx} cy={2} rx={9} ry={14} fill="none" stroke={inks.ink} strokeWidth={7} />
          <ellipse cx={rx} cy={2} rx={9} ry={14} fill="none" stroke={inks.steel[1]} strokeWidth={3} />
        </g>
      ))}
      <text x={w / 2} y={33} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={22} letterSpacing={3} fill="#fbf0d4">
        {month ? MONTHS[month - 1].toUpperCase() : "? ? ?"}
      </text>
      <text x={w / 2} y={100} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={68} fill={inks.cardText}>
        {day ?? "?"}
      </text>
      <text x={w / 2} y={156} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={27} letterSpacing={2} fill={inks.red}>
        {year ?? "????"}
      </text>
    </g>
  );
}
