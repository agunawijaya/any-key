import { compassAngle, type Cell, type Compass } from "@/lib/mugwump-co/grid";
import { rgba, type Pt } from "../fieldGuide/ink";
import { clamp01, easeOut, individualOf, markFor, PLANT, vaneOffset } from "../shared/motion";
import type { ProbeMark, Scene } from "../world";
import { chevron, flash, forestTag, glowLine, keepFrame, keepRect, mapRect, rectPoints, shadeFloor, squareOf, type ForestStage } from "./shade";
import { cellCentre } from "./swarm";

/*
 * The forest's weathervane is a glowing seed pod with one long wing, like a
 * sycamore key. It drops onto the square, whirls, slows and settles with its
 * wing pointing towards the hurkle, and a trail of light runs out that way.
 * In a hunt the ground it rules out sinks into shade and a glowing outline
 * keeps what is left; on a safari it only points.
 */

/** Screen heading for a compass angle (north is up the screen). */
const onScreen = (angle: number) => -angle;

/** The pod seen from above: a glowing kernel and its veined wing along `heading`. */
function pod(stage: ForestStage, at: Pt, heading: number, size: number, lit: number) {
  const { ctx, pal, u } = stage;
  const glowColour = pal.night ? pal.capGlow[0] : "#f6c35a";
  const wing = { x: Math.cos(heading), y: Math.sin(heading) };
  const side = { x: -wing.y, y: wing.x };
  if (lit > 0) flash(stage, at, size * 2.2, glowColour, (pal.night ? 0.55 : 0.4) * lit);
  // The wing: a long, slightly curved vane, translucent, veined.
  const tip = { x: at.x + wing.x * size * 1.6, y: at.y + wing.y * size * 1.6 };
  ctx.save();
  ctx.fillStyle = pal.night ? rgba(glowColour, 0.55) : rgba("#d9923a", 0.9);
  if (pal.night) {
    ctx.shadowColor = rgba(glowColour, 0.9);
    ctx.shadowBlur = 12 * u;
  }
  ctx.beginPath();
  ctx.moveTo(at.x + side.x * size * 0.18, at.y + side.y * size * 0.18);
  ctx.quadraticCurveTo(at.x + wing.x * size * 0.8 + side.x * size * 0.55, at.y + wing.y * size * 0.8 + side.y * size * 0.55, tip.x, tip.y);
  ctx.quadraticCurveTo(at.x + wing.x * size * 0.9 - side.x * size * 0.15, at.y + wing.y * size * 0.9 - side.y * size * 0.15, at.x - side.x * size * 0.18, at.y - side.y * size * 0.18);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = rgba(pal.night ? "#ffffff" : "#8a5a22", 0.6);
  ctx.lineWidth = 1 * u;
  for (let k = 1; k <= 4; k++) {
    const f = k / 5;
    ctx.beginPath();
    ctx.moveTo(at.x + wing.x * size * 0.2, at.y + wing.y * size * 0.2);
    ctx.lineTo(at.x + wing.x * size * (0.3 + f * 1.1) + side.x * size * 0.35 * (1 - f), at.y + wing.y * size * (0.3 + f * 1.1) + side.y * size * 0.35 * (1 - f));
    ctx.stroke();
  }
  // The kernel.
  const g = ctx.createRadialGradient(at.x - size * 0.12, at.y - size * 0.12, 0, at.x, at.y, size * 0.42);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.45, glowColour);
  g.addColorStop(1, pal.night ? "#1a4a5e" : "#8a5a22");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y, size * 0.42, size * 0.32, heading, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function headingOf(probe: ProbeMark, scene: Scene): number | null {
  const mark = probe.marks[individualOf(scene, "hurkle")];
  const points = mark?.kind === "clue" ? (mark.value as Compass | null) : null;
  return points ? onScreen(compassAngle(points)) : null;
}

/** The latest pod, live: the drop, the whirl, the trail, and in a hunt the shade over the ground it rules out. */
export function drawLivePod(stage: ForestStage, probe: ProbeMark, scene: Scene, before: Cell[], after: Cell[], ink: string) {
  const { layout, u } = stage;
  const t = scene.now - probe.time;
  const tau = scene.reduced ? 3 : t - PLANT;
  const fade = scene.reduced ? clamp01(t / 0.5) : clamp01((tau - 1.1) / 1.4);
  const heading = headingOf(probe, scene);
  if (!scene.members && before.length && after.length) {
    const map = rectPoints(mapRect(layout));
    const was = rectPoints(keepRect(layout, before));
    shadeFloor(stage, [map, was], 1);
    shadeFloor(stage, [was, rectPoints(keepRect(layout, after))], fade);
    keepFrame(stage, before, stage.pal.textSoft, 0.5 * (1 - fade));
  }
  if (heading !== null && after.length) keepFrame(stage, after, ink, scene.reduced ? fade : easeOut((fade - 0.3) / 0.6) * 0.95);
  if (markFor(probe, scene, "hurkle")?.kind === "found") return;
  const at = cellCentre(layout, probe.at);
  const size = Math.max(squareOf(layout) * 0.55, 22 * u);
  if (heading !== null) {
    const reach = squareOf(layout) * 2.2 * Math.sqrt(layout.size / 10);
    const drawn = scene.reduced ? 1 : easeOut((tau - 1.0) / 0.5);
    const end = { x: at.x + Math.cos(heading) * reach, y: at.y + Math.sin(heading) * reach };
    glowLine(stage, at, end, ink, 3.4 * u, drawn);
    if (drawn > 0.95) chevron(stage, end, heading, 16 * u, ink);
  }
  const offset = heading === null ? 0 : vaneOffset(tau);
  const drop = scene.reduced ? 1 : easeOut(t / PLANT);
  pod(stage, { x: at.x, y: at.y - (1 - drop) * size * 2 }, (heading ?? -Math.PI / 2) - offset, size, 1);
}

/** An earlier pod, lying where it settled, smaller and dimmer, with its number. */
export function drawOldPod(stage: ForestStage, probe: ProbeMark, scene: Scene, ink: string) {
  const { layout, u } = stage;
  const at = cellCentre(layout, probe.at);
  const heading = headingOf(probe, scene);
  pod(stage, at, heading ?? -Math.PI / 2, Math.max(squareOf(layout) * 0.36, 15 * u), 0.35);
  forestTag(stage, String(probe.number), { x: at.x + 18 * u, y: at.y + 18 * u }, ink, 18);
}
