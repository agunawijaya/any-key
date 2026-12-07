import type { ClueMark, ProbeMark, Scene } from "../world";
import type { FieldPage } from "./FieldPage";
import { drawStamp, drawStepRing } from "./footsteps";
import { cellCentre, toScenery } from "./layout";
import { inPond } from "./marsh";

/*
 * The footsteps, as the Field Guide draws them: a boot stamps on a square,
 * the thumps come back along the tunnels, and prints march out and round
 * every square that many steps away, a diamond pressed into the soil.
 * Earlier counts stay as quiet dashed diamonds.
 */

/** Seconds from the stamp until the diamond is done (every count stamps out in about a second and a half). */
export const STEPS_SETTLE = 2.1;

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

function rootleMark(probe: ProbeMark, scene: Scene): ClueMark | undefined {
  return probe.marks.find((m) => (scene.members ? scene.members[m.individual] === "rootle" : true) && m.kind !== "silent");
}

function ringFor(page: FieldPage, probe: ProbeMark, scene: Scene, steps: number, age: number, faded: boolean) {
  const { layout } = page;
  const { x, y } = probe.at;
  return {
    centre: cellCentre(layout, x, y),
    steps,
    age,
    faded,
    cell: layout.cell,
    wet: (dx: number, dy: number) => inPond(toScenery(layout, x + dx + 0.5), toScenery(layout, y + dy + 0.5)),
    onMap: (dx: number, dy: number) => x + dx >= 0 && x + dx < scene.size && y + dy >= 0 && y + dy < scene.size,
    seed: 850 + probe.number * 7,
  };
}

export function drawOldSteps(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, scene: Scene) {
  const mark = rootleMark(probe, scene);
  if (mark?.kind === "clue") drawStepRing(ctx, ringFor(page, probe, scene, mark.value as number, 99, true), page.palette, page.layout.unit, page.fonts.hand);
  drawStamp(ctx, cellCentre(page.layout, probe.at.x, probe.at.y), page.layout.cell * 0.8, page.palette, page.layout.unit);
}

export function drawLiveSteps(ctx: CanvasRenderingContext2D, page: FieldPage, probe: ProbeMark, scene: Scene) {
  const t = scene.reduced ? 99 : scene.now - probe.time;
  const mark = rootleMark(probe, scene);
  ctx.save();
  if (scene.reduced) ctx.globalAlpha = clamp01((scene.now - probe.time) / 0.4);
  if (mark?.kind === "clue") drawStepRing(ctx, ringFor(page, probe, scene, mark.value as number, t, false), page.palette, page.layout.unit, page.fonts.hand);
  if (mark?.kind !== "found") drawStamp(ctx, cellCentre(page.layout, probe.at.x, probe.at.y), page.layout.cell, page.palette, page.layout.unit);
  ctx.restore();
}
