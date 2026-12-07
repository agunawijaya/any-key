import type { LanternAnswer } from "@/lib/mugwump-co/creatures/snark";
import type { Cell } from "@/lib/mugwump-co/grid";
import { glow, rgba } from "../fieldGuide/ink";
import { clamp01, easeOut, markFor, ringOpen } from "../shared/motion";
import type { ProbeMark, Scene } from "../world";
import { cellGround, groundCircle, groundQuad, project, scaleAt, toUnits, type PondCamera } from "./camera";
import { pill, shadeWater, type GroundPt } from "./marks";
import { strokeGroundRing, type PondStage } from "./pebble";
import { drawPad } from "./props";

/*
 * The lantern on the pond floats on a lily pad of its own. Lit, it throws a
 * ring of warm light out across the water to the reach the player chose; the
 * side the snark can't be on sinks into shade and the other side glows
 * faintly. "On the ring" leaves both sides in shade and makes the squares
 * the ring passes through glitter. Earlier lanterns float on, put out, with
 * their number, and their shade stays.
 */

const warmOf = (night: boolean) => (night ? "#ffd98a" : "#ffb347");
const sizeOf = (cam: PondCamera) => Math.sqrt(10 / cam.size);

/** The lantern itself, standing on its pad: brass top and foot, glass glowing as bright as `lit`. */
function lanternOnPad(stage: PondStage, g: GroundPt, lit: number, now: number, reduced: boolean, bob = true) {
  const { ctx, cam, pal, u } = stage;
  const k = sizeOf(cam);
  const pad = { sx: g.sx, sy: g.sy, r: 0.3 * k, turn: 1.1, flower: false };
  drawPad({ ctx, cam, pal, u, width: 0, height: 0, fonts: stage.fonts }, pad);
  const float = reduced || !bob ? 0 : Math.sin(now * 1.8 + g.sx) * 0.012;
  const s = scaleAt(cam, g.sy);
  const base = project(cam, g.sx, g.sy, 0.04 + float);
  const w = 0.13 * k * s;
  const h = 0.3 * k * s;
  const warm = warmOf(pal.night);
  if (lit > 0) {
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    glow(ctx, base.x, base.y - h * 0.55, h * 2.4, warm, 0.6 * lit);
    // Its light on the water underneath.
    glow(ctx, base.x, base.y + h * 0.35, h * 1.6, warm, 0.45 * lit);
    ctx.restore();
  }
  ctx.save();
  const brass = pal.night ? "#c9a46a" : "#7a5226";
  ctx.fillStyle = brass;
  ctx.fillRect(base.x - w * 0.6, base.y - h * 0.12, w * 1.2, h * 0.12);
  ctx.fillRect(base.x - w * 0.55, base.y - h * 0.92, w * 1.1, h * 0.12);
  const glass = ctx.createLinearGradient(base.x - w / 2, 0, base.x + w / 2, 0);
  const core = lit > 0 ? "#fff3c4" : pal.night ? "#3a4a6a" : "#d9cbb0";
  glass.addColorStop(0, rgba(core, 0.85));
  glass.addColorStop(0.5, lit > 0 ? "#ffffff" : core);
  glass.addColorStop(1, rgba(core, 0.7));
  ctx.fillStyle = glass;
  ctx.fillRect(base.x - w / 2, base.y - h * 0.8, w, h * 0.68);
  ctx.strokeStyle = brass;
  ctx.lineWidth = 1.4 * u;
  ctx.strokeRect(base.x - w / 2, base.y - h * 0.8, w, h * 0.68);
  ctx.beginPath();
  ctx.arc(base.x, base.y - h * 0.96, w * 0.35, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
  return base;
}

type Light = { centre: GroundPt; radius: number; answer: LanternAnswer; open: number; shade: number; unshaded: boolean };

/** The light of one reading: shade over the ruled-out side, a faint glow on the other, and the ring itself. */
function lightOnWater(stage: PondStage, light: Light, onRing: GroundPt[], now: number, quiet: boolean) {
  const { ctx, cam, pal, u } = stage;
  const r = Math.max(0.001, light.radius * light.open);
  const disc = groundCircle(cam, light.centre.sx, light.centre.sy, r, 96);
  const ground = groundQuad(cam);
  if (!light.unshaded && light.shade > 0) {
    if (light.answer === "inside") shadeWater(stage, [ground, disc], light.shade);
    else if (light.answer === "outside") shadeWater(stage, [disc], light.shade);
    else shadeWater(stage, [ground], light.shade * 0.85);
  }
  const warm = warmOf(pal.night);
  if (!quiet && light.answer === "inside" && light.shade > 0) {
    ctx.save();
    ctx.beginPath();
    disc.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.clip();
    ctx.globalCompositeOperation = "screen";
    const c = project(cam, light.centre.sx, light.centre.sy);
    glow(ctx, c.x, c.y, r * scaleAt(cam, light.centre.sy) * 1.1, warm, 0.22 * light.shade);
    ctx.restore();
  }
  ctx.save();
  ctx.lineCap = "round";
  if (pal.night) strokeGroundRing(ctx, cam, light.centre.sx, light.centre.sy, r, 18 * u, rgba(warm, quiet ? 0.06 : 0.12));
  strokeGroundRing(ctx, cam, light.centre.sx, light.centre.sy, r, 9 * u, rgba(warm, quiet ? 0.12 : 0.25));
  strokeGroundRing(ctx, cam, light.centre.sx, light.centre.sy, r, 3 * u, rgba(warm, quiet ? 0.5 : 0.95));
  strokeGroundRing(ctx, cam, light.centre.sx, light.centre.sy, r, 1.2 * u, rgba("#ffffff", quiet ? 0.25 : 0.8));
  ctx.restore();
  onRing.forEach((g, i) => {
    const p = project(cam, g.sx, g.sy);
    const twinkle = 0.6 + 0.4 * Math.sin(now * 5 + i * 1.7);
    glow(ctx, p.x, p.y, 24 * u, warm, 0.8 * light.shade * twinkle);
    glow(ctx, p.x, p.y, 7 * u, "#ffffff", 0.9 * light.shade * twinkle);
  });
}

/** The squares a ring passes exactly through, as ground points. */
function squaresOnRing(cam: PondCamera, at: Cell, reach: number): GroundPt[] {
  const out: GroundPt[] = [];
  for (let y = 0; y < cam.size; y++) for (let x = 0; x < cam.size; x++) if ((x - at.x) ** 2 + (y - at.y) ** 2 === reach * reach) out.push(cellGround(cam, { x, y }));
  return out;
}

function lightFor(stage: PondStage, probe: ProbeMark, scene: Scene, age: number, faded: boolean): Light | null {
  const mark = markFor(probe, scene, "snark");
  if (mark?.kind !== "clue" || !(probe.reach ?? 0)) return null;
  return {
    centre: cellGround(stage.cam, probe.at),
    radius: toUnits(stage.cam, probe.reach ?? 0),
    answer: mark.value as LanternAnswer,
    open: faded || scene.reduced ? 1 : ringOpen(age),
    shade: faded ? 0.75 : scene.reduced ? clamp01(age / 0.4) : easeOut((age - 0.45) / 1.1),
    unshaded: !!scene.members,
  };
}

/** The latest lantern, live: lit on its pad, the ring blooming open, the shade washing in. */
export function drawLiveLantern(stage: PondStage, probe: ProbeMark, scene: Scene) {
  const age = scene.now - probe.time;
  const light = lightFor(stage, probe, scene, age, false);
  if (light) lightOnWater(stage, light, light.answer === "on" ? squaresOnRing(stage.cam, probe.at, probe.reach ?? 0) : [], scene.now, false);
  const mark = markFor(probe, scene, "snark");
  if (mark?.kind === "clue" && !(probe.reach ?? 0)) {
    // A ring of 0 on the wrong square: a look straight down, and nothing there.
    const p = project(stage.cam, cellGround(stage.cam, probe.at).sx, cellGround(stage.cam, probe.at).sy);
    glow(stage.ctx, p.x, p.y, scaleAt(stage.cam, cellGround(stage.cam, probe.at).sy) * 0.7, warmOf(stage.pal.night), 0.6 * clamp01(age / 0.4));
  }
  if (mark?.kind === "found") return;
  lanternOnPad(stage, cellGround(stage.cam, probe.at), clamp01(age / 0.3), scene.now, scene.reduced);
}

/** An earlier lantern: its shade (in a hunt), a quiet ring, and the lantern put out with its number. Drawn into the settled layer. */
export function drawOldLantern(stage: PondStage, probe: ProbeMark, scene: Scene) {
  const light = lightFor(stage, probe, scene, 99, true);
  if (light) lightOnWater(stage, light, [], 0, true);
  if (markFor(probe, scene, "snark")?.kind === "found") return;
  const base = lanternOnPad(stage, cellGround(stage.cam, probe.at), 0, 0, true, false);
  pill(stage, String(probe.number), { x: base.x + 22 * stage.u, y: base.y + 8 * stage.u }, warmOf(stage.pal.night), 18);
}

/** A lantern being set down: unlit on its pad, its ring dashed out at the chosen reach, a knob to drag it by. */
export function drawLanternPlan(stage: PondStage, plan: { at: Cell; reach: number }, now: number, reduced: boolean) {
  const { ctx, cam, pal, u } = stage;
  const g = cellGround(cam, plan.at);
  const r = toUnits(cam, plan.reach);
  const warm = warmOf(pal.night);
  if (r > 0) {
    ctx.save();
    ctx.setLineDash([10 * u, 9 * u]);
    ctx.lineDashOffset = reduced ? 0 : -now * 18 * u;
    ctx.lineCap = "round";
    strokeGroundRing(ctx, cam, g.sx, g.sy, r, 2.6 * u, rgba(warm, 0.95), 48);
    ctx.restore();
    // The knob, up and to the right on the ring, and a ruler of whole squares back to the lantern.
    const a = Math.PI * 0.32;
    const knob = project(cam, g.sx + Math.cos(a) * r, g.sy + Math.sin(a) * r);
    for (let s = 1; s < plan.reach; s++) {
      const p = project(cam, g.sx + Math.cos(a) * toUnits(cam, s), g.sy + Math.sin(a) * toUnits(cam, s));
      ctx.fillStyle = rgba(warm, 0.9);
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3 * u, 0, Math.PI * 2);
      ctx.fill();
    }
    glow(ctx, knob.x, knob.y, 22 * u, warm, 0.7);
    ctx.fillStyle = pal.night ? "#ffe7b0" : "#7a5226";
    ctx.beginPath();
    ctx.arc(knob.x, knob.y, 8 * u, 0, Math.PI * 2);
    ctx.fill();
    pill(stage, `ring ${plan.reach}`, { x: knob.x + 44 * u, y: knob.y - 16 * u }, warm, 19);
  } else {
    const p = project(cam, g.sx, g.sy);
    pill(stage, "ring 0: look right here", { x: p.x + 90 * u, y: p.y - 48 * u }, warm, 18);
  }
  lanternOnPad(stage, g, 0.25, now, reduced);
}
