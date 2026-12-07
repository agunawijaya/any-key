/*
 * What Lifeline paints on the ground: the danger tiles (every cell a rabbit
 * could land on next, as a hatched ink wash in that rabbit's colour, the
 * crouch's extra ring edged with dashes) and the friend's footprints on the
 * rim ahead of them. The hatching runs a different way for each rabbit, so
 * the tiles read without colour and two rabbits' tiles cross-hatch where
 * they overlap.
 */

import type { Cell } from "@/lib/ten-turns/geometry";
import type { PitCamera, Point3 } from "../../scene/camera";
import type { DangerView, FootprintView } from "../../scene/view";
import type { Look } from "./look";
import { alpha } from "./paint";
import type { PitShape } from "./pit";

const TILE = 0.43;
const CORNER = 0.12;

/** A cell's tile on the floor, a square with rounded corners, as a screen path. */
function tilePath(ctx: CanvasRenderingContext2D, camera: PitCamera, c: Cell) {
  const pts: Point3[] = [];
  const corners: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  for (const [sx, sy] of corners) {
    // Each corner as a short arc, so the tile reads as a painted shape, not a grid square.
    for (let k = 0; k <= 3; k++) {
      const a = Math.atan2(sy, sx) - Math.PI / 4 + (k / 3) * (Math.PI / 2);
      pts.push({ x: c.x + sx * (TILE - CORNER) + Math.cos(a) * CORNER, y: c.y + sy * (TILE - CORNER) + Math.sin(a) * CORNER, z: 0 });
    }
  }
  pts.forEach((p, i) => {
    const s = camera.project(p.x, p.y, 0);
    if (i === 0) ctx.moveTo(s.x, s.y);
    else ctx.lineTo(s.x, s.y);
  });
  ctx.closePath();
}

export const dangerColor = (look: Look, kind: DangerView["kind"]) => (kind === "hopper" ? look.marks.hopper : kind === "knight" ? look.marks.knight : look.marks.longEar);

/** Hatch angles in the floor's own frame, one per rabbit, so overlapping tiles cross-hatch. */
const HATCH = [Math.PI / 4, -Math.PI / 4, 0];

export function dangerTiles(ctx: CanvasRenderingContext2D, look: Look, camera: PitCamera, danger: DangerView[], time: number) {
  const unit = camera.project(0, 0).scale;
  danger.forEach((d, i) => {
    const color = dangerColor(look, d.kind);
    const cells = [...d.cells, ...d.nip];
    if (!cells.length) return;
    ctx.save();
    ctx.beginPath();
    for (const c of cells) tilePath(ctx, camera, c);
    ctx.fillStyle = alpha(color, look.night ? 0.24 : 0.17);
    ctx.fill();
    ctx.clip();
    hatch(ctx, camera, d.cells, HATCH[i % HATCH.length], alpha(color, look.night ? 0.8 : 0.62), Math.max(1, unit * 0.034));
    // The nip ring is only a maybe until the rabbit uses its crouch: broken hatching.
    if (d.nip.length) hatch(ctx, camera, d.nip, HATCH[i % HATCH.length], alpha(color, look.night ? 0.8 : 0.62), Math.max(1, unit * 0.034), [unit * 0.05, unit * 0.06]);
    ctx.restore();

    // Edges: solid round the hop's own cells, dashed round the nip ring a crouch adds.
    ctx.save();
    ctx.strokeStyle = alpha(color, look.night ? 0.95 : 0.8);
    ctx.lineWidth = Math.max(1.2, unit * 0.035);
    ctx.beginPath();
    for (const c of d.cells) tilePath(ctx, camera, c);
    ctx.stroke();
    if (d.nip.length) {
      ctx.setLineDash([unit * 0.13, unit * 0.09]);
      ctx.lineDashOffset = -time * unit * 0.12;
      ctx.lineWidth = Math.max(1.8, unit * 0.06);
      ctx.beginPath();
      for (const c of d.nip) tilePath(ctx, camera, c);
      ctx.stroke();
    }
    ctx.restore();
  });
}

/** Parallel ink lines across a group of cells, laid out on the floor so they recede with it. */
function hatch(ctx: CanvasRenderingContext2D, camera: PitCamera, cells: Cell[], angle: number, color: string, width: number, dashes: number[] = []) {
  if (!cells.length) return;
  const xs = cells.map((c) => c.x);
  const ys = cells.map((c) => c.y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const reach = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2 + 1;
  const along = { x: Math.cos(angle), y: Math.sin(angle) };
  const across = { x: -along.y, y: along.x };
  const spacing = 0.17;
  ctx.save();
  ctx.beginPath();
  for (const c of cells) tilePath(ctx, camera, c);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.setLineDash(dashes);
  ctx.beginPath();
  for (let k = -reach; k <= reach; k += spacing) {
    const a = camera.project(cx + across.x * k - along.x * reach, cy + across.y * k - along.y * reach, 0);
    const b = camera.project(cx + across.x * k + along.x * reach, cy + across.y * k + along.y * reach, 0);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
  }
  ctx.stroke();
  ctx.restore();
}

/** How far out on the meadow the friend walks, and their footprints with them. */
export const RIM_PATH = 0.62;

/**
 * The friend's next spots: a pair of boot prints at each, pointing the way
 * they'll walk, fading the further ahead they are. Before a stumble they
 * point back the other way and wobble.
 */
export function footprints(ctx: CanvasRenderingContext2D, look: Look, camera: PitCamera, shape: PitShape, prints: FootprintView[], time: number) {
  for (const f of prints) {
    const r = shape.rim + RIM_PATH;
    const centre = { x: Math.cos(f.angle) * r, y: Math.sin(f.angle) * r };
    const wobble = f.wobble * Math.sin(time * 14 + f.angle * 5) * 0.35;
    const heading = Math.atan2(Math.cos(f.angle) * f.heading, -Math.sin(f.angle) * f.heading) + wobble;
    const along = { x: Math.cos(heading), y: Math.sin(heading) };
    const side = { x: -along.y, y: along.x };
    for (const s of [-1, 1]) {
      const stagger = s * 0.16;
      const at = { x: centre.x + side.x * s * 0.2 + along.x * stagger, y: centre.y + side.y * s * 0.2 + along.y * stagger };
      bootPrint(ctx, camera, shape.depth, at, along, alpha(look.marks.print, f.strength * (look.night ? 0.72 : 0.8)));
    }
  }
}

/** One boot's print: a sole and a heel, pressed flat into the turf. */
function bootPrint(ctx: CanvasRenderingContext2D, camera: PitCamera, z: number, at: { x: number; y: number }, along: { x: number; y: number }, color: string) {
  const side = { x: -along.y, y: along.x };
  const blob = (forward: number, length: number, width: number) => {
    ctx.beginPath();
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      const u = forward + Math.cos(a) * length;
      const v = Math.sin(a) * width;
      const s = camera.project(at.x + along.x * u + side.x * v, at.y + along.y * u + side.y * v, z);
      if (k === 0) ctx.moveTo(s.x, s.y);
      else ctx.lineTo(s.x, s.y);
    }
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = color;
  blob(0.12, 0.22, 0.13);
  blob(-0.23, 0.1, 0.1);
}

/* ---------- The rope's cell and where it goes next ---------- */

/**
 * The goal: the cell the rope hangs into, as a gold tile with a soft glow
 * and hatching. While the rope is yanked up it fades to a dashed outline:
 * the cell is still there, but there is nothing to grab.
 */
export function ropeGoal(ctx: CanvasRenderingContext2D, look: Look, camera: PitCamera, cell: { x: number; y: number }, raised: number, time: number) {
  const c = { x: Math.round(cell.x), y: Math.round(cell.y) };
  const at = camera.project(c.x, c.y, 0);
  const down = 1 - raised;
  const pulse = 0.85 + Math.sin(time * 3) * 0.15;
  ctx.save();
  if (down > 0.01) {
    ctx.globalCompositeOperation = look.night ? "lighter" : "source-over";
    const glow = ctx.createRadialGradient(at.x, at.y, 0, at.x, at.y, at.scale * 0.95);
    glow.addColorStop(0, alpha(look.marks.goalGlow, 0.55 * down * pulse));
    glow.addColorStop(1, alpha(look.marks.goalGlow, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(at.x, at.y, at.scale * 0.95, at.scale * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalCompositeOperation = "source-over";
  }
  ctx.beginPath();
  tilePath(ctx, camera, c);
  ctx.fillStyle = alpha(look.marks.goal, 0.32 * down);
  ctx.fill();
  if (down > 0.01) {
    ctx.save();
    ctx.clip();
    hatch(ctx, camera, [c], Math.PI / 2, alpha(look.marks.goal, 0.75 * down), Math.max(1, at.scale * 0.03));
    ctx.restore();
  }
  ctx.beginPath();
  tilePath(ctx, camera, c);
  ctx.strokeStyle = alpha(look.marks.goal, 0.55 + 0.4 * down);
  ctx.lineWidth = Math.max(1.6, at.scale * (0.04 + 0.025 * down));
  if (raised > 0.5) ctx.setLineDash([at.scale * 0.1, at.scale * 0.08]);
  ctx.stroke();
  ctx.restore();
}

/** The rope's next three cells in the pit: a ring and a number on each, the nearest firm, the third faint. */
export function ropeSpots(ctx: CanvasRenderingContext2D, look: Look, camera: PitCamera, prints: FootprintView[], font: string) {
  const color = look.night ? look.marks.goal : look.marks.print;
  prints.forEach((f, i) => {
    const at = camera.project(f.cell.x, f.cell.y, 0);
    ctx.save();
    ctx.strokeStyle = alpha(color, 0.25 + f.strength * 0.6);
    ctx.lineWidth = Math.max(1.2, at.scale * 0.035);
    ctx.setLineDash([at.scale * 0.07, at.scale * 0.06]);
    ctx.beginPath();
    ctx.ellipse(at.x, at.y, at.scale * 0.34, at.scale * 0.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = alpha(color, 0.3 + f.strength * 0.65);
    ctx.font = `600 ${Math.round(at.scale * 0.34)}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), at.x, at.y + at.scale * 0.01);
    ctx.restore();
  });
}

/** A ring on the ground under a figure, in its own colour: the one cell it stands on. */
export function figureRing(ctx: CanvasRenderingContext2D, at: { x: number; y: number; scale: number }, color: string, look: Look) {
  ctx.save();
  ctx.fillStyle = alpha(color, look.night ? 0.22 : 0.16);
  ctx.strokeStyle = alpha(color, look.night ? 0.95 : 0.85);
  ctx.lineWidth = Math.max(1.4, at.scale * 0.045);
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, at.scale * 0.4, at.scale * 0.235, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
