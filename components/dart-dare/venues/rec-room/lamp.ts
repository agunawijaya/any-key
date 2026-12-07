import { BOARD_CENTRE, BOARD_RADIUS } from "../../scene/layout";
import { add, cross, normalize, scale, sub, vec, type Camera, type Vec3 } from "../../scene/camera";
import { convexHull, glow, mixHex, trace, type Ctx } from "../paint";
import { CORK } from "./layout";
import type { RoomMood } from "./room";

/*
 * A swing-arm desk lamp clamped to the top of the cork board, its enamel
 * shade aimed at the target. By night it is the light the game is played
 * by: a warm pool on the board and a faint cone of light through the dust.
 */

const CLAMP = vec(-1.4, CORK.y1 + CORK.frame, CORK.z - 0.03);
const ELBOW = vec(-1.56, 3.34, 4.1);
const HEAD = vec(-1.3, 3.2, 3.86);
const AIM = normalize(sub(vec(BOARD_CENTRE.x, BOARD_CENTRE.y + 0.15, BOARD_CENTRE.z), HEAD));
const MOUTH = 0.11;
const DEPTH = 0.17;

/** Points round the shade's open mouth. */
function mouthRing(): Vec3[] {
  const side = normalize(cross(AIM, vec(0, 1, 0)));
  const up = cross(side, AIM);
  const centre = add(HEAD, scale(AIM, DEPTH));
  return Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return add(centre, add(scale(side, Math.cos(a) * MOUTH), scale(up, Math.sin(a) * MOUTH)));
  });
}

/** The pool of lamplight on the cork, under the board (painted with the wall). */
export function paintLampPool(ctx: Ctx, camera: Camera, mood: RoomMood) {
  if (!mood.dark) return;
  const c = camera.project(vec(BOARD_CENTRE.x, BOARD_CENTRE.y + 0.1, CORK.z));
  const r = BOARD_RADIUS * 2.1 * c.scale;
  glow(ctx, c.x, c.y, r, "255,186,110", 0.42);
  glow(ctx, c.x, c.y - r * 0.1, r * 0.6, "255,214,160", 0.22);
}

export function paintLamp(ctx: Ctx, camera: Camera, mood: RoomMood) {
  if (mood.dark) paintLightCone(ctx, camera);
  const metal = mood.dark ? "#55524c" : "#b8b4aa";
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  // The clamp, the two arms and their springs.
  const c = camera.project(CLAMP);
  ctx.fillStyle = mood.dark ? "#2a2826" : "#5a5650";
  ctx.fillRect(c.x - c.scale * 0.03, c.y - c.scale * 0.03, c.scale * 0.06, c.scale * 0.09);
  trace(ctx, camera, [CLAMP, ELBOW, HEAD], false);
  ctx.strokeStyle = metal;
  ctx.lineWidth = Math.max(2, c.scale * 0.011);
  ctx.stroke();
  for (const [a, b] of [
    [CLAMP, ELBOW],
    [ELBOW, HEAD],
  ]) {
    const points: Vec3[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = 0.2 + (i / 14) * 0.6;
      const p = add(a, scale(sub(b, a), t));
      points.push(add(p, vec(0, 0.012 * (i % 2 ? 1 : -1), 0.012 * (i % 2 ? -1 : 1))));
    }
    trace(ctx, camera, points, false);
    ctx.strokeStyle = mood.dark ? "#6a665e" : "#d8d4ca";
    ctx.lineWidth = Math.max(1, c.scale * 0.004);
    ctx.stroke();
  }
  paintShade(ctx, camera, mood);
}

function paintShade(ctx: Ctx, camera: Camera, mood: RoomMood) {
  const ring = mouthRing();
  const back = add(HEAD, scale(AIM, -0.03));
  const pts = [back, ...ring].map((p) => camera.project(p));
  // The silhouette of a cone is the hull of its tip and its mouth.
  const hull = convexHull(pts);
  const enamel = mood.dark ? "#5a2418" : "#c2412a";
  const a = camera.project(back);
  const b = camera.project(add(HEAD, scale(AIM, DEPTH)));
  const shine = ctx.createLinearGradient(a.x - 30, a.y, b.x + 30, b.y);
  shine.addColorStop(0, mixHex(enamel, "#000000", 0.3));
  shine.addColorStop(0.45, mixHex(enamel, "#ffffff", mood.dark ? 0.08 : 0.35));
  shine.addColorStop(1, mixHex(enamel, "#000000", 0.35));
  ctx.beginPath();
  hull.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
  ctx.fillStyle = shine;
  ctx.fill();
  // Looking up into the mouth: the white inside, and the bulb burning at night.
  trace(ctx, camera, ring);
  ctx.fillStyle = mood.dark ? "#fff2d0" : "#e8e2d6";
  ctx.fill();
  ctx.strokeStyle = mixHex(enamel, "#000000", 0.4);
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (mood.dark) {
    const m = camera.project(add(HEAD, scale(AIM, DEPTH)));
    glow(ctx, m.x, m.y, 0.35 * m.scale, "255,220,160", 0.55);
  }
}

/** The lamp's beam through the dusty air, from the shade's mouth to the board. */
function paintLightCone(ctx: Ctx, camera: Camera) {
  const mouth = camera.project(add(HEAD, scale(AIM, DEPTH)));
  const board = camera.project(BOARD_CENTRE);
  const r = BOARD_RADIUS * 1.25 * board.scale;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // The beam fades out before its far edge, so it never draws a line across the board.
  const end = { x: board.x + (board.x - mouth.x) * 0.3, y: board.y + (board.y - mouth.y) * 0.3 };
  const g = ctx.createLinearGradient(mouth.x, mouth.y, end.x, end.y);
  g.addColorStop(0, "rgba(255,220,160,0.11)");
  g.addColorStop(0.55, "rgba(255,220,160,0.04)");
  g.addColorStop(0.85, "rgba(255,220,160,0)");
  ctx.fillStyle = g;
  const across = Math.atan2(end.y - mouth.y, end.x - mouth.x) + Math.PI / 2;
  for (let k = 0; k < 4; k++) {
    const spread = r * (0.75 + k * 0.18);
    const w = mouth.scale * MOUTH * (0.8 + k * 0.2);
    const dx = Math.cos(across);
    const dy = Math.sin(across);
    ctx.beginPath();
    ctx.moveTo(mouth.x - dx * w, mouth.y - dy * w);
    ctx.lineTo(mouth.x + dx * w, mouth.y + dy * w);
    ctx.lineTo(end.x + dx * spread * 1.3, end.y + dy * spread * 1.3);
    ctx.lineTo(end.x - dx * spread * 1.3, end.y - dy * spread * 1.3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
