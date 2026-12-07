import { compassAngle, type Cell, type Compass } from "@/lib/mugwump-co/grid";
import { rgba, type Pt } from "../fieldGuide/ink";
import { clamp01, easeOut, individualOf, markFor, PLANT, vaneOffset } from "../shared/motion";
import type { ProbeMark, Scene } from "../world";
import { cellGround, groundQuad, project, scaleAt, squashAt, type PondCamera } from "./camera";
import { dashedOnWater, groundRect, keepBox, keepOutline, pill, shadeWater, type GroundPt } from "./marks";
import type { PondStage } from "./pebble";

/*
 * The weathervane on the pond: a weathered post like the jetty's is driven
 * into the water on the square, a copper arrow on top spins, runs down and
 * settles towards the hurkle, and a dashed wake runs out across the water
 * the way it points. In a hunt the water it rules out sinks into shade and
 * a dashed outline keeps what is left; on a safari it only points.
 */

/** Post and vane sizes follow the squares a little, so they stay in scale on the big grids. */
const sizeOf = (cam: PondCamera) => Math.sqrt(10 / cam.size);

function postAt(stage: PondStage, g: GroundPt, lift: number, tall: number, thick: number) {
  const { ctx, cam, pal } = stage;
  const base = project(cam, g.sx, g.sy, lift);
  const top = project(cam, g.sx, g.sy, lift + tall);
  const w = thick * scaleAt(cam, g.sy);
  const grain = ctx.createLinearGradient(base.x - w / 2, 0, base.x + w / 2, 0);
  grain.addColorStop(0, pal.woodLit);
  grain.addColorStop(0.35, pal.wood);
  grain.addColorStop(1, pal.woodShade);
  ctx.save();
  // Its reflection, broken by the water.
  if (lift <= 0.01) {
    ctx.fillStyle = rgba(pal.woodShade, pal.night ? 0.55 : 0.4);
    for (let k = 0; k < 5; k++) ctx.fillRect(base.x - w / 2 + (k % 2) * w * 0.1, base.y + k * (base.y - top.y) * 0.12, w * 0.9, (base.y - top.y) * 0.08);
  }
  ctx.fillStyle = grain;
  ctx.fillRect(base.x - w / 2, top.y, w, base.y - top.y);
  ctx.fillStyle = pal.woodLit;
  ctx.beginPath();
  ctx.ellipse(top.x, top.y, w / 2, w * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  return top;
}

/** The vane on top of its post, pointing along a heading on the ground (radians, east = 0, north = π/2). */
function vaneHead(stage: PondStage, g: GroundPt, height: number, heading: number, fin: string) {
  const { ctx, cam, pal, u, fonts } = stage;
  const k = sizeOf(cam);
  const at = (along: number, across: number, h = height): Pt => project(cam, g.sx + Math.cos(heading) * along - Math.sin(heading) * across, g.sy + Math.sin(heading) * along + Math.cos(heading) * across, h);
  const metal = pal.night ? "#ffd98a" : "#b8702a";
  const s = scaleAt(cam, g.sy) / cam.across;
  // The compass arms underneath, which never turn.
  ctx.save();
  ctx.strokeStyle = rgba(pal.night ? "#cfe2ff" : "#3a2721", 0.85);
  ctx.lineWidth = 1.6 * u * s;
  const arm = 0.3 * k;
  const low = height - 0.1 * k;
  ctx.font = `700 ${Math.round(12 * u * (0.7 + 0.3 * s))}px ${fonts.body}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (const [letter, dx, dy] of [
    ["N", 0, 1],
    ["E", 1, 0],
    ["S", 0, -1],
    ["W", -1, 0],
  ] as const) {
    const a = project(cam, g.sx, g.sy, low);
    const b = project(cam, g.sx + dx * arm, g.sy + dy * arm, low);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    const t = project(cam, g.sx + dx * arm * 1.35, g.sy + dy * arm * 1.35, low);
    ctx.fillStyle = pal.night ? "#dce8ff" : "#3a2721";
    ctx.fillText(letter, t.x, t.y);
  }
  // The arrow: a shaft, a head and a fin, cut from copper and lit from behind.
  const L = 0.58 * k;
  ctx.strokeStyle = metal;
  ctx.lineWidth = 3.6 * u * s;
  ctx.lineCap = "round";
  const tail = at(-L * 0.8, 0);
  const tip = at(L, 0);
  ctx.beginPath();
  ctx.moveTo(tail.x, tail.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.stroke();
  ctx.fillStyle = metal;
  ctx.beginPath();
  [at(L * 1.4, 0), at(L * 0.82, 0.16 * k), at(L * 0.82, -0.16 * k)].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = fin;
  ctx.beginPath();
  [at(-L * 0.8, 0, height + 0.02), at(-L * 1.05, 0, height + 0.2 * k), at(-L * 0.45, 0, height + 0.13 * k), at(-L * 0.35, 0, height)].forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = rgba(pal.rim, 0.9);
  ctx.lineWidth = 1.2 * u * s;
  ctx.stroke();
  ctx.restore();
}

function headingOf(probe: ProbeMark, scene: Scene): number | null {
  const mark = probe.marks[individualOf(scene, "hurkle")];
  const points = mark?.kind === "clue" ? (mark.value as Compass | null) : null;
  return points ? compassAngle(points) : null;
}

/** The latest vane, live: the drop, the spin, the wake, and in a hunt the shade over the water it rules out. */
export function drawLiveVane(stage: PondStage, probe: ProbeMark, scene: Scene, before: Cell[], after: Cell[], ink: string) {
  const { cam, u } = stage;
  const t = scene.now - probe.time;
  const tau = scene.reduced ? 3 : t - PLANT;
  const g = cellGround(cam, probe.at);
  const k = sizeOf(cam);
  const fade = scene.reduced ? clamp01(t / 0.5) : clamp01((tau - 1.1) / 1.4);
  const heading = headingOf(probe, scene);
  const was = keepBox(cam, before);
  const now = keepBox(cam, after);
  if (!scene.members && was && now) {
    const ground = groundQuad(cam);
    const wasQuad = groundRect(cam, was.x0, was.y0, was.x1, was.y1);
    shadeWater(stage, [ground, wasQuad], 1);
    shadeWater(stage, [wasQuad, groundRect(cam, now.x0, now.y0, now.x1, now.y1)], fade);
    keepOutline(stage, was, stage.pal.textSoft, 0.5 * (1 - fade));
  }
  if (heading !== null && now) keepOutline(stage, now, ink, scene.reduced ? fade : easeOut((fade - 0.3) / 0.6) * 0.95);
  if (markFor(probe, scene, "hurkle")?.kind === "found") return;
  if (heading !== null) {
    const reach = 2.2 * Math.sqrt(10 / cam.size);
    const drawn = scene.reduced ? 1 : easeOut((tau - 1.0) / 0.5);
    const end = { sx: g.sx + Math.cos(heading) * reach, sy: g.sy + Math.sin(heading) * reach };
    dashedOnWater(stage, g, end, ink, 3.4 * u, drawn, stage.pal.night);
    if (drawn > 0.95) wakeHead(stage, end, heading, ink);
  }
  const offset = heading === null ? 0 : vaneOffset(tau);
  const drop = scene.reduced ? 1 : easeOut(t / PLANT);
  if (!scene.reduced && t > PLANT && t < PLANT + 1.6) splashRings(stage, g, t - PLANT);
  postAt(stage, g, (1 - drop) * 0.6, 1.0 * k, 0.12 * k);
  vaneHead(stage, g, (1 - drop) * 0.6 + 1.0 * k, (heading ?? Math.PI / 2) + offset, ink);
}

/** The head of the wake's arrow, lying on the water. */
function wakeHead(stage: PondStage, end: GroundPt, heading: number, ink: string) {
  const { ctx, cam, u } = stage;
  const size = 0.32 * Math.sqrt(10 / cam.size);
  const back = (side: number) => project(cam, end.sx - Math.cos(heading) * size + Math.cos(heading + Math.PI / 2) * size * 0.6 * side, end.sy - Math.sin(heading) * size + Math.sin(heading + Math.PI / 2) * size * 0.6 * side);
  const tip = project(cam, end.sx, end.sy);
  ctx.save();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3.4 * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(back(1).x, back(1).y);
  ctx.lineTo(tip.x, tip.y);
  ctx.lineTo(back(-1).x, back(-1).y);
  ctx.stroke();
  ctx.restore();
}

/** Rings on the water where the post went in. */
function splashRings(stage: PondStage, g: GroundPt, since: number) {
  const { ctx, cam, pal, u } = stage;
  ctx.save();
  for (let k = 0; k < 3; k++) {
    const p = clamp01((since - k * 0.15) / 1.2);
    if (p <= 0 || p >= 1) continue;
    const r = (0.1 + p * 0.5) * (10 / cam.size) ** 0.5;
    const c = project(cam, g.sx, g.sy);
    ctx.strokeStyle = rgba(pal.crest, 0.8 * (1 - p));
    ctx.lineWidth = 1.6 * u;
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, r * scaleAt(cam, g.sy), r * scaleAt(cam, g.sy) * squashAt(cam, g.sy), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** An earlier vane, left standing smaller with its heading and its number. */
export function drawOldVane(stage: PondStage, probe: ProbeMark, scene: Scene, ink: string) {
  const { cam } = stage;
  const g = cellGround(cam, probe.at);
  const k = sizeOf(cam) * 0.75;
  const top = postAt(stage, g, 0, 0.6 * k, 0.09 * k);
  const heading = headingOf(probe, scene);
  if (heading !== null) vaneHead(stage, g, 0.6 * k, heading, ink);
  pill(stage, String(probe.number), { x: top.x + 18 * stage.u, y: top.y + 26 * stage.u }, ink, 18);
}
