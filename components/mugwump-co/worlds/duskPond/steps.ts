import { diamondOrder, stampGap } from "../fieldGuide/footsteps";
import { rgba } from "../fieldGuide/ink";
import { scatter } from "../fieldGuide/noise";
import { clamp01, easeOut, markFor } from "../shared/motion";
import type { ProbeMark, Scene } from "../world";
import { cellGround, project, scaleAt, squashAt, toUnits, type PondCamera } from "./camera";
import { dashedOnWater, pill, type GroundPt } from "./marks";
import type { PondStage } from "./pebble";
import { footingAt } from "./props";

/*
 * The footsteps on the pond. A stamp in the water throws up a splash and
 * thumps ring out; then the steps come back along the rootle's tunnels and
 * mark every square that many steps away: a wet footprint wherever there is
 * footing (a lily pad, the shallows along the bank), a pair of small step
 * ripples on open water. The diamond's sides are dashed across the water
 * and the count is written by its northern tip.
 */

type Ring = { at: GroundPt; cell: { x: number; y: number }; steps: number; age: number; faded: boolean; ink: string };

/** A wet print: dark where the water soaked in, a sheen along its edge. */
function wetPrint(stage: PondStage, g: GroundPt, heading: number, left: boolean, alpha: number) {
  const { ctx, cam, pal } = stage;
  const s = scaleAt(cam, g.sy) * Math.sqrt(10 / cam.size);
  const p = project(cam, g.sx, g.sy);
  const sq = squashAt(cam, g.sy);
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(p.x, p.y);
  ctx.scale(1, sq);
  ctx.rotate(-heading + Math.PI / 2);
  ctx.translate(left ? -0.07 * s : 0.07 * s, 0);
  ctx.fillStyle = pal.night ? "rgba(150,190,255,0.55)" : "rgba(60,36,30,0.6)";
  ctx.beginPath();
  ctx.ellipse(0, -0.05 * s, 0.05 * s, 0.09 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(0, 0.08 * s, 0.04 * s, 0.045 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = rgba(pal.crest, 0.85);
  ctx.lineWidth = Math.max(0.7, 0.012 * s);
  ctx.beginPath();
  ctx.ellipse(-0.01 * s, -0.06 * s, 0.045 * s, 0.08 * s, 0, Math.PI * 1.1, Math.PI * 1.7);
  ctx.stroke();
  ctx.restore();
}

/** Two small rings where a step lands on open water. */
function stepRipple(stage: PondStage, g: GroundPt, since: number, alpha: number) {
  const { ctx, cam, pal, u } = stage;
  const p = project(cam, g.sx, g.sy);
  const s = scaleAt(cam, g.sy) * Math.sqrt(10 / cam.size);
  const grow = easeOut(since / 0.6);
  ctx.save();
  ctx.strokeStyle = rgba(pal.crest, 0.85 * alpha);
  ctx.lineWidth = 1.3 * u;
  for (const k of [1, 0.55]) {
    const r = (0.06 + 0.1 * grow) * s * k;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * squashAt(cam, g.sy), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDiamond(stage: PondStage, ring: Ring, scene: Scene) {
  const { ctx, cam, pal, u } = stage;
  const { steps, at } = ring;
  const t = ring.faded ? 99 : ring.age;
  const gap = stampGap(steps);
  const unit = toUnits(cam, 1);
  const spot = (dx: number, dy: number): GroundPt => ({ sx: at.sx + dx * unit, sy: at.sy + dy * unit });
  // The sides, drawn as the steps reach them, from each tip towards the middle of its side.
  const tips = [spot(0, steps), spot(steps, 0), spot(0, -steps), spot(-steps, 0)];
  const drawn = ring.faded ? 1 : clamp01((t / gap - (steps - 1)) / Math.max(1, steps / 2 + 1));
  for (let i = 0; i < 4 && steps > 0; i++) {
    const a = tips[i];
    const b = tips[(i + 1) % 4];
    const half = { sx: (a.sx + b.sx) / 2, sy: (a.sy + b.sy) / 2 };
    ctx.save();
    ctx.globalAlpha *= ring.faded ? 0.5 : 0.95;
    dashedOnWater(stage, a, half, ring.ink, (ring.faded ? 2 : 3) * u, drawn, pal.night);
    dashedOnWater(stage, b, half, ring.ink, (ring.faded ? 2 : 3) * u, drawn, pal.night);
    ctx.restore();
  }
  const inside = (dx: number, dy: number) => ring.cell.x + dx >= 0 && ring.cell.x + dx < scene.size && ring.cell.y + dy >= 0 && ring.cell.y + dy < scene.size;
  for (const s of diamondOrder(steps)) {
    if (!inside(s.dx, s.dy)) continue;
    const since = t - s.when * gap;
    if (since <= 0) continue;
    const onRing = Math.abs(s.dx) + Math.abs(s.dy) === steps;
    // An old count keeps only its answer: the marks on the way out have gone.
    if (ring.faded && !onRing) continue;
    const g = spot(s.dx, s.dy);
    const quiet = ring.faded ? 0.5 : 1;
    if (footingAt(g.sx, g.sy)) wetPrint(stage, g, s.heading, (s.dx + s.dy) % 2 === 0, (onRing ? 0.95 : 0.35) * quiet * easeOut(since / 0.15));
    else stepRipple(stage, g, since, (onRing ? 1 : 0.35) * quiet);
  }
  if (ring.faded || t > (steps - 1) * gap + 0.2) {
    const tip = project(cam, tips[0].sx, tips[0].sy);
    pill(stage, `${steps} ${steps === 1 ? "step" : "steps"}`, { x: tip.x + 46 * u, y: tip.y - 14 * u }, ring.ink, ring.faded ? 15 : 19);
  }
}

/** The stamp: a splash thrown up where the foot came down, and thumps ringing out through the water. */
function stamp(stage: PondStage, g: GroundPt, since: number) {
  const { ctx, cam, pal, u } = stage;
  const p = project(cam, g.sx, g.sy);
  const s = scaleAt(cam, g.sy) * Math.sqrt(10 / cam.size);
  ctx.save();
  for (let k = 0; k < 3; k++) {
    const q = clamp01((since - k * 0.12) / 0.9);
    if (q <= 0 || q >= 1) continue;
    const r = (0.15 + 0.75 * q) * s;
    ctx.strokeStyle = rgba(pal.crest, 0.8 * (1 - q));
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, r, r * squashAt(cam, g.sy), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (since < 0.9) {
    const rand = scatter(6301);
    for (let i = 0; i < 14; i++) {
      const a = -Math.PI / 2 + (rand() - 0.5) * 2.2;
      const v = (0.4 + rand() * 0.5) * s;
      const x = p.x + Math.cos(a) * v * since;
      const y = p.y + Math.sin(a) * v * since * 1.3 + 2.2 * s * since * since;
      if (y > p.y) continue;
      ctx.fillStyle = rgba(rand() < 0.5 ? pal.crest : pal.glitterCore, 0.9 * (1 - since / 0.9));
      ctx.beginPath();
      ctx.arc(x, y, (1.4 + rand() * 2) * u, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** Where a stamp went in: a small ring on the water that stays. */
function stampMark(stage: PondStage, g: GroundPt, ink: string, number: number | null) {
  const { ctx, cam, u } = stage;
  const p = project(cam, g.sx, g.sy);
  const r = 0.16 * scaleAt(cam, g.sy) * Math.sqrt(10 / cam.size);
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.2 * u;
  ctx.beginPath();
  ctx.ellipse(p.x, p.y, r, r * squashAt(cam, g.sy), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  if (number !== null) pill(stage, String(number), { x: p.x + r + 12 * u, y: p.y + 8 * u }, ink, 18);
}

function ringOf(cam: PondCamera, probe: ProbeMark, steps: number, age: number, faded: boolean, ink: string): Ring {
  return { at: cellGround(cam, probe.at), cell: probe.at, steps, age, faded, ink };
}

export function drawLiveSteps(stage: PondStage, probe: ProbeMark, scene: Scene, ink: string) {
  const t = scene.reduced ? 99 : scene.now - probe.time;
  const mark = markFor(probe, scene, "rootle");
  const g = cellGround(stage.cam, probe.at);
  stage.ctx.save();
  if (scene.reduced) stage.ctx.globalAlpha *= clamp01((scene.now - probe.time) / 0.4);
  if (!scene.reduced) stamp(stage, g, t);
  if (mark?.kind === "clue") drawDiamond(stage, ringOf(stage.cam, probe, mark.value as number, t, false, ink), scene);
  if (mark?.kind !== "found") stampMark(stage, g, ink, null);
  stage.ctx.restore();
}

export function drawOldSteps(stage: PondStage, probe: ProbeMark, scene: Scene, ink: string) {
  const mark = markFor(probe, scene, "rootle");
  if (mark?.kind === "clue") drawDiamond(stage, ringOf(stage.cam, probe, mark.value as number, 99, true, ink), scene);
  if (mark?.kind !== "found") stampMark(stage, cellGround(stage.cam, probe.at), ink, probe.number);
}
