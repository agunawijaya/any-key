import type { Cell } from "@/lib/mugwump-co/grid";
import type { ProbeMark, Scene } from "../world";
import type { FieldPage } from "./FieldPage";
import { arc, glow, inkLine, rgba } from "./ink";
import { drawLantern, drawLanternLight, drawLanternRing, drawMoth, drawRingHandle, lanternInks, type LanternAnswer, type LanternLight } from "./lantern";
import { cellCentre } from "./layout";

/*
 * The lantern, as the Field Guide draws it in a hunt: set down on a square,
 * its ring blooms open, the side the snark can be on washes with warm light
 * and the other side sinks into pencilled shade. Earlier lanterns stay as
 * small spent lamps with quiet rings. In a safari nothing is shaded, since
 * shade would seem to speak for every creature on the map.
 */

/** Seconds from setting the lantern down until the light has settled. */
export const LANTERN_SETTLE = 2.1;

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** The snark's mark in a reading: the one creature the lantern speaks for. */
function lanternMark(probe: ProbeMark, scene: Scene) {
  return probe.marks.find((m) => (scene.members ? scene.members[m.individual] === "snark" : true) && m.kind !== "silent");
}

/** The centres of the squares a ring passes exactly through. */
function squaresOnRing(page: FieldPage, at: Cell, reach: number, size: number) {
  const out = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if ((x - at.x) ** 2 + (y - at.y) ** 2 === reach * reach) out.push(cellCentre(page.layout, x, y));
  return out;
}

function lightOf(page: FieldPage, probe: ProbeMark, scene: Scene, answer: LanternAnswer, age: number, faded: boolean): LanternLight {
  const { layout } = page;
  return {
    centre: cellCentre(layout, probe.at.x, probe.at.y),
    radius: (probe.reach ?? 0) * layout.cell,
    answer,
    age,
    faded,
    unshaded: !!scene.members,
    onPoints: answer === "on" ? squaresOnRing(page, probe.at, probe.reach ?? 0, scene.size) : [],
    seed: 600 + probe.number * 13,
  };
}

const mapRect = (page: FieldPage) => ({ x: page.layout.mapX, y: page.layout.mapY, w: page.layout.mapSide, h: page.layout.mapSide });

/** Where the lantern stands in its square: its foot a little below the centre. */
const footOf = (page: FieldPage, at: Cell, scale: number) => {
  const p = cellCentre(page.layout, at.x, at.y);
  return { x: p.x, y: p.y + page.layout.cell * 0.36 * Math.min(1, scale) };
};

/** A size for the lantern that stays readable on the big grids. */
const lanternSize = (page: FieldPage) => Math.max(page.layout.cell, page.layout.mapSide / 13);

/** An earlier lantern: its quiet ring, its shade (in a hunt), and the spent lamp with its number. Drawn into the settled layer. */
export function drawOldLantern(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, scene: Scene) {
  const mark = lanternMark(probe, scene);
  const { layout, palette, fonts } = page;
  const u = layout.unit;
  if (mark?.kind === "clue" && (probe.reach ?? 0) > 0) {
    const light = lightOf(page, probe, scene, mark.value as LanternAnswer, 99, true);
    drawLanternLight(ctx, light, mapRect(page), palette, u);
    drawLanternRing(ctx, light, palette, u, 0);
  }
  const size = lanternSize(page) * 0.62;
  drawLantern(ctx, footOf(page, probe.at, 0.7), size, palette, u, 0, 0);
  const p = cellCentre(layout, probe.at.x, probe.at.y);
  ctx.save();
  ctx.font = `${Math.round(22 * u)}px ${fonts.hand}`;
  ctx.fillStyle = palette.inkSoft;
  ctx.fillText(String(probe.number), p.x + 12 * u, p.y + 22 * u);
  ctx.restore();
}

/** The latest lantern, live: the ring blooming, the light washing in, moths at the glass. */
export function drawLiveLantern(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, scene: Scene) {
  const { layout, palette } = page;
  const u = layout.unit;
  const age = scene.reduced ? 99 : scene.now - probe.time;
  const fade = scene.reduced ? clamp01((scene.now - probe.time) / 0.4) : 1;
  const mark = lanternMark(probe, scene);
  ctx.save();
  ctx.globalAlpha = fade;
  if (mark?.kind === "clue" && (probe.reach ?? 0) > 0) {
    const light = lightOf(page, probe, scene, mark.value as LanternAnswer, age, false);
    drawLanternLight(ctx, light, mapRect(page), palette, u);
    drawLanternRing(ctx, light, palette, u, scene.now);
  } else if (mark?.kind === "clue") {
    // A ring of 0 on the wrong square: a look straight down, and nothing there.
    const p = cellCentre(layout, probe.at.x, probe.at.y);
    glow(ctx, p.x, p.y, layout.cell * 0.7, lanternInks(palette).light, 0.6 * clamp01(age / 0.4));
  }
  ctx.restore();
  if (mark?.kind === "found") return;
  const base = footOf(page, probe.at, 1);
  drawLantern(ctx, base, lanternSize(page), palette, u, scene.now, 1);
  if (scene.reduced) return;
  for (let k = 0; k < 3; k++) {
    const a = scene.now * (1.6 + k * 0.4) + k * 2.1;
    const reach = lanternSize(page);
    const p = { x: base.x + Math.cos(a) * reach * (0.55 + 0.1 * k), y: base.y - reach * 0.8 + Math.sin(a * 1.3) * reach * 0.3 };
    drawMoth(ctx, p, 9 * u, scene.now * 24 + k, a + Math.PI / 2, palette, clamp01(age / 0.6));
  }
}

/** A lantern being set down: unlit, its ring pencilled at the chosen reach, the knob to drag it by. */
export function drawLanternPlan(ctx: CanvasRenderingContext2D, page: FieldPage, plan: { at: Cell; reach: number }, now: number) {
  const { layout, palette, fonts } = page;
  const u = layout.unit;
  const centre = cellCentre(layout, plan.at.x, plan.at.y);
  const radius = plan.reach * layout.cell;
  const ink = lanternInks(palette);
  if (radius > 0) {
    const dash = 10 * u;
    const around = Math.PI * 2 * radius;
    const steps = Math.max(12, Math.floor(around / (dash * 1.8)));
    for (let k = 0; k < steps; k++) {
      const a0 = (k / steps) * Math.PI * 2 + now * 0.15;
      const a1 = a0 + (dash / Math.max(1, radius));
      inkLine(ctx, arc(centre.x, centre.y, radius, radius, a0, a1, 6), { color: palette.night ? ink.ring : ink.brass, width: 2 * u, wobble: 0.2, seed: 700 + k, taper: true, alpha: 0.85 });
    }
    drawRingHandle(ctx, centre, radius, -1.02, layout.cell, plan.reach, palette, u, fonts.hand);
  } else {
    ctx.save();
    ctx.font = `${Math.round(30 * u)}px ${fonts.hand}`;
    ctx.textAlign = "left";
    ctx.lineJoin = "round";
    ctx.strokeStyle = rgba(palette.paper, 0.9);
    ctx.lineWidth = 6 * u;
    const x = centre.x + layout.cell * 0.45;
    const y = centre.y - layout.cell * 0.6;
    ctx.strokeText("ring 0: look right here", x, y);
    ctx.fillStyle = palette.night ? ink.ring : palette.ink;
    ctx.fillText("ring 0: look right here", x, y);
    ctx.restore();
  }
  drawLantern(ctx, footOf(page, plan.at, 1), lanternSize(page), palette, u, now, 0.35);
}
