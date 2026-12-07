/*
 * Where everything sits on the Brass Switchboard, in the panel's own units
 * (a 1600 × 900 drawing, scaled to the screen).
 *
 * Two arrangements:
 * - a row with hidden wiring is a switchboard: lamps along the top, levers
 *   along the bottom, and the frosted glass between them where the wires run
 *   up from the lever that drives them to the lamp they light;
 * - everything else (grids, rings, honeycombs, free shapes) is a field of
 *   stations, each a small lamp over its lever, set on one large pane of
 *   glass with the wiring behind it.
 */

import { type Circuit, type Layer } from "@/lib/flipwire/circuit";
import { type Cubic, cubicPath } from "../timeline";

export const PANEL = { width: 1600, height: 900 };

export const CABINET = { x: 26, y: 16, width: 1548, height: 868, radius: 30 };

export const ROW = {
  left: 118,
  right: 1482,
  lampY: 196,
  glassTop: 300,
  glassBottom: 590,
  topStudY: 320,
  bottomStudY: 570,
  leverY: 694,
  plateY: 806,
  /** Main and echo wires leave and arrive side by side, this far apart. */
  terminalGap: 11,
};

/** The field below the header, for boards that aren't a switchboard row. */
const FIELD = { x: 96, y: 172, width: 1408, height: 690 };
/**
 * A field station's own drawing, before scaling: a lamp under its dome set in
 * a brass rosette (the whole key is the switch), a number plate below.
 */
const STATION = { lampDy: -20, plateDy: 84, height: 190, width: 130 };

export type Point = { x: number; y: number };
export type Rect = { x: number; y: number; width: number; height: number };

/** Where a station's parts sit. On a row `lever` is the lever's pivot; in a field it is the centre of the key. */
export type Station = { lamp: Point; lever: Point; plate: Point; scale: number };

export type Geometry = {
  kind: "row" | "field";
  glass: Rect;
  stations: Station[];
  /** Brass terminals on the glass. */
  studs: Point[];
  /** A wire's path from the switch that drives it to the lamp it flips. */
  curve(from: number, to: number, layer: Layer): Cubic;
  /** Where a pencilled guess runs, and the dot at its far end. */
  pencil(from: number, to: number): { d: string; end: Point; mid: Point };
  /** Where a pencil line leaves a switch, for one still being drawn. */
  pencilStart(from: number): Point;
  /** True when some wiring is hidden: the glass is frosted until it's proven. */
  frosted: boolean;
  /** Where the ghosts' bay starts, if a row board has ghosts. */
  ghostBay: number | null;
};

const hidden = (c: Circuit) => c.links.some((l) => !l.shown);

export function geometryFor(c: Circuit): Geometry {
  return c.shape === "row" && hidden(c) ? rowGeometry(c) : fieldGeometry(c);
}

function rowGeometry(c: Circuit): Geometry {
  const n = c.switches.length;
  const ghosts = c.switches.filter((s) => s.ghost).length;
  // Ghosts sit in a bay of their own at the right, a little apart from the panel switches.
  const gap = ghosts ? 0.35 : 0;
  const step = (ROW.right - ROW.left) / (n + gap);
  const columns = c.switches.map((s, i) => ROW.left + step * (i + 0.5 + (s.ghost ? gap : 0)));
  const firstGhost = c.switches.findIndex((s) => s.ghost);
  const side = (layer: Layer) => (layer === "main" ? -ROW.terminalGap : ROW.terminalGap);
  return {
    kind: "row",
    glass: { x: 96, y: ROW.glassTop, width: 1408, height: ROW.glassBottom - ROW.glassTop },
    stations: columns.map((x) => ({ lamp: { x, y: ROW.lampY }, lever: { x, y: ROW.leverY }, plate: { x, y: ROW.plateY }, scale: 1 })),
    studs: columns.flatMap((x) => [-1, 1].flatMap((s) => [{ x: x + s * ROW.terminalGap, y: ROW.topStudY }, { x: x + s * ROW.terminalGap, y: ROW.bottomStudY }])),
    curve: (from, to, layer) => {
      const x0 = columns[from] + side(layer);
      const x3 = columns[to] + side(layer);
      const span = ROW.bottomStudY - ROW.topStudY;
      // Echo wires bow the other way, so the two sets read apart.
      const lean = layer === "main" ? 0.42 : 0.58;
      return [x0, ROW.bottomStudY, x0, ROW.bottomStudY - span * lean, x3, ROW.topStudY + span * (1 - lean), x3, ROW.topStudY];
    },
    pencil: (from, to) => {
      const x0 = columns[from];
      const x1 = columns[to];
      const y0 = ROW.bottomStudY - 18;
      const y1 = ROW.topStudY + 18;
      const mid = { x: (x0 + x1) / 2 + (to > from ? -18 : 18), y: (y0 + y1) / 2 + 6 };
      return { d: `M${x0} ${y0}Q${mid.x} ${mid.y} ${x1} ${y1}`, end: { x: x1, y: y1 }, mid: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 } };
    },
    pencilStart: (from) => ({ x: columns[from], y: ROW.bottomStudY - 18 }),
    frosted: true,
    ghostBay: firstGhost < 0 ? null : columns[firstGhost] - step * (0.5 + gap / 2),
  };
}

function fieldGeometry(c: Circuit): Geometry {
  const xs = c.switches.map((s) => s.x);
  const ys = c.switches.map((s) => s.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX;
  const spanY = Math.max(...ys) - minY;
  // One board unit on screen: as large as both directions allow, stations never touching.
  const unit = Math.min((FIELD.width - STATION.width * 1.3) / Math.max(spanX, 0.001), (FIELD.height - 30) / (spanY + 1.05), 300);
  // Keys are as large as their closest neighbour allows: a ring's keys sit further apart than a grid's.
  const panel = c.switches.filter((s) => !s.ghost);
  let nearest = Infinity;
  for (let a = 0; a < panel.length; a++) for (let b = a + 1; b < panel.length; b++) nearest = Math.min(nearest, Math.hypot(panel[a].x - panel[b].x, panel[a].y - panel[b].y));
  if (!Number.isFinite(nearest)) nearest = 1;
  const room = unit * Math.min(nearest, 1.6);
  const scale = Math.min(1.1, (room * 0.98) / STATION.height, (room * 0.95) / STATION.width);
  const width = spanX * unit;
  const height = spanY * unit;
  const ox = FIELD.x + (FIELD.width - width) / 2 - minX * unit;
  const oy = FIELD.y + (FIELD.height - height) / 2 - minY * unit;
  const centre = c.switches.map((s) => ({ x: ox + s.x * unit, y: oy + s.y * unit }));
  const stations = centre.map(({ x, y }) => ({
    lamp: { x, y: y + STATION.lampDy * scale },
    lever: { x, y },
    plate: { x, y: y + STATION.plateDy * scale },
    scale,
  }));
  return {
    kind: "field",
    glass: FIELD,
    stations,
    studs: [],
    curve: (from, to, layer) => {
      const a = centre[from];
      const b = centre[to];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      // A gentle bow to one side, the other side for echo wires; shown links run nearly straight.
      const bow = (layer === "main" ? 0.18 : -0.24) * (c.links.find((l) => l.from === from && l.to === to)?.shown ? 0.15 : 1);
      return [a.x, a.y, a.x + dx / 3 - dy * bow, a.y + dy / 3 + dx * bow, a.x + (2 * dx) / 3 - dy * bow, a.y + (2 * dy) / 3 + dx * bow, b.x, b.y];
    },
    pencil: (from, to) => {
      const a = centre[from];
      const b = centre[to];
      const mid = { x: (a.x + b.x) / 2 + (b.y - a.y) * 0.08, y: (a.y + b.y) / 2 - (b.x - a.x) * 0.08 };
      return { d: `M${a.x} ${a.y}Q${mid.x} ${mid.y} ${b.x} ${b.y}`, end: b, mid };
    },
    pencilStart: (from) => centre[from],
    frosted: hidden(c),
    ghostBay: null,
  };
}

/** The tangle under the frost: a fixed scribble of curves that never matches the real wiring. */
export function tangleIn(glass: Rect): string[] {
  return Array.from({ length: 26 }, (_, k) => {
    const a = glass.x + 40 + ((k * 397) % (glass.width - 80));
    const b = glass.x + 40 + ((k * 739 + 211) % (glass.width - 80));
    const top = glass.y + 20;
    const bottom = glass.y + glass.height - 20;
    return cubicPath([a, bottom, a + ((k % 3) - 1) * 90, bottom - glass.height * 0.4, b - ((k % 4) - 1.5) * 70, top + glass.height * 0.35, b, top]);
  });
}
