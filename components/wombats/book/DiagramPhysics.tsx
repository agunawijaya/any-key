import type { ReactNode } from "react";
import type { Diagram as DiagramData } from "@/lib/wombats/types";
import { Dot, Ink, PIGMENT, Shine, Wash, type Pigment } from "../art/ink";
import { Arrow, DIAGRAM_H, DIAGRAM_W, Label, clamp, r1, type Ctx, type Pt } from "./DiagramKit";
import styles from "./Book.module.css";

/*
 * Circuits and forces: the physics diagrams. A circuit is drawn with the
 * symbols a textbook uses, wire by wire; a force diagram puts the body on its
 * ground or slope and draws each force from its middle, long or short as the
 * force is big or small.
 */

type CircuitData = Extract<DiagramData, { kind: "circuit" }>;
type ForcesData = Extract<DiagramData, { kind: "forces" }>;
type Part = CircuitData["parts"][number];

/* ---------- Circuit symbols, each drawn along a horizontal wire through (0, 0), 64 long ---------- */

const PART_HALF = 32;

function Resistor() {
  return (
    <>
      <Ink d="M-32 0h7l3.5 -8l7 16l7 -16l7 16l7 -16l7 16l3.5 -8h7" width={1.9} />
    </>
  );
}

function Lamp() {
  return (
    <>
      <circle r={22} fill={PIGMENT.lemon} fillOpacity={0.28} />
      <Wash color="lemon" opacity={0.85} d="M-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0z" shift={0} />
      <Ink d="M-32 0h18M14 0h18M-14 0a14 14 0 1 0 28 0a14 14 0 1 0 -28 0M-9.9 -9.9l19.8 19.8M9.9 -9.9l-19.8 19.8" width={1.9} />
    </>
  );
}

function Heater() {
  return (
    <>
      <Wash color="orange" opacity={0.7} d="M-24 -10h48v20h-48z" shift={0.6} />
      <Ink d="M-32 0h8M24 0h8M-24 -10h48v20h-48zM-12 -10v20M0 -10v20M12 -10v20" width={1.9} />
    </>
  );
}

function Meter({ letter }: { letter: string }) {
  return (
    <>
      <Wash color="white" opacity={0.95} d="M-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0z" shift={0} />
      <Ink d="M-15 0a15 15 0 1 0 30 0a15 15 0 1 0 -30 0" width={1.9} />
      <text x={0} y={6.5} textAnchor="middle" fontSize={19} className={styles.diagramText} fontWeight={700}>
        {letter}
      </text>
    </>
  );
}

/** A battery of two cells across a vertical wire: long thin plate for the + side, short thick plate for the −. */
function Battery({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <Ink d="M-18 -13h36M-18 5h36" width={2} />
      <Ink d="M-9 -5h18M-9 13h18" width={5} />
      <Ink d="M-26 -22h7M-22.5 -25.5v7" width={1.4} />
    </g>
  );
}

const PART_SYMBOL: Record<Part["kind"], () => ReactNode> = { resistor: Resistor, lamp: Lamp, heater: Heater };

function Placed({ at, vertical = false, children }: { at: Pt; vertical?: boolean; children: ReactNode }) {
  return <g transform={`translate(${at[0]} ${at[1]})${vertical ? " rotate(90)" : ""}`}>{children}</g>;
}

/** The stretches of a straight wire from `from` to `to` left after cutting a gap round each part's centre. */
function gapped(from: number, to: number, gaps: number[], half: number): [number, number][] {
  const runs: [number, number][] = [];
  let start = from;
  for (const g of [...gaps].sort((a, b) => a - b)) {
    runs.push([start, g - half]);
    start = g + half;
  }
  runs.push([start, to]);
  return runs;
}

const wireRow = (y: number, x1: number, x2: number, gaps: number[], half = PART_HALF) => gapped(x1, x2, gaps, half).map(([a, b]) => `M${a} ${y}H${b}`).join("");

const wireColumn = (x: number, y1: number, y2: number, gaps: number[], half = PART_HALF) => gapped(y1, y2, gaps, half).map(([a, b]) => `M${x} ${a}V${b}`).join("");

export function Circuit({ d, ctx }: { d: CircuitData; ctx: Ctx }) {
  return d.layout === "series" ? <SeriesCircuit d={d} ctx={ctx} /> : <ParallelCircuit d={d} ctx={ctx} />;
}

function SeriesCircuit({ d, ctx }: { d: CircuitData; ctx: Ctx }) {
  const left = 110;
  const right = 440;
  const top = 84;
  const bottom = 204;
  const mid = (top + bottom) / 2;
  const n = Math.max(d.parts.length, 1);
  const xs = d.parts.map((_, i) => left + ((right - left) * (i + 1)) / (n + 1));
  const ammeter = d.meter?.kind === "ammeter";
  const voltmeter = d.meter?.kind === "voltmeter" && xs.length > 0;
  const meterX = (left + right) / 2;
  // The voltmeter reads across the part the question asks about, the first unless it says otherwise.
  const vx = xs[clamp(Math.round(d.meter?.across ?? 0), 0, Math.max(xs.length - 1, 0))];
  const vTop = 40;
  const lead = 40;
  return (
    <>
      <Ink d={wireRow(top, left, right, xs) + wireRow(bottom, left, right, ammeter ? [meterX] : [], 15) + wireColumn(right, top, bottom, []) + wireColumn(left, top, bottom, [mid], 12)} width={1.9} />
      <Battery x={left} y={mid} />
      <Label x={left - 32} y={mid + 7} text={d.battery.label} ctx={ctx} refId={d.battery.ref} anchor="end" size={19} />
      {d.parts.map((p, i) => {
        const Symbol = PART_SYMBOL[p.kind];
        return (
          <g key={i}>
            <Placed at={[xs[i], top]}>
              <Symbol />
            </Placed>
            <Label x={xs[i]} y={top + 42} text={p.label} ctx={ctx} refId={p.ref} size={18} />
          </g>
        );
      })}
      {ammeter && d.meter && (
        <>
          <Placed at={[meterX, bottom]}>
            <Meter letter="A" />
          </Placed>
          <Label x={meterX} y={bottom + 37} text={d.meter.label} ctx={ctx} refId={d.meter.ref} size={18} />
        </>
      )}
      {voltmeter && d.meter && (
        <>
          {/* The voltmeter reads across the first part: two leads up and over it. */}
          <Ink d={`M${vx - lead} ${top}V${vTop}H${vx - 15}M${vx + 15} ${vTop}H${vx + lead}V${top}`} width={1.7} />
          <Dot x={vx - lead} y={top} r={3.4} />
          <Dot x={vx + lead} y={top} r={3.4} />
          <Placed at={[vx, vTop]}>
            <Meter letter="V" />
          </Placed>
          <Label x={vx + lead + 10} y={vTop + 6} text={d.meter.label} ctx={ctx} refId={d.meter.ref} anchor="start" size={18} />
        </>
      )}
      <CurrentArrow x={(left + (xs[0] ?? right)) / 2 - 2} y={top} />
    </>
  );
}

function ParallelCircuit({ d, ctx }: { d: CircuitData; ctx: Ctx }) {
  const left = 108;
  const top = 56;
  const bottom = 206;
  const mid = (top + bottom) / 2;
  const n = Math.max(d.parts.length, 1);
  const voltmeter = d.meter?.kind === "voltmeter";
  const ammeter = d.meter?.kind === "ammeter";
  const first = n >= 3 ? 210 : 236;
  const gap = n >= 3 ? 96 : 130;
  const xs = d.parts.map((_, i) => first + i * gap);
  const last = xs[xs.length - 1] ?? first;
  const vx = last + 96;
  const railEnd = voltmeter ? vx : last;
  const meterX = (left + first) / 2;
  return (
    <>
      <Ink d={wireRow(top, left, railEnd, ammeter ? [meterX] : [], 15) + wireRow(bottom, left, railEnd, []) + wireColumn(left, top, bottom, [mid], 12) + xs.map((x) => wireColumn(x, top, bottom, [mid])).join("") + (voltmeter ? wireColumn(vx, top, bottom, [mid], 15) : "")} width={1.9} />
      <Battery x={left} y={mid} />
      <Label x={left - 32} y={mid + 7} text={d.battery.label} ctx={ctx} refId={d.battery.ref} anchor="end" size={19} />
      {/* Junction dots where a rung leaves the rails; the far corner needs none. */}
      {xs.flatMap((x) => (x === railEnd ? [] : [<Dot key={`t${x}`} x={x} y={top} r={3.4} />, <Dot key={`b${x}`} x={x} y={bottom} r={3.4} />]))}
      {d.parts.map((p, i) => {
        const Symbol = PART_SYMBOL[p.kind];
        return (
          <g key={i}>
            <Placed at={[xs[i], mid]} vertical>
              <Symbol />
            </Placed>
            <Label x={xs[i] + (p.kind === "lamp" ? 22 : 18)} y={mid + 7} text={p.label} ctx={ctx} refId={p.ref} anchor="start" size={18} halo />
          </g>
        );
      })}
      {ammeter && d.meter && (
        <>
          <Placed at={[meterX, top]}>
            <Meter letter="A" />
          </Placed>
          <Label x={meterX} y={top - 24} text={d.meter.label} ctx={ctx} refId={d.meter.ref} size={18} />
        </>
      )}
      {voltmeter && d.meter && (
        <>
          <Placed at={[vx, mid]}>
            <Meter letter="V" />
          </Placed>
          <Label x={vx} y={top - 14} text={d.meter.label} ctx={ctx} refId={d.meter.ref} size={18} />
        </>
      )}
      {!ammeter && <CurrentArrow x={(left + first) / 2} y={top} />}
    </>
  );
}

/** The little arrowhead on a wire showing which way the current goes round, from the + plate. */
function CurrentArrow({ x, y }: { x: number; y: number }) {
  return <Ink d={`M${x - 5} ${y - 6}l7 6l-7 6`} width={1.6} />;
}

/* ---------- Forces ---------- */

const FORCE_COLOURS: Pigment[] = ["red", "blue", "green", "violet", "sienna", "teal"];

/** How tall each body stands from its contact point to its centre, and how wide it is. */
const BODY_SIZE: Record<ForcesData["body"], { w: number; h: number }> = {
  block: { w: 76, h: 46 },
  crate: { w: 70, h: 56 },
  sled: { w: 92, h: 36 },
  car: { w: 104, h: 44 },
  ball: { w: 50, h: 50 },
  load: { w: 64, h: 50 },
  rider: { w: 40, h: 112 },
};

const rad = (deg: number) => (deg * Math.PI) / 180;
const dir = (deg: number): Pt => [Math.cos(rad(deg)), -Math.sin(rad(deg))];

/**
 * Where to stand the body and its slope. The body's centre sits near the
 * middle of the page whatever the slope, so its arrows have room every way;
 * the arrows that point down simply cross the ground, as in any textbook.
 */
function layoutForces(d: ForcesData) {
  const size = BODY_SIZE[d.body];
  const slope = d.body === "load" ? 0 : clamp(d.slope ?? 0, 0, 70);
  if (d.body === "load") return { slope: 0, centre: [250, 140] as Pt, ground: 0, vertex: null as Pt | null, size };
  if (d.body === "rider") {
    // The lift's floor sits low so the person standing on the scale has room above for the arrows.
    const ground = 206;
    return { slope: 0, centre: [250, ground - 10 - size.h / 2] as Pt, ground, vertex: null as Pt | null, size };
  }
  if (slope < 0.5) {
    const ground = 156;
    return { slope: 0, centre: [250, ground - size.h / 2] as Pt, ground, vertex: null as Pt | null, size };
  }
  const s = rad(slope);
  const centre: Pt = [260, 116];
  const contact: Pt = [centre[0] + Math.sin(s) * (size.h / 2), centre[1] + Math.cos(s) * (size.h / 2)];
  // The ground runs under the slope's foot; a gentle slope lifts the ground so its foot stays on the page.
  const ground = Math.min(226, contact[1] + (contact[0] - 44) * Math.tan(s));
  const vertex: Pt = [contact[0] - (ground - contact[1]) / Math.tan(s), ground];
  return { slope, centre, ground, vertex, size };
}

export function Forces({ d, ctx }: { d: ForcesData; ctx: Ctx }) {
  const { slope, centre, ground, vertex, size } = layoutForces(d);
  const biggest = Math.max(...d.forces.map((f) => Math.abs(f.size)), 1e-9);
  const wanted = d.forces.map((f) => Math.max(34, (Math.abs(f.size) / biggest) * 96));
  // Shrink every arrow by the same share if any would run off the page, so their proportions stay true.
  const fit = Math.min(
    1,
    ...d.forces.map((f, i) => {
      const [ux, uy] = dir(f.direction);
      const room = Math.min(ux > 0.01 ? (DIAGRAM_W - 90 - centre[0]) / ux : ux < -0.01 ? (90 - centre[0]) / ux : Infinity, uy > 0.01 ? (DIAGRAM_H - 10 - centre[1]) / uy : uy < -0.01 ? (10 - centre[1]) / uy : Infinity);
      return room / wanted[i];
    }),
  );
  // Every arrow clears the body's edge by a little, so even the smallest force shows its shaft.
  const clearOf = Math.max(size.w, size.h) / 2 + 16;
  const lengths = wanted.map((w) => Math.max(clearOf, w * fit));
  const underground = ([x, y]: Pt) => (d.body === "load" ? false : vertex ? y > vertex[1] - (x - vertex[0]) * Math.tan(rad(slope)) - 14 : y > ground - 14);
  // The lines a force's label must keep off: every arrow, the slope's face and the ground.
  const arrowPoints: Pt[][] = d.forces.map((f, i) => {
    const [ux, uy] = dir(f.direction);
    return Array.from({ length: Math.ceil(lengths[i] / 8) + 1 }, (_, k): Pt => [centre[0] + ux * k * 8, centre[1] + uy * k * 8]);
  });
  const surface: Pt[] =
    d.body === "load"
      ? []
      : Array.from({ length: 60 }, (_, k): Pt => {
          const x = 20 + k * 8;
          return [x, vertex ? Math.min(ground, vertex[1] - (x - vertex[0]) * Math.tan(rad(slope))) : ground];
        }).concat(vertex ? Array.from({ length: 60 }, (_, k): Pt => [20 + k * 8, ground]) : []);
  const placedText: Pt[] = [];
  const labels = d.forces.map((f, i) => {
    const [ux, uy] = dir(f.direction);
    const tip: Pt = [centre[0] + ux * lengths[i], centre[1] + uy * lengths[i]];
    const width = f.label.length * 9;
    // An upright arrow is labelled beside its head, a slanting one just past it; failing that, either side of its head.
    const upright = Math.abs(ux) < 0.3;
    const preferred = {
      x: upright ? tip[0] + 12 : tip[0] + ux * 12,
      y: upright ? tip[1] + (uy < 0 ? 12 : 2) : tip[1] + uy * 14 + 6,
      anchor: (upright || ux > 0.3 ? "start" : "end") as "start" | "end",
    };
    const choices = [
      preferred,
      { x: tip[0] - 12, y: preferred.y, anchor: "end" as const },
      { x: tip[0] + 12, y: tip[1] - 12, anchor: "start" as const },
      { x: tip[0] - 12, y: tip[1] - 12, anchor: "end" as const },
      { x: tip[0] + 12, y: tip[1] + 22, anchor: "start" as const },
      { x: tip[0] - 12, y: tip[1] + 22, anchor: "end" as const },
    ];
    const others = [...arrowPoints.filter((_, j) => j !== i).flat(), ...surface, ...placedText];
    const score = (c: (typeof choices)[number]) => {
      const left = c.anchor === "start" ? c.x : c.x - width;
      const span = [0, 0.25, 0.5, 0.75, 1].map((t): Pt => [left + width * t, c.y - 6]);
      const room = Math.min(40, ...span.flatMap((p) => others.map((o) => Math.hypot(p[0] - o[0], p[1] - o[1]))));
      const offPage = left < 4 || left + width > DIAGRAM_W - 4 || c.y < 16 || c.y > DIAGRAM_H - 4;
      return room - (offPage ? 100 : 0);
    };
    const best = choices.reduce((a, b) => (score(b) > score(a) + 3 ? b : a));
    const left = best.anchor === "start" ? best.x : best.x - width;
    placedText.push(...[0, 0.5, 1].map((t): Pt => [left + width * t, best.y - 6]));
    return { ...best, width };
  });
  // Everything the motion arrow must keep clear of: points along each force arrow and across each label.
  const obstacles: Pt[] = d.forces.flatMap((f, i) => {
    const [ux, uy] = dir(f.direction);
    const along = Array.from({ length: Math.ceil(lengths[i] / 10) + 1 }, (_, k): Pt => [centre[0] + ux * k * 10, centre[1] + uy * k * 10]);
    const l = labels[i];
    const start = l.anchor === "start" ? l.x : l.x - l.width;
    const across = [0, 0.5, 1].map((t): Pt => [start + l.width * t, l.y - 6]);
    return [...along, ...across];
  });

  return (
    <>
      {vertex ? <Slope vertex={vertex} slope={slope} ground={ground} label={d.slopeLabel ?? `${Math.round(slope)}°`} ctx={ctx} /> : d.body !== "load" && d.body !== "rider" && <Flat ground={ground} />}
      {d.body === "load" && <Hanger centre={centre} size={size} />}
      {d.body === "rider" && <LiftCabin centre={centre} ground={ground} />}
      <g transform={`rotate(${-slope} ${centre[0]} ${centre[1]})`}>
        <Body kind={d.body} at={centre} />
      </g>
      {d.motion && <Motion centre={centre} direction={d.motion.direction} obstacles={obstacles} underground={underground} label={d.motion.label} refId={d.motion.ref} ctx={ctx} reach={Math.max(size.w, size.h) / 2} />}
      {d.forces.map((f, i) => {
        const [ux, uy] = dir(f.direction);
        const tip: Pt = [centre[0] + ux * lengths[i], centre[1] + uy * lengths[i]];
        return <Arrow key={i} from={centre} to={tip} color={FORCE_COLOURS[i % FORCE_COLOURS.length]} width={2.8} head={11} />;
      })}
      <circle cx={centre[0]} cy={centre[1]} r={4} fill={PIGMENT.ink} />
      {d.angle && d.forces[d.angle.force] && <ForceAngle centre={centre} from={slope} to={d.forces[d.angle.force].direction} mark={d.angle} ctx={ctx} />}
      {labels.map((l, i) => (
        <Label key={i} x={l.x} y={l.y} text={d.forces[i].label} ctx={ctx} refId={d.forces[i].ref} anchor={l.anchor} size={18} halo />
      ))}
    </>
  );
}

function Flat({ ground }: { ground: number }) {
  let hatch = "";
  for (let x = 90; x < 420; x += 14) hatch += `M${x} ${ground + 2}l-9 10`;
  return (
    <>
      <Wash color="stone" opacity={0.4} pool={false} shift={0} d={`M80 ${ground}H420v14H80z`} />
      <Ink d={`M76 ${ground}c90-1 200 1 348 0`} width={1.9} />
      <Ink d={hatch} width={1} strokeOpacity={0.45} />
    </>
  );
}

function Slope({ vertex, slope, ground, label, ctx }: { vertex: Pt; slope: number; ground: number; label: string; ctx: Ctx }) {
  const s = rad(slope);
  // The far end of the slope: as far right as the page allows, or as high as it can go.
  const run = Math.min(DIAGRAM_W - 40 - vertex[0], (ground - 20) / Math.tan(s));
  const top: Pt = [vertex[0] + run, ground - run * Math.tan(s)];
  const wedge = `M${vertex[0]} ${ground}L${r1(top[0])} ${r1(top[1])}V${ground}Z`;
  const arcR = 52;
  const end: Pt = [vertex[0] + arcR * Math.cos(s), ground - arcR * Math.sin(s)];
  const labelAngle = s / 2;
  const labelR = arcR + 14 + (slope < 20 ? 10 : 0);
  let hatch = "";
  for (let x = vertex[0] + 8; x < top[0] + 20; x += 14) hatch += `M${x} ${ground + 2}l-9 10`;
  return (
    <>
      <Wash color="stone" opacity={0.6} d={wedge} />
      <Wash color="sap" opacity={0.35} pool={false} shift={0} d={`M${vertex[0]} ${ground}L${r1(top[0])} ${r1(top[1])}l0 9L${vertex[0] + 12} ${ground}Z`} />
      <Ink d={wedge} width={1.9} />
      <Ink d={`M${vertex[0] - 24} ${ground}H${r1(top[0] + 24)}`} width={1.9} />
      <Ink d={hatch} width={1} strokeOpacity={0.45} />
      <Ink d={`M${vertex[0] + arcR} ${ground}A${arcR} ${arcR} 0 0 0 ${r1(end[0])} ${r1(end[1])}`} width={1.5} />
      <Label x={vertex[0] + labelR * Math.cos(labelAngle) + 6} y={ground - labelR * Math.sin(labelAngle) + 6} text={label} ctx={ctx} anchor="start" size={17} halo />
      <Ink d={`M${r1(top[0])} ${ground - 12}h-12v12`} width={1.2} strokeOpacity={0.7} />
    </>
  );
}

/** The cable and the beam a hanging load swings from. */
function Hanger({ centre, size }: { centre: Pt; size: { w: number; h: number } }) {
  const topOfLoad = centre[1] - size.h / 2;
  let hatch = "";
  for (let x = centre[0] - 70; x < centre[0] + 76; x += 12) hatch += `M${x} 8l-6 -7`;
  return (
    <>
      <Wash color="grey" opacity={0.5} pool={false} shift={0} d={`M${centre[0] - 76} 1h152v7h-152z`} />
      <Ink d={`M${centre[0] - 80} 8H${centre[0] + 80}`} width={1.9} />
      <Ink d={hatch} width={1} strokeOpacity={0.45} />
      <Ink d={`M${centre[0]} 8V${topOfLoad - 16}`} width={2.2} strokeOpacity={0.6} />
      <Ink d={`M${centre[0]} ${topOfLoad - 16}v8c0 6 -8 6 -8 0`} width={2} />
      <Ink d={`M${centre[0] - 20} ${topOfLoad}L${centre[0] - 4} ${topOfLoad - 8}M${centre[0] + 20} ${topOfLoad}L${centre[0] - 6} ${topOfLoad - 8}`} width={1.4} />
    </>
  );
}

/** The body itself, drawn round its centre with its contact surface level (the group is turned to the slope). */
function Body({ kind, at }: { kind: ForcesData["body"]; at: Pt }) {
  const [cx, cy] = at;
  const { w, h } = BODY_SIZE[kind];
  const x = cx - w / 2;
  const y = cy - h / 2;
  switch (kind) {
    case "block":
      return (
        <>
          <Wash color="sienna" opacity={0.55} d={`M${x} ${y}h${w}v${h}h${-w}z`} />
          <Ink d={`M${x} ${y}h${w}v${h}h${-w}z`} width={2} />
          <Shine d={`M${x + 6} ${y + 6}h${w * 0.4}`} opacity={0.5} />
        </>
      );
    case "crate":
      return (
        <>
          <Wash color="ochre" opacity={0.8} d={`M${x} ${y}h${w}v${h}h${-w}z`} />
          <Wash color="brown" opacity={0.25} pool={false} shift={0} d={`M${x} ${y}h${w}v8h${-w}zM${x} ${y + h - 8}h${w}v8h${-w}z`} />
          <Ink d={`M${x} ${y}h${w}v${h}h${-w}zM${x} ${y + 8}h${w}M${x} ${y + h - 8}h${w}M${x + 8} ${y + 8}v${h - 16}M${x + w - 8} ${y + 8}v${h - 16}M${x + 8} ${y + h - 8}L${x + w - 8} ${y + 8}`} width={1.7} />
        </>
      );
    case "sled":
      return (
        <>
          <Wash color="red" opacity={0.8} d={`M${x + 8} ${y}h${w - 22}v${h - 14}h${-(w - 22)}z`} />
          <Ink d={`M${x + 8} ${y}h${w - 22}v${h - 14}h${-(w - 22)}z`} width={1.7} />
          <Ink d={`M${x + 18} ${y + h - 14}v10M${x + w - 28} ${y + h - 14}v10`} width={2} />
          <Ink d={`M${x} ${y + h - 4}H${x + w - 12}c8 0 12 -4 12 -10s-4 -8 -8 -6`} width={2.6} />
          <Ink d={`M${x + w - 14} ${y + 4}c10 -2 14 4 12 10`} width={1.2} strokeOpacity={0.7} />
        </>
      );
    case "car":
      return (
        <>
          <Wash color="blue" opacity={0.75} d={`M${x} ${y + h - 10}v-14c0 -4 3 -6 8 -6h14l14 -14h34l14 14h12c5 0 8 3 8 8v12z`} />
          <Wash color="sky" opacity={0.9} pool={false} d={`M${x + 26} ${y + h - 25}l11 -11h14v11zM${x + 56} ${y + h - 25}v-11h12l11 11z`} />
          <Ink d={`M${x} ${y + h - 10}v-14c0 -4 3 -6 8 -6h14l14 -14h34l14 14h12c5 0 8 3 8 8v12zM${x + 26} ${y + h - 25}l11 -11h14v11zM${x + 56} ${y + h - 25}v-11h12l11 11z`} width={1.7} />
          {[x + 22, x + w - 22].map((wx) => (
            <g key={wx}>
              <Wash color="grey" opacity={0.9} d={`M${wx - 10} ${y + h - 10}a10 10 0 1 0 20 0a10 10 0 1 0 -20 0z`} shift={0} />
              <Ink d={`M${wx - 10} ${y + h - 10}a10 10 0 1 0 20 0a10 10 0 1 0 -20 0`} width={1.8} />
              <Dot x={wx} y={y + h - 10} r={2.6} />
            </g>
          ))}
        </>
      );
    case "ball":
      return (
        <>
          <Wash color="red" opacity={0.8} d={`M${cx - 25} ${cy}a25 25 0 1 0 50 0a25 25 0 1 0 -50 0z`} />
          <Ink d={`M${cx - 25} ${cy}a25 25 0 1 0 50 0a25 25 0 1 0 -50 0M${cx - 22} ${cy - 10}c14 8 30 8 44 0`} width={1.8} />
          <Shine d={`M${cx - 14} ${cy - 13}c4 -5 9 -6 13 -6`} />
        </>
      );
    case "rider":
      return <Rider at={at} />;
    case "load":
      return (
        <>
          <Wash color="grey" opacity={0.8} d={`M${x} ${y}h${w}v${h}h${-w}z`} />
          <Wash color="lemon" opacity={0.7} pool={false} shift={0} d={`M${x} ${y + h - 12}h${w}v8h${-w}z`} />
          <Ink d={`M${x} ${y}h${w}v${h}h${-w}zM${x} ${y + h - 12}h${w}M${x} ${y + h - 4}h${w}`} width={1.8} />
          <Ink d={`M${x + 10} ${y + 10}v${h - 28}M${x + w - 10} ${y + 10}v${h - 28}`} width={1.2} strokeOpacity={0.5} />
        </>
      );
  }
}

/**
 * The way the body moves: a broad open arrow beside the body. It tries the
 * diagonals and the sides at two distances and takes the place furthest from
 * every force arrow and label already drawn, so the two kinds of arrow never
 * tangle.
 */
function Motion({ centre, direction, obstacles, underground, label, refId, ctx, reach }: { centre: Pt; direction: number; obstacles: Pt[]; underground: (p: Pt) => boolean; label: string; refId?: string; ctx: Ctx; reach: number }) {
  const [ux, uy] = dir(direction);
  // A long label goes on two lines, broken at the space nearest its middle.
  const lines = wrapInTwo(label);
  // A sideways arrow is labelled above it (below if it points downhill); an upright one, on its outer side.
  const upright = Math.abs(ux) < 0.4;
  const place = (offset: number, distance: number) => {
    const [ox, oy] = dir(direction + offset);
    const mid: Pt = [clamp(centre[0] + ox * distance, 70, DIAGRAM_W - 70), clamp(centre[1] + oy * distance, 30, DIAGRAM_H - 30)];
    const leftOfBody = mid[0] < centre[0];
    // A sideways arrow's label goes above it unless that would leave the page, then below.
    const above = uy <= 0.2 && mid[1] - 22 >= 26;
    const text: Pt = upright ? [mid[0] + (leftOfBody ? -24 : 24), clamp(mid[1] + 6, 24, DIAGRAM_H - 6)] : [mid[0], clamp(mid[1] + (above ? -22 : 32), 24, DIAGRAM_H - 6)];
    const textMiddle: Pt = upright ? [text[0] + (leftOfBody ? -40 : 40), text[1] - 6] : [text[0], text[1] - 6];
    const room = Math.min(...[mid, textMiddle, [text[0] - 30, text[1] - 6] as Pt, [text[0] + 30, text[1] - 6] as Pt].flatMap((p) => obstacles.map((o) => Math.hypot(p[0] - o[0], p[1] - o[1]))));
    // The label must fit on the page: its left end for a label set off to the left, its right end to the right.
    const width = Math.max(...lines.map((l) => l.length)) * 17 * 0.46 + 8;
    const left = upright ? (leftOfBody ? text[0] - width : text[0]) : text[0] - width / 2;
    const offPage = left < 6 || left + width > DIAGRAM_W - 6;
    // A place inside the ground or the slope is a last resort, and one that cuts the label off nearly as bad.
    return { mid, text, leftOfBody, room: (underground(mid) ? room - 1000 : room) - (offPage ? 500 : 0) };
  };
  const choices = [45, -45, 135, -135, 90, -90].flatMap((offset) => [reach + 50, reach + 80].map((distance) => place(offset, distance)));
  const best = choices.reduce((a, b) => (b.room > a.room + 4 ? b : a));
  const shape = "M-28 -5h30v-9l20 14l-20 14v-9h-30z";
  return (
    <>
      <g transform={`translate(${r1(best.mid[0])} ${r1(best.mid[1])}) rotate(${-direction})`}>
        <Wash color="sky" opacity={0.75} d={shape} shift={0.6} />
        <Ink d={shape} width={1.6} />
      </g>
      {lines.map((line, i) => (
        <Label key={i} x={best.text[0]} y={best.text[1] + i * 19 - (lines.length - 1) * 9} text={line} ctx={ctx} refId={refId} anchor={upright ? (best.leftOfBody ? "end" : "start") : "middle"} size={17} halo />
      ))}
    </>
  );
}

/** A label of more than about 18 letters, broken at the space nearest its middle; a shorter one stays whole. */
function wrapInTwo(text: string) {
  if (text.length <= 18) return [text];
  const middle = text.length / 2;
  let at = -1;
  for (let i = 0; i < text.length; i++) if (text[i] === " " && (at < 0 || Math.abs(i - middle) < Math.abs(at - middle))) at = i;
  return at < 0 ? [text] : [text.slice(0, at), text.slice(at + 1)];
}

/** The lift around a rider: walls, a ceiling with its cable, and the floor the scale stands on. */
function LiftCabin({ centre, ground }: { centre: Pt; ground: number }) {
  const [left, right, top] = [centre[0] - 110, centre[0] + 110, 26];
  return (
    <>
      <Wash color="stone" opacity={0.3} pool={false} shift={0} d={`M${left} ${top}H${right}V${ground}H${left}z`} />
      <Wash color="grey" opacity={0.7} d={`M${left - 6} ${ground}h${right - left + 12}v9h${-(right - left + 12)}z`} />
      <Ink d={`M${left} ${ground}V${top}H${right}V${ground}M${left - 6} ${ground}h${right - left + 12}v9h${-(right - left + 12)}z`} width={1.9} />
      <Ink d={`M${centre[0]} ${top}V2M${centre[0] - 5} ${top}v-8h10v8`} width={2} />
      <Ink d={`M${left + 14} ${top + 30}v120M${right - 14} ${top + 30}v120`} width={1} strokeOpacity={0.35} />
    </>
  );
}

/** Someone standing on a bathroom scale, drawn round the centre of the figure (feet on the scale, the scale on the floor). */
function Rider({ at }: { at: Pt }) {
  const [cx, cy] = at;
  const feet = cy + 56;
  const head = cy - 44;
  return (
    <>
      {/* The scale: a flat box with its dial. */}
      <Wash color="white" opacity={0.95} d={`M${cx - 30} ${feet}h60v10h-60z`} />
      <Ink d={`M${cx - 30} ${feet}h60v10h-60zM${cx - 6} ${feet + 5}h12`} width={1.5} />
      {/* The person: legs, a coat, arms down, a head. */}
      <Ink d={`M${cx - 6} ${feet}V${cy + 14}M${cx + 6} ${feet}V${cy + 14}`} width={3.2} />
      <Wash color="teal" d={`M${cx - 15} ${cy + 16}l3 -46h24l3 46z`} />
      <Ink d={`M${cx - 15} ${cy + 16}l3 -46h24l3 46zM${cx - 12} ${cy - 26}l-6 34M${cx + 12} ${cy - 26}l6 34`} width={1.7} />
      <Wash color="skin3" d={`M${cx - 11} ${head}a11 11 0 1 0 22 0a11 11 0 1 0 -22 0z`} shift={0} />
      <Ink d={`M${cx - 11} ${head}a11 11 0 1 0 22 0a11 11 0 1 0 -22 0zM${cx + 3} ${head - 1}h0.1M${cx - 4} ${head + 4}q4 3 8 0`} width={1.6} />
      <Ink d={`M${cx - 11} ${head - 3}q11 -14 22 0`} width={3} stroke={PIGMENT.brown} />
    </>
  );
}

/** The angle a force makes with the ground (or the slope), as an arc from the surface's direction round to the force. */
function ForceAngle({ centre, from, to, mark, ctx }: { centre: Pt; from: number; to: number; mark: { label: string; ref?: string }; ctx: Ctx }) {
  const r = 36;
  const [ax, ay] = dir(from);
  const [bx, by] = dir(to);
  const mid = dir((from + to) / 2);
  const sweep = to > from ? 0 : 1;
  return (
    <>
      <Ink d={`M${centre[0]} ${centre[1]}L${r1(centre[0] + ax * (r + 18))} ${r1(centre[1] + ay * (r + 18))}`} width={1.1} strokeDasharray="4 4" strokeOpacity={0.6} />
      <Ink d={`M${r1(centre[0] + ax * r)} ${r1(centre[1] + ay * r)}A${r} ${r} 0 0 ${sweep} ${r1(centre[0] + bx * r)} ${r1(centre[1] + by * r)}`} width={1.5} />
      <Label x={r1(centre[0] + mid[0] * (r + 16))} y={r1(centre[1] + mid[1] * (r + 16) + 6)} text={mark.label} ctx={ctx} refId={mark.ref} size={16} halo />
    </>
  );
}
