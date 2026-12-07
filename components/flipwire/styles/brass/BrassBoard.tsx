"use client";

/*
 * The Brass Switchboard: a walnut panel with filament lamps, brass levers
 * with porcelain knobs, and frosted glass where the hidden copper wiring
 * waits (layout.ts decides where everything sits for each board shape).
 *
 * Everything that moves is a function of the scene clock, so a frozen
 * moment always draws the same (the lab's hero frames rely on it).
 *
 * A click on a station presses it; a drag from one station to another
 * pencils a guessed wire between them.
 */

import { memo, useId, useMemo, useRef } from "react";
import { useBoardPointer } from "../common/usePointer";
import type { BoardScene, StyleProps } from "../style";
import { clamp01, easeOutBack, flicker, lerp, progress } from "../timeline";
import { Defs, ids, type Ids } from "./Defs";
import { Glass, REVEAL_MS } from "./Glass";
import { CABINET, type Geometry, geometryFor, PANEL, type Point, type Station } from "./layout";
import { type BrassPalette, DAY, NIGHT } from "./palette";
import { Counter, Engraved, Lamp, type LampLook, Lever, NumberPlate, Plate, Screw } from "./Parts";

const FLIP_MS = 190;
/** A ghost's catch: it flickers this long, then its number is cut into the plate. */
const GHOST_FLICKER_MS = 1000;
const GHOST_ENGRAVE_MS = 900;
/** The solve: each lamp flares in turn, this far apart, then the whole circuit glows. */
const SOLVE_STAGGER_MS = 85;
const SOLVE_FLARE_MS = 520;

export function BrassBoard({ scene, time, dark, reducedMotion, inert, onPress, onMark }: StyleProps) {
  const prefix = useId().replace(/:/g, "");
  const id = useMemo(() => ids(`fw${prefix}`), [prefix]);
  const p = dark ? NIGHT : DAY;
  const geo = useMemo(() => geometryFor(scene.circuit), [scene.circuit]);
  const solve = solveTimeline(scene, time, reducedMotion);
  const svgRef = useRef<SVGSVGElement>(null);
  const { draft, hover, down, move, up, cancel } = useBoardPointer(svgRef, (at) => stationAt(geo, at), scene, inert, onPress, onMark);
  const shown = draft ? { ...scene, drafting: draft } : scene;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${PANEL.width} ${PANEL.height}`}
      role="img"
      aria-label={describe(scene)}
      style={{ width: "100%", height: "100%", display: "block", touchAction: inert ? undefined : "none" }}
      preserveAspectRatio="xMidYMid meet"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={cancel}
    >
      <Defs id={id} p={p} />
      <Cabinet id={id} p={p} dark={dark} />
      <Header scene={scene} id={id} p={p} glow={solve.circuit} />
      <Glass scene={shown} geo={geo} time={time} id={id} p={p} dark={dark} reducedMotion={reducedMotion} circuitGlow={solve.circuit} />
      {scene.circuit.switches.map((spec, i) => (
        <StationView key={i} index={i} scene={scene} geo={geo} time={time} id={id} p={p} dark={dark} reducedMotion={reducedMotion} solve={solve} inert={inert} hovered={hover === i} />
      ))}
      {geo.ghostBay !== null && <GhostBay x={geo.ghostBay} />}
    </svg>
  );
}

/** The station under a point: within half a column on a row, or near its centre in a field. */
function stationAt(geo: Geometry, at: Point): number | null {
  // On a row, the glass between lamps and levers is for looking and pencilling, not pressing.
  if (geo.kind === "row" && at.y > geo.glass.y && at.y < geo.glass.y + geo.glass.height) return null;
  let best: number | null = null;
  let bestDistance = Infinity;
  geo.stations.forEach((s, i) => {
    const cx = s.lamp.x;
    const cy = (s.lamp.y + s.plate.y) / 2;
    const reachX = geo.kind === "row" ? 60 : 70 * s.scale + 20;
    const reachY = geo.kind === "row" ? 360 : 150 * s.scale + 20;
    const dx = Math.abs(at.x - cx) / reachX;
    const dy = Math.abs(at.y - cy) / reachY;
    const distance = Math.max(dx, dy);
    if (distance <= 1 && distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  });
  return best;
}

function describe(scene: BoardScene) {
  const lit = scene.circuit.switches.filter((s, i) => !s.ghost && scene.lamps[i]).length;
  const total = scene.circuit.switches.filter((s) => !s.ghost).length;
  return `${scene.title}: ${lit} of ${total} lamps lit, ${scene.presses} presses, ${scene.proven.length} wires drawn`;
}

type SolveTimeline = { flareAt: (i: number) => number; circuit: number };

function solveTimeline(scene: BoardScene, time: number, reducedMotion: boolean): SolveTimeline {
  const at = scene.solvedAt;
  if (at === undefined) return { flareAt: () => 0, circuit: 0 };
  if (reducedMotion) return { flareAt: () => 0, circuit: clamp01((time - at) / 400) };
  const n = scene.circuit.switches.length;
  return {
    flareAt: (i) => {
      const t = progress(time, at + i * SOLVE_STAGGER_MS, SOLVE_FLARE_MS);
      return t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
    },
    circuit: progress(time, at + n * SOLVE_STAGGER_MS, 700),
  };
}

const Cabinet = memo(function Cabinet({ id, p, dark }: { id: Ids; p: BrassPalette; dark: boolean }) {
  const { x, y, width, height, radius } = CABINET;
  return (
    <g>
      <rect x={x + 6} y={y + 18} width={width - 12} height={height} rx={radius} fill={p.shadow} opacity={p.shadowAlpha} filter={`url(#${id.bloom})`} />
      <rect x={x} y={y} width={width} height={height} rx={radius} fill={`url(#${id.frameWood})`} />
      <rect x={x} y={y} width={width} height={height} rx={radius} filter={`url(#${id.grain})`} />
      <rect x={x + 22} y={y + 22} width={width - 44} height={height - 44} rx={radius - 12} fill={`url(#${id.walnut})`} />
      <rect x={x + 22} y={y + 22} width={width - 44} height={height - 44} rx={radius - 12} filter={`url(#${id.grain})`} />
      {/* Bevel: light on the top edge of the inset, shade along the bottom. */}
      <rect x={x + 22} y={y + 22} width={width - 44} height={height - 44} rx={radius - 12} fill="none" stroke="#000" strokeOpacity={0.45} strokeWidth={3} />
      <path d={`M${x + 34} ${y + height - 23}H${x + width - 34}`} stroke="#fff" strokeOpacity={dark ? 0.06 : 0.18} strokeWidth={2} />
      <path d={`M${x + 8} ${y + 4}H${x + width - 8}`} stroke="#fff" strokeOpacity={dark ? 0.08 : 0.25} strokeWidth={2} strokeLinecap="round" />
      {[
        [x + 40, y + 40],
        [x + width - 40, y + 40],
        [x + 40, y + height - 40],
        [x + width - 40, y + height - 40],
      ].map(([cx, cy], k) => (
        <g key={k}>
          <path d={cornerPath(cx, cy, k)} fill={`url(#${id.brass})`} stroke={p.brassEdge} strokeWidth={1.2} />
          <Screw x={cx + (k % 2 ? -8 : 8)} y={cy + (k < 2 ? 8 : -8)} r={5} id={id} p={p} turn={k * 50} />
        </g>
      ))}
    </g>
  );
});

/** An L-shaped brass corner bracket pointing into corner k (0 top-left, 1 top-right, 2 bottom-left, 3 bottom-right). */
function cornerPath(cx: number, cy: number, k: number) {
  const sx = k % 2 ? 1 : -1;
  const sy = k < 2 ? -1 : 1;
  const ox = cx + sx * 20;
  const oy = cy + sy * 20;
  return `M${ox} ${oy}h${-sx * 58}q${sx * 6} ${-sy * 6} 0 ${-sy * 12}h${sx * 38}v${-sy * 38}q${sx * 6} ${-sy * 6} ${sx * 12} 0v${sy * 58}Z`;
}

/** `glow` 0..1: after a solve the nameplate catches the light of every lamp at once. */
function Header({ scene, id, p, glow }: { scene: BoardScene; id: Ids; p: BrassPalette; glow: number }) {
  return (
    <g>
      {glow > 0 && <ellipse cx={800} cy={84} rx={420} ry={110} fill={`url(#${id.glow})`} opacity={glow * 0.85} />}
      <Plate x={540} y={44} width={520} height={78} radius={12} id={id} p={p} />
      {glow > 0 && <rect x={540} y={44} width={520} height={78} rx={12} fill={p.filamentOn} opacity={glow * 0.28} />}
      <Screw x={560} y={83} r={5.5} id={id} p={p} turn={12} />
      <Screw x={1040} y={83} r={5.5} id={id} p={p} turn={-48} />
      <Engraved x={800} y={96} size={44} weight={900} spacing={12} p={p}>
        {scene.title}
      </Engraved>
      <Engraved x={800} y={144} size={15} weight={700} spacing={4} p={{ ...p, engraveInk: p.brass[1], engraveLight: "#000" }}>
        {scene.subtitle}
      </Engraved>
      <Counter x={260} y={86} value={scene.presses} label="PRESSES" id={id} p={p} />
      <Counter x={1340} y={86} value={scene.target} label={scene.targetLabel} id={id} p={p} />
    </g>
  );
}

type StationProps = {
  index: number;
  scene: BoardScene;
  geo: Geometry;
  time: number;
  id: Ids;
  p: BrassPalette;
  dark: boolean;
  reducedMotion: boolean;
  solve: SolveTimeline;
  inert?: boolean;
  hovered: boolean;
};

/** Draws at the station's own scale: field stations are small copies of a switchboard column. */
function Scaled({ station, children }: { station: Station; children: React.ReactNode }) {
  if (station.scale === 1) return <>{children}</>;
  const { x, y } = station.lamp;
  return <g transform={`translate(${x} ${y}) scale(${station.scale}) translate(${-x} ${-y})`}>{children}</g>;
}

function StationView({ index, scene, geo, time, id, p, dark, reducedMotion, solve, inert, hovered }: StationProps) {
  const spec = scene.circuit.switches[index];
  const station = geo.stations[index];
  const lit = scene.lamps[index];
  const flip = reducedMotion ? 1 : progress(time, scene.changedAt[index], FLIP_MS);
  const level = lit ? lerp(0, 1, flip) : lerp(1, 0, flip);
  if (geo.kind === "field" && !spec.ghost) return <FieldKey index={index} station={station} scene={scene} level={level} time={time} id={id} p={p} dark={dark} solve={solve} inert={inert} hovered={hovered} />;
  if (spec.ghost) return <GhostStation index={index} station={station} scene={scene} level={level} time={time} id={id} p={p} dark={dark} reducedMotion={reducedMotion} solve={solve} />;

  const look: LampLook = { level: level + solve.flareAt(index) * 0.6 + solve.circuit * 0.15 };
  const swing = reducedMotion ? flip : easeOutBack(flip);
  const position = lit ? lerp(1, -1, swing) : lerp(-1, 1, swing);
  const pressed = scene.lastPress?.switch === index && time - scene.lastPress.at < 140;
  const focused = scene.cursor === index;
  const suggested = scene.suggested?.includes(index);
  // Station-local offsets, at full scale, from the lamp.
  const leverDy = (station.lever.y - station.lamp.y) / station.scale;
  const plateDy = (station.plate.y - station.lamp.y) / station.scale;
  const { x, y } = station.lamp;
  return (
    <g style={{ cursor: inert ? "default" : "pointer" }} data-switch={spec.label} data-lit={lit ? "1" : "0"}>
      <Scaled station={station}>
        <Lamp x={x} y={y} look={look} id={id} p={p} dark={dark} />
        <g transform={pressed ? `translate(0 2)` : undefined} data-lever={spec.label}>
          <Lever x={x} y={y + leverDy} position={position} id={id} p={p} dark={dark} />
        </g>
        {(focused || suggested || hovered) && (
          <circle cx={x} cy={y + leverDy} r={52} fill="none" stroke={focused ? p.focus : hovered ? p.brass[0] : p.pencil} strokeWidth={focused ? 4 : 2.5} strokeDasharray={focused ? undefined : "6 7"} opacity={0.95} />
        )}
        <NumberPlate x={x} y={y + plateDy} label={spec.label} id={id} p={p} />
      </Scaled>
    </g>
  );
}

/** A field station: the lamp itself is the key, set in a brass rosette; it sinks a little when pressed. */
function FieldKey({ index, station, scene, level, time, id, p, dark, solve, inert, hovered }: { index: number; station: Station; scene: BoardScene; level: number; time: number; id: Ids; p: BrassPalette; dark: boolean; solve: SolveTimeline; inert?: boolean; hovered: boolean }) {
  const spec = scene.circuit.switches[index];
  const { x, y } = station.lever;
  const k = station.scale;
  const pressed = scene.lastPress?.switch === index && time - scene.lastPress.at < 160;
  const focused = scene.cursor === index;
  const suggested = scene.suggested?.includes(index);
  const look: LampLook = { level: level + solve.flareAt(index) * 0.6 + solve.circuit * 0.15 };
  return (
    <g style={{ cursor: inert ? "default" : "pointer" }} data-switch={spec.label} data-lever={spec.label} data-lit={scene.lamps[index] ? "1" : "0"} transform={`translate(${x} ${y}) scale(${k * (pressed ? 0.96 : 1)})`}>
      <circle cy={5} r={60} fill="#000" opacity={dark ? 0.5 : 0.28} />
      <circle r={58} fill={`url(#${id.brassDisc})`} stroke={p.brassEdge} strokeWidth={1.5} />
      <circle r={47} fill="none" stroke={p.brass[3]} strokeOpacity={0.6} strokeWidth={2} />
      <circle r={45} fill={dark ? "#0d0805" : "#2b1a0b"} />
      {[45, 135, 225, 315].map((a) => (
        <Screw key={a} x={Math.cos((a * Math.PI) / 180) * 52} y={Math.sin((a * Math.PI) / 180) * 52} r={3.6} id={id} p={p} turn={a} />
      ))}
      <g transform="translate(0 -20) scale(0.82)">
        <Lamp x={0} y={0} look={look} id={id} p={p} dark={dark} />
      </g>
      {(focused || suggested || hovered) && <circle r={68} fill="none" stroke={focused ? p.focus : hovered ? p.brass[0] : p.pencil} strokeWidth={focused ? 5 : 3} strokeDasharray={focused ? undefined : "7 8"} />}
      <NumberPlate x={0} y={84} label={spec.label} id={id} p={p} />
    </g>
  );
}

function GhostStation({ index, station, scene, level, time, id, p, dark, reducedMotion, solve }: { index: number; station: Station; scene: BoardScene; level: number; time: number; id: Ids; p: BrassPalette; dark: boolean; reducedMotion: boolean; solve: SolveTimeline }) {
  const spec = scene.circuit.switches[index];
  const caughtAt = scene.ghostsFound.get(index);
  const caught = caughtAt !== undefined && time >= caughtAt;
  const since = caught ? time - caughtAt : 0;
  let presence = 0.16;
  let shown = level * 0.25;
  let engraved = 0;
  if (caught) {
    if (reducedMotion) {
      presence = lerp(0.16, 1, clamp01(since / 400));
      shown = level;
      engraved = clamp01(since / 400);
    } else {
      const t = since / GHOST_FLICKER_MS;
      presence = lerp(0.16, 1, clamp01(t * 1.2));
      // Flickering into life, then settling to its real state.
      shown = t < 1 ? flicker(t, index) * (0.4 + 0.6 * t) : level;
      engraved = progress(time, caughtAt + GHOST_FLICKER_MS * 0.8, GHOST_ENGRAVE_MS);
    }
  }
  const look: LampLook = { level: shown + (caught ? solve.flareAt(index) * 0.6 : 0), ghost: true, presence };
  const cutting = engraved > 0 && engraved < 1;
  const { x, y } = station.lamp;
  const leverDy = (station.lever.y - y) / station.scale;
  const plateDy = (station.plate.y - y) / station.scale;
  return (
    <g data-switch={spec.label} data-lit={scene.lamps[index] ? "1" : "0"}>
    <Scaled station={station}>
      <Lamp x={x} y={y} look={look} id={id} p={p} dark={dark} />
      <g opacity={caught ? 1 : 0.55}>
        <NumberPlate x={x} y={y + plateDy} label={spec.label} engraved={engraved} id={id} p={p} />
      </g>
      {cutting && <circle cx={x - 35 + 70 * engraved} cy={y + plateDy} r={10} fill={`url(#${id.spark})`} />}
      {/* No lever for a ghost: a blanking plate where one would be. */}
      <g opacity={caught ? 0.9 : 0.4}>
        <circle cx={x} cy={y + leverDy} r={30} fill={`url(#${id.brassDisc})`} stroke={p.brassEdge} strokeWidth={1.2} />
        <circle cx={x} cy={y + leverDy} r={22} fill="none" stroke={p.brass[3]} strokeOpacity={0.5} />
        <Screw x={x} y={y + leverDy} r={6} id={id} p={p} turn={45} />
      </g>
    </Scaled>
    </g>
  );
}

function GhostBay({ x }: { x: number }) {
  return <path d={`M${x} 126V276M${x} 634V832`} stroke="#000" strokeOpacity={0.28} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" fill="none" />;
}

/** True while something on the board is still moving. */
export function brassAnimating(scene: BoardScene, time: number, dark: boolean, reducedMotion: boolean) {
  if (reducedMotion) return scene.changedAt.some((t) => time - t < 400) || (scene.solvedAt !== undefined && time - scene.solvedAt < 500);
  if (dark && scene.proven.length) return true;
  if (scene.changedAt.some((t) => time - t < FLIP_MS + 60)) return true;
  if (scene.proven.some((w) => time - w.at < REVEAL_MS + 50)) return true;
  for (const at of scene.ghostsFound.values()) if (time - at < GHOST_FLICKER_MS + GHOST_ENGRAVE_MS + 200) return true;
  if (scene.solvedAt !== undefined && time - scene.solvedAt < scene.circuit.switches.length * SOLVE_STAGGER_MS + 1600) return true;
  return false;
}
