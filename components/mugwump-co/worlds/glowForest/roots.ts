import { diamondOrder, stampGap } from "../fieldGuide/footsteps";
import { glow, rgba, type Pt } from "../fieldGuide/ink";
import { noise1 } from "../fieldGuide/noise";
import { clamp01, easeOut, markFor } from "../shared/motion";
import type { ProbeMark, Scene } from "../world";
import { flash, forestTag, squareOf, type ForestStage } from "./shade";
import { cellCentre } from "./swarm";

/*
 * The footsteps in the forest light up the roots. A stamp sends a flash and
 * rings of light through the floor; then light runs out along the rootle's
 * tunnels and round every square that many steps away, as glowing roots
 * along the diamond's sides with a bright knot on each square of the count.
 * Earlier counts stay as dim roots.
 */

type Ring = { centre: Pt; cell: { x: number; y: number }; steps: number; age: number; faded: boolean; ink: string };

/** A root of light between two points: a gently wandering line with a soft glow. */
function root(stage: ForestStage, a: Pt, b: Pt, colour: string, width: number, drawn: number, seed: number, alpha: number) {
  const { ctx, pal, u } = stage;
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length < 1 || drawn <= 0) return;
  const n = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
  const steps = Math.max(4, Math.round(length / (8 * u)));
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  for (let i = 0; i <= steps * drawn; i++) {
    const t = i / steps;
    const wander = noise1(t * 4 + seed, seed) * 5 * u * Math.sin(Math.PI * t);
    const p = { x: a.x + (b.x - a.x) * t + n.x * wander, y: a.y + (b.y - a.y) * t + n.y * wander };
    if (i) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
  }
  // Its glow: the same root wide and faint underneath.
  ctx.strokeStyle = rgba(colour, pal.night ? 0.28 : 0.18);
  ctx.lineWidth = width * 3.4;
  ctx.stroke();
  ctx.strokeStyle = colour;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.restore();
}

function drawDiamond(stage: ForestStage, ring: Ring, scene: Scene) {
  const { ctx, layout, pal, u } = stage;
  const { steps, centre } = ring;
  const c = squareOf(layout);
  const t = ring.faded ? 99 : ring.age;
  const gap = stampGap(steps);
  const at = (dx: number, dy: number) => ({ x: centre.x + dx * c, y: centre.y - dy * c });
  const tips = [at(0, steps), at(steps, 0), at(0, -steps), at(-steps, 0)];
  const drawn = ring.faded ? 1 : clamp01((t / gap - (steps - 1)) / Math.max(1, steps / 2 + 1));
  for (let i = 0; i < 4 && steps > 0; i++) {
    const a = tips[i];
    const b = tips[(i + 1) % 4];
    const half = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    root(stage, a, half, ring.ink, (ring.faded ? 2 : 3.2) * u, drawn, i * 2 + 1, ring.faded ? 0.55 : 1);
    root(stage, b, half, ring.ink, (ring.faded ? 2 : 3.2) * u, drawn, i * 2 + 2, ring.faded ? 0.55 : 1);
  }
  const inside = (dx: number, dy: number) => ring.cell.x + dx >= 0 && ring.cell.x + dx < scene.size && ring.cell.y + dy >= 0 && ring.cell.y + dy < scene.size;
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  for (const s of diamondOrder(steps)) {
    if (!inside(s.dx, s.dy)) continue;
    const onRing = Math.abs(s.dx) + Math.abs(s.dy) === steps;
    if (ring.faded && !onRing) continue;
    const since = t - s.when * gap;
    if (since <= 0) continue;
    const p = at(s.dx, s.dy);
    const shown = easeOut(since / 0.25) * (ring.faded ? 0.55 : 1);
    if (onRing) {
      glow(ctx, p.x, p.y, c * 0.45, ring.ink, 0.6 * shown);
      glow(ctx, p.x, p.y, 6 * u, "#ffffff", 0.9 * shown);
    } else glow(ctx, p.x, p.y, c * 0.22, ring.ink, 0.35 * shown);
  }
  ctx.restore();
  if (ring.faded || t > (steps - 1) * gap + 0.2) forestTag(stage, `${steps} ${steps === 1 ? "step" : "steps"}`, { x: tips[0].x + 48 * u, y: tips[0].y - 12 * u }, ring.ink, ring.faded ? 15 : 19);
}

/** The stamp: a flash and rings of light running out through the floor. */
function stampFlash(stage: ForestStage, at: Pt, since: number, ink: string) {
  const { ctx, layout, u } = stage;
  const c = squareOf(layout);
  flash(stage, at, c * 1.2, ink, 0.8 * clamp01(1 - since / 0.6));
  ctx.save();
  for (let k = 0; k < 3; k++) {
    const q = clamp01((since - k * 0.12) / 0.9);
    if (q <= 0 || q >= 1) continue;
    ctx.strokeStyle = rgba(ink, 0.8 * (1 - q));
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.arc(at.x, at.y, c * (0.2 + 0.7 * q), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Where a stamp went in: a small ring of light that stays. */
function stampMark(stage: ForestStage, at: Pt, ink: string, number: number | null) {
  const { ctx, layout, u } = stage;
  const r = Math.max(squareOf(layout) * 0.18, 8 * u);
  ctx.save();
  ctx.beginPath();
  ctx.arc(at.x, at.y, r, 0, Math.PI * 2);
  ctx.strokeStyle = rgba(ink, 0.25);
  ctx.lineWidth = 7 * u;
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.4 * u;
  ctx.stroke();
  ctx.restore();
  if (number !== null) forestTag(stage, String(number), { x: at.x + r + 14 * u, y: at.y + 10 * u }, ink, 18);
}

export function drawLiveRoots(stage: ForestStage, probe: ProbeMark, scene: Scene, ink: string) {
  const t = scene.reduced ? 99 : scene.now - probe.time;
  const mark = markFor(probe, scene, "rootle");
  const at = cellCentre(stage.layout, probe.at);
  stage.ctx.save();
  if (scene.reduced) stage.ctx.globalAlpha *= clamp01((scene.now - probe.time) / 0.4);
  if (!scene.reduced) stampFlash(stage, at, t, ink);
  if (mark?.kind === "clue") drawDiamond(stage, { centre: at, cell: probe.at, steps: mark.value as number, age: t, faded: false, ink }, scene);
  if (mark?.kind !== "found") stampMark(stage, at, ink, null);
  stage.ctx.restore();
}

export function drawOldRoots(stage: ForestStage, probe: ProbeMark, scene: Scene, ink: string) {
  const mark = markFor(probe, scene, "rootle");
  const at = cellCentre(stage.layout, probe.at);
  if (mark?.kind === "clue") drawDiamond(stage, { centre: at, cell: probe.at, steps: mark.value as number, age: 99, faded: true, ink }, scene);
  if (mark?.kind !== "found") stampMark(stage, at, ink, probe.number);
}
