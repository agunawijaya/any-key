import { glow, rgba, type Pt } from "../fieldGuide/ink";
import { scatter } from "../fieldGuide/noise";
import { arrivesAt, clamp01, easeOut, FLIGHT, rippleReach, wavefront } from "../shared/motion";
import type { ProbeMark, Scene } from "../world";
import { dot } from "./lights";
import { forestTag, squareOf, type ForestStage } from "./shade";
import { tagBox } from "../shared/tag";
import { cellCentre } from "./swarm";

/*
 * The pebble in the forest is a seed of light. It arcs in from the card and
 * drops into the moss, and a pulse of light runs out through the moss from
 * where it fell: one ring for each mugwump still hiding, slowing as it
 * spreads and stopping at that mugwump's distance, where it stays glowing in
 * the mugwump's colour with its number on a tag. Older seeds lie where they
 * fell, dimmer, their rings a faint glow.
 */

type Ring = { centre: Pt; radius: number; colour: string; settled: number; spreading: boolean; label: string; individual: number };
type Box = { x: number; y: number; w: number; h: number };

function ringsOf(stage: ForestStage, probe: ProbeMark, since: number, scene: Scene, colours: (i: number) => string): Ring[] {
  const c = squareOf(stage.layout);
  const reach = rippleReach(probe);
  const centre = cellCentre(stage.layout, probe.at);
  return probe.marks
    .filter((m) => m.kind === "clue")
    .map((m) => {
      const d = m.value as number;
      const arrived = scene.reduced || since >= arrivesAt(reach, d);
      return {
        centre,
        radius: (scene.reduced ? d : Math.min(wavefront(reach, since), d)) * c,
        colour: colours(m.individual),
        settled: scene.reduced ? clamp01(since / 0.4) : clamp01((since - arrivesAt(reach, d)) / 0.7),
        spreading: !arrived,
        label: m.text,
        individual: m.individual,
      };
    });
}

/** A ring of light lying in the moss: a soft band under a bright line. */
function glowRing(stage: ForestStage, ring: { centre: Pt; radius: number }, colour: string, strength: number, width: number) {
  const { ctx, pal, u } = stage;
  if (ring.radius <= 0.5 || strength <= 0) return;
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "source-over";
  ctx.strokeStyle = rgba(colour, 0.22 * strength);
  ctx.lineWidth = width * 4 * u;
  ctx.beginPath();
  ctx.arc(ring.centre.x, ring.centre.y, ring.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = rgba(colour, 0.95 * strength);
  ctx.lineWidth = width * u;
  ctx.stroke();
  ctx.restore();
}

/** The pulse's front: a broad wave of light through the moss, with specks of moss catching it. */
function pulseFront(stage: ForestStage, centre: Pt, radius: number, strength: number, seed: number) {
  const { ctx, pal, u, layout } = stage;
  if (radius <= 1 || strength <= 0) return;
  const band = squareOf(layout) * 0.7;
  const colour = pal.night ? pal.mossGlow : "#fff2b0";
  ctx.save();
  ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
  const inner = Math.max(0, radius - band);
  const g = ctx.createRadialGradient(centre.x, centre.y, inner, centre.x, centre.y, radius + band * 0.25);
  g.addColorStop(0, rgba(colour, 0));
  g.addColorStop(0.75, rgba(colour, 0.45 * strength));
  g.addColorStop(1, rgba(colour, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(centre.x, centre.y, radius + band * 0.25, 0, Math.PI * 2);
  ctx.fill();
  const rand = scatter(seed);
  const specks = Math.min(140, Math.round(radius / (3 * u)));
  for (let i = 0; i < specks; i++) {
    const a = rand() * Math.PI * 2;
    const r = radius - rand() * band;
    dot(ctx, centre.x + Math.cos(a) * r, centre.y + Math.sin(a) * r, (2.5 + rand() * 3.5) * u, rand() < 0.3 ? "#ffffff" : colour, 0.85 * strength, stage.dpr);
  }
  ctx.restore();
}

/** The seed of light itself: a small glowing kernel, lit or spent. */
export function drawSeed(stage: ForestStage, at: Pt, size: number, lit: number) {
  const { ctx, pal } = stage;
  const colour = pal.night ? pal.mossGlow : "#a6e07a";
  if (lit > 0) {
    ctx.save();
    ctx.globalCompositeOperation = pal.night ? "lighter" : "screen";
    glow(ctx, at.x, at.y, size * 3.2, colour, 0.7 * lit);
    ctx.restore();
  }
  const g = ctx.createRadialGradient(at.x - size * 0.3, at.y - size * 0.3, 0, at.x, at.y, size);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.5, lit > 0 ? colour : rgba(colour, 0.7));
  g.addColorStop(1, pal.night ? "#0f5a44" : "#4f8a3a");
  ctx.save();
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, size, size * 0.78, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** The number for a ring, on a tag at a clear spot round it. */
function ringTag(stage: ForestStage, ring: Ring, shown: number, taken: Box[]) {
  const { ctx, layout, u } = stage;
  const preferred = [-2.3, 2.6, -0.6, 0.9, -1.6, 1.9][ring.individual % 6];
  const inside = (p: Pt) => p.x > layout.mapX + 20 * u && p.x < layout.mapX + layout.mapSide - 20 * u && p.y > layout.mapY + 16 * u && p.y < layout.mapY + layout.mapSide - 16 * u;
  const clear = (b: Box) => taken.every((t) => b.x > t.x + t.w + 3 * u || b.x + b.w < t.x - 3 * u || b.y > t.y + t.h + 3 * u || b.y + b.h < t.y - 3 * u);
  let best: { at: Pt; box: Box } | null = null;
  for (let step = 0; step < 32; step++) {
    const a = preferred + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 0.2;
    const at = { x: ring.centre.x + Math.cos(a) * ring.radius, y: ring.centre.y + Math.sin(a) * ring.radius };
    if (!inside(at)) continue;
    const box = tagBox(ctx, { night: stage.pal.night, u, font: stage.font }, ring.label, at, 19);
    best ??= { at, box };
    if (clear(box)) {
      best = { at, box };
      break;
    }
  }
  if (!best) return;
  taken.push(best.box);
  forestTag(stage, ring.label, { x: best.at.x, y: best.at.y - (1 - shown) * 6 * u }, ring.colour, 19, shown);
}

/** The seed's flight from the card, in a high arc. */
function flight(stage: ForestStage, from: Pt, to: Pt, t: number) {
  const lift = Math.hypot(to.x - from.x, to.y - from.y) * 0.35;
  const at = (s: number) => ({ x: from.x + (to.x - from.x) * s, y: from.y + (to.y - from.y) * s - Math.sin(Math.PI * s) * lift });
  const { ctx, pal, u } = stage;
  ctx.save();
  ctx.fillStyle = pal.night ? pal.mossGlow : "#fffbe0";
  for (let s = 0; s < t; s += 0.025) {
    const p = at(s);
    ctx.globalAlpha = 0.15 + 0.5 * (s / Math.max(0.01, t));
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.8 * u, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  drawSeed(stage, at(t), 8 * u * (1 + Math.sin(Math.PI * t) * 0.4), 1);
}

export function drawLivePulse(stage: ForestStage, probe: ProbeMark, scene: Scene, from: Pt, colours: (i: number) => string, taken: Box[]) {
  const { u, layout } = stage;
  const t = scene.now - probe.time;
  const since = t - (scene.reduced ? 0 : FLIGHT);
  const at = cellCentre(layout, probe.at);
  if (since <= 0) {
    flight(stage, from, at, clamp01(t / FLIGHT));
    return;
  }
  const rings = ringsOf(stage, probe, since, scene, colours);
  if (!scene.reduced && since < 4.6) {
    const front = wavefront(rippleReach(probe), since) * squareOf(layout);
    pulseFront(stage, at, front, Math.pow(clamp01(1 - since / 4.6), 0.8), 7100 + probe.number);
  }
  rings.forEach((ring) => glowRing(stage, ring, ring.colour, ring.spreading ? 0.55 : 0.55 + 0.45 * ring.settled, ring.spreading ? 2.2 : 3));
  rings.forEach((ring) => {
    if (ring.settled > 0) ringTag(stage, ring, ring.settled, taken);
  });
  if (!scene.reduced && since < 0.6) glow(stage.ctx, at.x, at.y, 50 * u * (1 - since / 0.6) + 10 * u, "#ffffff", 0.8 * (1 - since / 0.6));
  drawSeed(stage, at, 8 * u, easeOut(1 - since / 6) * 0.6 + 0.4);
}

/** An earlier seed: its rings glowing faintly (tagged if it was the one before last), the seed spent, its number. */
export function drawOldPulse(stage: ForestStage, probe: ProbeMark, quiet: boolean, scene: Scene, colours: (i: number) => string, taken: Box[]) {
  const rings = ringsOf(stage, probe, 99, scene, colours);
  stage.ctx.save();
  if (quiet) stage.ctx.globalAlpha *= 0.45;
  rings.forEach((ring) => glowRing(stage, ring, ring.colour, 0.7, 2.2));
  if (!quiet) rings.forEach((ring) => ringTag(stage, ring, 1, taken));
  stage.ctx.restore();
  const at = cellCentre(stage.layout, probe.at);
  drawSeed(stage, at, 6.5 * stage.u, 0);
  forestTag(stage, String(probe.number), { x: at.x + 18 * stage.u, y: at.y + 16 * stage.u }, stage.pal.accent, 18);
}
