import type { Cell } from "@/lib/mugwump-co/grid";
import type { ProbeMark, Scene } from "../world";
import { artFor } from "./art";
import { drawFireflies, drawPebble, drawPebbleFlight, drawRippleRing, drawSplash, type RippleRing } from "./effects";
import type { FieldPage } from "./FieldPage";
import { arc, inkLine, type Pt } from "./ink";
import { cellCentre } from "./layout";

/*
 * The pebble, as the Field Guide draws it: it arcs in from the pouch in the
 * margin, splashes, and one ink ring per mugwump still hiding spreads out and
 * stops at that mugwump's distance. The wavefront slows as it spreads, like
 * real ripples; fireflies gather over the cells the rings leave possible.
 */

export const FLIGHT = 0.75;
const LABEL_ANGLES = [-2.3, 2.6, -0.6, 0.9, -1.6, 1.9];
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** The ring's speed: it reaches 1/1.2 of its full spread, the farthest stop, about 2.2 seconds after the splash. */
const EASE = 0.81;
const reachOf = (probe: ProbeMark) => 1.2 * Math.max(1, ...probe.marks.filter((m) => m.kind === "clue").map((m) => m.value as number));
const wavefront = (reach: number, since: number) => reach * (1 - Math.exp(-EASE * Math.max(0, since)));
const arrivesAt = (reach: number, d: number) => -Math.log(1 - Math.min(0.999, d / reach)) / EASE;

/** Seconds from the toss until every ring has stopped and been labelled. */
export const PEBBLE_SETTLE = FLIGHT + arrivesAt(1.2, 1) + 0.8;

/** A mugwump's ink: one colour each in a hunt; on a safari, the mugwump's own. */
const ringColour = (page: FieldPage, scene: Scene | null, individual: number) => (scene?.members ? artFor("mugwump")!.ink(page.palette) : page.palette.rings[individual % page.palette.rings.length]);

function ringsOf(page: FieldPage, probe: ProbeMark, since: number, faded: boolean, reduced: boolean, scene: Scene | null): RippleRing[] {
  const { layout } = page;
  const centre = cellCentre(layout, probe.at.x, probe.at.y);
  const reach = reachOf(probe);
  return probe.marks
    .filter((m) => m.kind === "clue")
    .map((m) => {
      const d = m.value as number;
      const settled = faded ? 1 : reduced ? clamp01(since / 0.4) : clamp01((since - arrivesAt(reach, d)) / 0.7);
      const radius = (faded || reduced ? d : Math.min(wavefront(reach, since), d)) * layout.cell;
      return {
        centre,
        radius,
        colour: ringColour(page, scene, m.individual),
        settled,
        label: m.text,
        labelAngle: labelAngle(page, centre, d * layout.cell, LABEL_ANGLES[(m.individual + (faded ? 2 : 0)) % LABEL_ANGLES.length]),
        faded,
        seed: 20 + m.individual * 7 + probe.number * 31,
      };
    });
}

/** A spot round the ring for its label that stays on the map: the preferred angle if it can, the nearest one that does if not. */
function labelAngle(page: FieldPage, centre: Pt, radius: number, preferred: number): number {
  const { layout } = page;
  const pad = 34 * layout.unit;
  const inside = (a: number) => {
    const x = centre.x + Math.cos(a) * (radius + 30 * layout.unit);
    const y = centre.y + Math.sin(a) * (radius + 30 * layout.unit);
    return x > layout.mapX + pad && x < layout.mapX + layout.mapSide - pad && y > layout.mapY + pad && y < layout.mapY + layout.mapSide - pad;
  };
  for (let step = 0; step < 24; step++) {
    const a = preferred + (step % 2 ? 1 : -1) * Math.ceil(step / 2) * 0.26;
    if (inside(a)) return a;
  }
  return preferred;
}

/** Older tosses: a pebble where each fell, its number, and very quiet rings. Drawn once into the settled layer. */
export function drawOldPebble(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, quiet: boolean, scene: Scene) {
  const { layout, palette, fonts } = page;
  const u = layout.unit;
  const at = cellCentre(layout, probe.at.x, probe.at.y);
  ctx.save();
  if (quiet) ctx.globalAlpha = 0.32;
  ringsOf(page, probe, 99, true, false, scene).forEach((ring) => drawRippleRing(ctx, quiet ? { ...ring, label: null } : ring, palette, u, fonts.hand));
  ctx.restore();
  drawPebble(ctx, at, palette, u, 0.85);
  ctx.save();
  ctx.font = `${Math.round(22 * u)}px ${fonts.hand}`;
  ctx.fillStyle = palette.inkSoft;
  ctx.textAlign = "left";
  ctx.fillText(String(probe.number), at.x + 9 * u, at.y + 19 * u);
  ctx.restore();
}

/** The latest toss, live: flight, splash, spreading rings, lapping water. */
export function drawLivePebble(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, scene: Scene, from: Pt) {
  const { layout, palette, fonts } = page;
  const u = layout.unit;
  const t = scene.now - probe.time;
  const target = cellCentre(layout, probe.at.x, probe.at.y);
  const flight = scene.reduced ? 0 : FLIGHT;
  const since = t - flight;
  if (since <= 0) {
    drawPebbleFlight(ctx, from, target, clamp01(t / FLIGHT), palette, u);
    return;
  }
  ringsOf(page, probe, since, false, scene.reduced, scene).forEach((ring) => drawRippleRing(ctx, ring, palette, u, fonts.hand));
  drawPebble(ctx, target, palette, u, 0.9);
  if (!scene.reduced) {
    drawSplash(ctx, target, since, palette, layout.cell * (10 / layout.size) ** 0.5, u);
    lapping(ctx, page, target, since);
    drawPebbleFlight(ctx, from, target, 1, palette, u, clamp01(1 - since / 2.5) * 0.8);
  }
}

/** Small rings that keep lapping where the pebble went in, while the big ones spread. */
function lapping(ctx: CanvasRenderingContext2D, page: FieldPage, at: Pt, since: number) {
  const { palette, layout } = page;
  const u = layout.unit;
  const fade = clamp01(1 - since / 4);
  if (fade <= 0) return;
  const cell = layout.mapSide / 10;
  for (let k = 0; k < 3; k++) {
    const phase = (since * 0.9 + k / 3) % 1;
    const r = cell * (0.08 + 0.3 * phase);
    inkLine(ctx, arc(at.x, at.y, r, r * 0.62, 0, Math.PI * 2, 30), { color: palette.night ? palette.ink : palette.waterDeep, width: 1.6 * u, wobble: 0.3, seed: 700 + k, alpha: (1 - phase) * 0.9 * fade });
  }
}

/**
 * The assist: lights over the squares a creature could still be in, once
 * the clues have narrowed it to a handful. After a pebble, a mugwump's set
 * off when its ring stops; after any other tool, when the effect has
 * settled. Each creature's lights are in its own ink.
 */
export function drawCandidateFlies(ctx: CanvasRenderingContext2D, page: FieldPage, scene: Scene, latest: ProbeMark | undefined, settle: number) {
  if (!scene.assist || !latest) return;
  const { layout, palette } = page;
  const u = layout.unit;
  const reach = latest.tool === "pebble" ? reachOf(latest) : 1;
  const origin = cellCentre(layout, latest.at.x, latest.at.y);
  scene.candidates.forEach((cells, i) => {
    const kind = scene.members?.[i] ?? scene.creature;
    // The hurkle's ground is shown by the vane's fade in a hunt; the lights are for everyone else.
    if (kind === "hurkle" && !scene.members) return;
    if (scene.finds.some((f) => f.individual === i) || cells.length === 0 || cells.length > 12) return;
    const mark = latest.marks[i];
    const d = mark?.kind === "clue" && latest.tool === "pebble" ? (mark.value as number) : 0;
    const delay = latest.tool === "pebble" ? FLIGHT + arrivesAt(reach, d) : settle * 0.7;
    const age = scene.reduced ? 2 : scene.now - latest.time - delay;
    const few = cells.length <= 4;
    const colour = kind === "mugwump" ? ringColour(page, scene, i) : (artFor(kind)?.ink(palette) ?? palette.firefly);
    cells.forEach((cell: Cell, k) => {
      const home = cellCentre(layout, cell.x, cell.y);
      drawFireflies(
        ctx,
        { home, age, count: few ? 6 : 3, seed: 40 + i * 37 + k, spread: Math.min(layout.cell * 0.36, 32 * u), origin: { x: (home.x + origin.x) / 2, y: (home.y + origin.y) / 2 }, colour },
        palette,
        u,
      );
    });
  });
}
