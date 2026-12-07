/*
 * Shared ground for the styles that aren't a switchboard: where each switch
 * sits in a 1600 × 900 drawing, how wires curve between them, and how the
 * scene clock turns into lamp levels, reveals and the solve. Each style
 * dresses these in its own look; the Brass Switchboard keeps its own layout.
 */

import type { Circuit, Layer } from "@/lib/flipwire/circuit";
import type { BoardScene, ProvenWire } from "../style";
import { type Cubic, clamp01, easeInOut, lerp, progress } from "../timeline";

export const STAGE = { width: 1600, height: 900 };

export type Area = { x: number; y: number; width: number; height: number };

export type Node = { x: number; y: number; size: number; ghost: boolean };

export type StageLayout = { nodes: Node[]; row: boolean; curve(from: number, to: number, layer: Layer, shown?: boolean): Cubic };

/** Places every switch inside `area`, sized by how close its nearest neighbour is (capped at `maxSize`). */
export function layoutStage(c: Circuit, area: Area, maxSize: number): StageLayout {
  const panel = c.switches.filter((s) => !s.ghost);
  const xs = c.switches.map((s) => s.x);
  const ys = c.switches.map((s) => s.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const spanX = Math.max(...xs) - minX || 1;
  const spanY = Math.max(...ys) - minY;
  let nearest = Infinity;
  for (let a = 0; a < panel.length; a++) for (let b = a + 1; b < panel.length; b++) nearest = Math.min(nearest, Math.hypot(panel[a].x - panel[b].x, panel[a].y - panel[b].y));
  if (!Number.isFinite(nearest)) nearest = 1;
  const margin = maxSize * 0.7;
  const unit = Math.min((area.width - margin * 2) / spanX, spanY ? (area.height - margin * 2) / spanY : Infinity);
  const size = Math.min(maxSize, unit * Math.min(nearest, 1.6) * 0.42);
  const ox = area.x + (area.width - spanX * unit) / 2 - minX * unit;
  const oy = area.y + (area.height - spanY * unit) / 2 - minY * unit;
  const nodes = c.switches.map((s) => ({ x: ox + s.x * unit, y: oy + s.y * unit, size: s.ghost ? size * 0.9 : size, ghost: !!s.ghost }));
  const row = spanY === 0;
  return {
    nodes,
    row,
    curve: (from, to, layer, shown) => {
      const a = nodes[from];
      const b = nodes[to];
      if (row) {
        // A row's wires leave from the top (main) or the bottom (echo) and arc, higher the further they travel.
        const side = layer === "main" ? -1 : 1;
        const y0 = a.y + side * a.size * 0.95;
        const y1 = b.y + side * b.size * 0.95;
        const lift = side * (shown ? 0.25 : 1) * Math.min(240, 40 + Math.abs(b.x - a.x) * 0.3);
        return [a.x, y0, a.x + (b.x - a.x) * 0.15, y0 + lift, b.x - (b.x - a.x) * 0.15, y1 + lift, b.x, y1];
      }
      const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      // Elsewhere wires run between the edges of the two switches, not their middles.
      const ux = (b.x - a.x) / length;
      const uy = (b.y - a.y) / length;
      const start = { x: a.x + ux * a.size * 0.9, y: a.y + uy * a.size * 0.9 };
      const end = { x: b.x - ux * b.size * 0.9, y: b.y - uy * b.size * 0.9 };
      const dx = end.x - start.x;
      const dy = end.y - start.y;
      const bow = (layer === "main" ? 0.2 : -0.28) * (shown ? 0.1 : 1);
      const nx = -dy * bow;
      const ny = dx * bow;
      return [start.x, start.y, start.x + dx / 3 + nx, start.y + dy / 3 + ny, start.x + (2 * dx) / 3 + nx, start.y + (2 * dy) / 3 + ny, end.x, end.y];
    },
  };
}

/** The switch under a point, if it is within a node's reach. */
export function nodeAt(layout: StageLayout, x: number, y: number): number | null {
  let best: number | null = null;
  let bestDistance = Infinity;
  layout.nodes.forEach((n, i) => {
    const d = Math.hypot(x - n.x, y - n.y);
    if (d < n.size * 1.15 && d < bestDistance) {
      best = i;
      bestDistance = d;
    }
  });
  return best;
}

export const FLIP_MS = 220;
export const REVEAL_MS = 1100;
export const GHOST_MS = 1300;
export const SOLVE_STAGGER_MS = 90;
export const SOLVE_MS = 1800;

/** How lit a lamp looks now: 0 dark, 1 lit, easing across a flip. */
export function lampLevel(scene: BoardScene, i: number, time: number, reducedMotion: boolean) {
  const t = reducedMotion ? 1 : progress(time, scene.changedAt[i], FLIP_MS);
  return scene.lamps[i] ? lerp(0, 1, t) : lerp(1, 0, t);
}

export const revealOf = (wire: ProvenWire, time: number, reducedMotion: boolean) => (reducedMotion ? 1 : easeInOut(progress(time, wire.at, REVEAL_MS)));

/** 0 before a ghost is caught, rising to 1 across its catch. */
export function ghostPresence(scene: BoardScene, i: number, time: number, reducedMotion: boolean) {
  const at = scene.ghostsFound.get(i);
  if (at === undefined || time < at) return 0;
  return reducedMotion ? clamp01((time - at) / 400) : clamp01((time - at) / GHOST_MS);
}

/** The solve: `flare(i)` peaks as each switch's turn comes (in left-to-right order), `all` rises once every one has. */
export function solveWave(scene: BoardScene, layout: StageLayout, time: number, reducedMotion: boolean) {
  const at = scene.solvedAt;
  if (at === undefined) return { flare: () => 0, all: 0, since: -1 };
  if (reducedMotion) return { flare: () => 0, all: clamp01((time - at) / 400), since: time - at };
  const order = layout.nodes.map((n, i) => ({ i, x: n.x + n.y * 0.3 })).sort((a, b) => a.x - b.x);
  const rank = new Map(order.map((o, k) => [o.i, k]));
  return {
    flare: (i: number) => {
      const t = progress(time, at + (rank.get(i) ?? 0) * SOLVE_STAGGER_MS, 600);
      return t > 0 && t < 1 ? Math.sin(t * Math.PI) : 0;
    },
    all: progress(time, at + layout.nodes.length * SOLVE_STAGGER_MS, 700),
    since: time - at,
  };
}

/** True while something on a stage-style board still moves, given how long its own idle motion lasts. */
export function stageAnimating(scene: BoardScene, time: number, reducedMotion: boolean, alwaysMoving: boolean) {
  if (!reducedMotion && alwaysMoving) return true;
  if (scene.changedAt.some((t) => time - t < FLIP_MS + 400)) return true;
  if (scene.proven.some((w) => time - w.at < REVEAL_MS + 100)) return true;
  for (const at of scene.ghostsFound.values()) if (time - at < GHOST_MS + 200) return true;
  return scene.solvedAt !== undefined && time - scene.solvedAt < SOLVE_MS + scene.circuit.switches.length * SOLVE_STAGGER_MS + 600;
}
