import { useId } from "react";
import { FONT_STACKS } from "../fonts";
import { circlePath, gearOutline, glint, pitchRadius, polar, spokeWindows, type GearSpec, type Point } from "./geometry";
import type { Inks } from "./inks";

/*
 * The gear machine: three brass gears that come round every 3, 5 and 7
 * turns of the crank. They are cut with 6 teeth per numeral (18, 30 and 42
 * teeth) so they mesh as real gears do; each turn of the crank moves every
 * gear six teeth, which is one numeral. The pointer above each gear reads
 * the crank count's remainder.
 *
 * The highlights are painted in the cabinet's frame and clipped by each
 * turning gear, so the light stays put while the metal moves under it.
 */

const MODULE = 10;
const TEETH_PER_NUMERAL = 6;

type GearPlace = { cycle: number; centre: Point; spokes: number };

/** Each gear's cycle, where its axle stands and how many spokes it has. */
const PLACES: GearPlace[] = [
  { cycle: 7, centre: { x: -262, y: 34 }, spokes: 7 },
  { cycle: 5, centre: polarFrom({ x: -262, y: 34 }, 360, -16), spokes: 5 },
  { cycle: 3, centre: { x: 0, y: 0 }, spokes: 3 },
];
PLACES[2].centre = polarFrom(PLACES[1].centre, 240, 28);

/*
 * The Liar's Gear adds two spare gears on a bracket outside the cabinet,
 * cut finer (3 teeth a numeral, a smaller module) so an 11 and a 13 stay a
 * sensible size. They mesh with each other and turn with the same crank.
 */
const SPARE_MODULE = 6;
const SPARE_TEETH_PER_NUMERAL = 3;
const SPARE_PLACES: GearPlace[] = [
  { cycle: 11, centre: { x: 640, y: -20 }, spokes: 5 },
  { cycle: 13, centre: { x: 640 + 216, y: -20 }, spokes: 6 },
];

function polarFrom(from: Point, distance: number, degrees: number): Point {
  return polar(distance, (degrees * Math.PI) / 180, from.x, from.y);
}

type GearState = GearPlace & { spec: GearSpec; rest: number; direction: 1 | -1 };

/** Phases at rest so that every pair meshes tooth into gap, worked out along the train. */
function train(places: GearPlace[], module: number, teethPerNumeral: number): GearState[] {
  const out: GearState[] = [];
  places.forEach((place, i) => {
    const spec = { teeth: place.cycle * teethPerNumeral, module };
    if (i === 0) {
      const toNext = Math.atan2(places[1].centre.y - place.centre.y, places[1].centre.x - place.centre.x);
      out.push({ ...place, spec, rest: toNext, direction: 1 });
      return;
    }
    const driver = out[i - 1];
    const line = Math.atan2(place.centre.y - driver.centre.y, place.centre.x - driver.centre.x);
    const pitchDriver = (Math.PI * 2) / driver.spec.teeth;
    const pitchHere = (Math.PI * 2) / spec.teeth;
    // How far, in teeth, the driver's nearest tooth sits from the line of centres.
    const offset = ((((line - driver.rest) / pitchDriver) % 1) + 1) % 1;
    const rest = line + Math.PI + (0.5 - offset) * pitchHere;
    out.push({ ...place, spec, rest, direction: (driver.direction * -1) as 1 | -1 });
  });
  return out;
}

const GEARS = train(PLACES, MODULE, TEETH_PER_NUMERAL);
const SPARES = train(SPARE_PLACES, SPARE_MODULE, SPARE_TEETH_PER_NUMERAL);

/** Where the crank turns, in the machine's own units, and how far one turn of the crank swings it. */
export const CRANK = { centre: GEARS[0].centre, reach: pitchRadius(GEARS[0].spec), radiansPerTurn: (Math.PI * 2) / GEARS[0].cycle };

/** A gear's angle after the crank has made `turns` turns (fractions ease between). */
const angleAt = (g: GearState, turns: number) => g.rest + g.direction * turns * ((Math.PI * 2) / g.cycle);

const deg = (r: number) => (r * 180) / Math.PI;

export type GearMachineProps = {
  inks: Inks;
  x: number;
  y: number;
  scale: number;
  /** Crank turns so far; the pointers read its remainders. */
  turns: number;
  /** 0 the cabinet's front panel closed, 1 cut away to show the works. */
  cutaway: number;
  /** A gear that disagrees with the others glows red, by its cycle. */
  glowing?: number | null;
  /** How many of the Liar's Gear's spare gears (11, then 13) hang on their bracket. */
  spares?: 0 | 1 | 2;
  /** What the audience said each gear should read, by cycle: a tag under each pointer, green when it matches. */
  claims?: Partial<Record<number, number>>;
};

export function GearMachine({ inks, x, y, scale, turns, cutaway, glowing = null, spares = 0, claims }: GearMachineProps) {
  const hung = SPARES.slice(0, spares);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const shown = Math.round(turns);
  const reading = (g: GearState) => ((shown % g.cycle) + g.cycle) % g.cycle;
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        <linearGradient id={`${uid}brass`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={inks.brass[0]} />
          <stop offset="0.42" stopColor={inks.brass[1]} />
          <stop offset="0.7" stopColor={inks.brass[2]} />
          <stop offset="1" stopColor={inks.brass[1]} />
        </linearGradient>
        <radialGradient id={`${uid}sheen`} cx="0.3" cy="0.25" r="0.6">
          <stop offset="0" stopColor="#fff8dc" stopOpacity={0.85} />
          <stop offset="1" stopColor="#fff8dc" stopOpacity={0} />
        </radialGradient>
      </defs>
      <Cabinet inks={inks} uid={uid} cutaway={cutaway} />
      {GEARS.map((g, i) => (
        <Gear key={g.cycle} inks={inks} gear={g} angle={angleAt(g, turns)} uid={`${uid}g${i}`} brass={`url(#${uid}brass)`} sheen={`url(#${uid}sheen)`} glowing={glowing === g.cycle} />
      ))}
      <Crank inks={inks} gear={GEARS[0]} angle={angleAt(GEARS[0], turns)} />
      {spares > 0 && <SpareBracket inks={inks} />}
      {hung.map((g, i) => (
        <Gear key={g.cycle} inks={inks} gear={g} angle={angleAt(g, turns)} uid={`${uid}s${i}`} brass={`url(#${uid}brass)`} sheen={`url(#${uid}sheen)`} glowing={glowing === g.cycle} />
      ))}
      {[...GEARS, ...hung].map((g) => (
        <Pointer key={g.cycle} inks={inks} gear={g} reading={reading(g)} glowing={glowing === g.cycle} claim={claims?.[g.cycle]} />
      ))}
      <Counter inks={inks} turns={shown} />
      <Glass inks={inks} />
    </g>
  );
}

/* ---------- The cabinet ---------- */

const CABINET = { left: -540, right: 470, top: -330, bottom: 300 };

function cabinetPath() {
  const { left, right, top, bottom } = CABINET;
  const mid = (left + right) / 2;
  return `M${left} ${bottom}V${top + 90}Q${left} ${top} ${mid} ${top - 40}Q${right} ${top} ${right} ${top + 90}V${bottom}Z`;
}

function Cabinet({ inks, uid, cutaway }: { inks: Inks; uid: string; cutaway: number }) {
  const { left, right, bottom } = CABINET;
  return (
    <g>
      <path d={cabinetPath()} fill="#2a1712" stroke={inks.ink} strokeWidth={6} />
      {/* The back plate, engraved with a faint grid of numerals. */}
      <clipPath id={`${uid}back`}>
        <path d={cabinetPath()} transform="translate(0 6) scale(0.96)" />
      </clipPath>
      <g clipPath={`url(#${uid}back)`}>
        <rect x={left} y={CABINET.top - 60} width={right - left} height={bottom - CABINET.top + 60} fill="#3b2419" />
        <path d={backEngraving()} stroke={inks.goldShade} strokeWidth={1.6} fill="none" opacity={0.45} />
      </g>
      {/* The front panel that the cutaway lifts away. */}
      {cutaway < 1 && (
        <g opacity={1 - cutaway}>
          <path d={cabinetPath()} fill="#5b2e1c" transform="translate(0 6) scale(0.96)" />
          <path d={cabinetPath()} fill="none" stroke={inks.gold} strokeWidth={4} transform="translate(0 6) scale(0.9)" />
        </g>
      )}
      {/* The plinth and its feet. */}
      <rect x={left - 30} y={bottom - 4} width={right - left + 60} height={54} rx={6} fill="#4a2a1b" stroke={inks.ink} strokeWidth={6} />
      <path d={`M${left - 22} ${bottom + 12}H${right + 22}`} stroke={inks.gold} strokeWidth={4} />
      {[left + 10, right - 10].map((fx) => (
        <path key={fx} d={`M${fx - 34} ${bottom + 50}h68l-10 26h-48Z`} fill={inks.gold} stroke={inks.ink} strokeWidth={5} />
      ))}
    </g>
  );
}

function backEngraving() {
  let d = "";
  for (let r = 60; r < 640; r += 46) d += circlePath(-262, 34, r);
  return d;
}

function Glass({ inks }: { inks: Inks }) {
  const { left, right, top, bottom } = CABINET;
  return (
    <g>
      <path d={cabinetPath()} fill={inks.glass} transform="translate(0 6) scale(0.96)" />
      <path d={`M${left + 80} ${bottom - 20}L${left + 260} ${top + 10}L${left + 320} ${top + 10}L${left + 140} ${bottom - 20}Z`} fill="#ffffff" opacity={0.12} />
      <path d={`M${left + 360} ${bottom - 20}L${left + 540} ${top + 10}L${left + 570} ${top + 10}L${left + 390} ${bottom - 20}Z`} fill="#ffffff" opacity={0.09} />
      <path d={cabinetPath()} fill="none" stroke={inks.gold} strokeWidth={12} transform="translate(0 6) scale(0.96)" />
      <path d={cabinetPath()} fill="none" stroke={inks.ink} strokeWidth={3} transform="translate(0 6) scale(0.96)" />
      <path d={glint(right - 120, top + 70, 26)} fill="#fffbe8" opacity={0.9} />
    </g>
  );
}

/* ---------- Gears ---------- */

function Gear({ inks, gear, angle, uid, brass, sheen, glowing }: { inks: Inks; gear: GearState; angle: number; uid: string; brass: string; sheen: string; glowing: boolean }) {
  const r = pitchRadius(gear.spec);
  const root = r - 1.25 * gear.spec.module;
  const bandOuter = root - 6;
  const bandInner = root - Math.max(30, r * 0.22);
  const hub = Math.max(22, r * 0.2);
  const outline = gearOutline(gear.spec);
  const windows = spokeWindows(hub + 12, bandInner - 6, gear.spokes, Math.max(14, r * 0.1));
  const body = `${outline}${windows}`;
  const rotate = `rotate(${deg(angle).toFixed(2)})`;
  const { x, y } = gear.centre;
  const numerals = Array.from({ length: gear.cycle }, (_, j) => {
    // Numeral j sits where the pointer will find it after j turns.
    const local = -Math.PI / 2 - gear.rest - gear.direction * j * ((Math.PI * 2) / gear.cycle);
    const p = polar((bandOuter + bandInner) / 2, local);
    return { j, p, turn: deg(local) + 90 };
  });
  return (
    <g transform={`translate(${x} ${y})`}>
      <clipPath id={uid}>
        <path d={body} transform={rotate} clipRule="evenodd" />
      </clipPath>
      {/* A soft shadow on the back plate. */}
      <path d={body} transform={`translate(10 14) ${rotate}`} fill="#000000" opacity={0.35} fillRule="evenodd" />
      <g clipPath={`url(#${uid})`}>
        <rect x={-r - 20} y={-r - 20} width={2 * r + 40} height={2 * r + 40} fill={brass} />
        <ellipse cx={-r * 0.3} cy={-r * 0.35} rx={r * 0.9} ry={r * 0.5} fill={sheen} />
        {glowing && <rect x={-r - 20} y={-r - 20} width={2 * r + 40} height={2 * r + 40} fill={inks.red} opacity={0.55} />}
      </g>
      <g transform={rotate}>
        <path d={body} fill="none" stroke={inks.ink} strokeWidth={3.4} fillRule="evenodd" />
        <circle r={bandOuter} fill="none" stroke={inks.brass[2]} strokeWidth={2} />
        <circle r={bandInner} fill="none" stroke={inks.brass[2]} strokeWidth={2} />
        {numerals.map(({ j, p, turn }) => (
          <text
            key={j}
            x={p.x}
            y={p.y}
            transform={`rotate(${turn.toFixed(2)} ${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily={FONT_STACKS.banner}
            fontSize={Math.min(30, (bandOuter - bandInner) * 0.8)}
            fill={inks.brass[2]}
          >
            {j}
          </text>
        ))}
        <circle r={hub} fill={inks.brass[1]} stroke={inks.ink} strokeWidth={3} />
        <circle r={hub * 0.45} fill={inks.brass[2]} stroke={inks.ink} strokeWidth={2.4} />
        <path d={`M${-hub * 0.3} 0H${hub * 0.3}`} stroke={inks.ink} strokeWidth={2} />
      </g>
      <circle r={hub * 0.18} cx={-hub * 0.3} cy={-hub * 0.3} fill="#fffbe8" opacity={0.8} />
    </g>
  );
}

function Crank({ inks, gear, angle }: { inks: Inks; gear: GearState; angle: number }) {
  const arm = pitchRadius(gear.spec) * 0.52;
  const handle = polar(arm, angle + Math.PI / 4);
  const { x, y } = gear.centre;
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d={`M0 0L${handle.x.toFixed(1)} ${handle.y.toFixed(1)}`} stroke={inks.ink} strokeWidth={22} strokeLinecap="round" />
      <path d={`M0 0L${handle.x.toFixed(1)} ${handle.y.toFixed(1)}`} stroke={inks.brass[1]} strokeWidth={14} strokeLinecap="round" />
      <circle cx={handle.x} cy={handle.y} r={22} fill="#5b2e1c" stroke={inks.ink} strokeWidth={4} />
      <circle cx={handle.x - 6} cy={handle.y - 6} r={6} fill="#ffffff" opacity={0.3} />
      <circle r={16} fill={inks.brass[0]} stroke={inks.ink} strokeWidth={3} />
    </g>
  );
}

function Pointer({ inks, gear, reading, glowing, claim }: { inks: Inks; gear: GearState; reading: number; glowing: boolean; claim?: number }) {
  const r = pitchRadius(gear.spec);
  const tipY = gear.centre.y - r + 1.25 * gear.spec.module + 4;
  const plateY = gear.centre.y - r - 44;
  const cx = gear.centre.x;
  return (
    <g>
      <path d={`M${cx} ${tipY}l-13 -26h26Z`} fill={inks.red} stroke={inks.ink} strokeWidth={3} />
      <rect x={cx - 34} y={plateY - 30} width={68} height={52} rx={8} fill={glowing ? inks.red : "#fbf0d4"} stroke={inks.ink} strokeWidth={4} />
      <text x={cx} y={plateY + 9} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={38} fill={glowing ? "#fff4dc" : inks.ink}>
        {reading}
      </text>
      <text x={cx} y={plateY - 40} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={24} fill="#f3e6c8">
        {`÷ ${gear.cycle}`}
      </text>
      {claim !== undefined && <ClaimTag inks={inks} x={cx + 52} y={plateY - 4} claim={claim} matches={claim === reading} />}
    </g>
  );
}

/** What the audience said this gear reads: a luggage tag hung beside the pointer. */
function ClaimTag({ inks, x, y, claim, matches }: { inks: Inks; x: number; y: number; claim: number; matches: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0l14 -20h46v40h-46Z" fill={matches ? inks.good : "#fbf0d4"} stroke={inks.ink} strokeWidth={3} />
      <circle cx={12} cy={0} r={4} fill={inks.ink} />
      <text x={38} y={1} textAnchor="middle" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={26} fill={matches ? "#fff8e4" : inks.ink}>
        {claim}
      </text>
    </g>
  );
}

/** The brass bracket the spare gears hang on, with its own engraved name. */
function SpareBracket({ inks }: { inks: Inks }) {
  const [a, b] = SPARES;
  const left = a.centre.x - 150;
  const right = b.centre.x + 160;
  return (
    <g>
      <path d={`M${CABINET.right - 10} ${a.centre.y - 40}H${left + 20}`} stroke={inks.ink} strokeWidth={30} strokeLinecap="round" />
      <path d={`M${CABINET.right - 10} ${a.centre.y - 40}H${left + 20}`} stroke={inks.brass[2]} strokeWidth={20} strokeLinecap="round" />
      <rect x={left} y={a.centre.y - 170} width={right - left} height={330} rx={40} fill="#2a1712" stroke={inks.ink} strokeWidth={6} />
      <rect x={left + 10} y={a.centre.y - 160} width={right - left - 20} height={310} rx={32} fill="none" stroke={inks.gold} strokeWidth={4} />
      <text x={(left + right) / 2} y={a.centre.y + 196} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={28} fill="#f3e6c8">
        the spare gears
      </text>
    </g>
  );
}

function Counter({ inks, turns }: { inks: Inks; turns: number }) {
  const digits = String(Math.max(0, turns)).padStart(3, "0").split("");
  // On the plinth's front, where the turns can be read from the stalls.
  const x0 = -110;
  const y0 = CABINET.bottom + 30;
  return (
    <g>
      <rect x={x0 - 20} y={y0 - 44} width={240} height={74} rx={12} fill="#2a1712" stroke={inks.gold} strokeWidth={4} />
      {digits.map((d, i) => (
        <g key={i}>
          <rect x={x0 + i * 68} y={y0 - 36} width={56} height={58} rx={4} fill="#fbf0d4" stroke={inks.ink} strokeWidth={3} />
          <text x={x0 + i * 68 + 28} y={y0 + 8} textAnchor="middle" fontFamily={FONT_STACKS.banner} fontSize={42} fill={inks.ink}>
            {d}
          </text>
        </g>
      ))}
      <text x={x0 - 40} y={y0 + 2} textAnchor="end" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={28} fill="#f3e6c8">
        turns of the crank
      </text>
    </g>
  );
}
