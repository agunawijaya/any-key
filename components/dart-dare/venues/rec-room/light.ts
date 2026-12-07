import { add, normalize, scale, vec, type Camera, type Vec3 } from "../../scene/camera";
import { convexHull, hash, type Ctx } from "../paint";
import { ROOM, WINDOW } from "./layout";
import type { RoomMood } from "./room";

/*
 * The air in the room. By day a shaft of afternoon sun slants down from the
 * high window with dust turning in it; by night the room falls away into
 * the dark around its three lights.
 */

const SUN = normalize(vec(0.5, -0.72, -0.48));
const SHAFT = 4.1;

/** The window opening, where the shaft starts. */
const OPENING: Vec3[] = [vec(WINDOW.x0, WINDOW.y0, ROOM.wall), vec(WINDOW.x1, WINDOW.y0, ROOM.wall), vec(WINDOW.x1, WINDOW.y1, ROOM.wall), vec(WINDOW.x0, WINDOW.y1, ROOM.wall)];

export function paintSunShaft(ctx: Ctx, camera: Camera, mood: RoomMood) {
  const far = OPENING.map((p) => add(p, scale(SUN, SHAFT)));
  const near = OPENING.map((p) => add(p, scale(SUN, 0.1)));
  const start = camera.project(near[2]);
  const end = camera.project(add(OPENING[0], scale(SUN, SHAFT)));
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  // Nested hulls, each a little narrower and brighter, give the beam soft edges.
  for (let k = 0; k < 4; k++) {
    const shrink = k * 0.06;
    const inset = (p: Vec3, i: number) => {
      const cx = (WINDOW.x0 + WINDOW.x1) / 2;
      const cy = (WINDOW.y0 + WINDOW.y1) / 2;
      return vec(p.x + (cx - OPENING[i].x) * shrink * 2, p.y + (cy - OPENING[i].y) * shrink * 2, p.z);
    };
    const hull = convexHull([...near.map(inset), ...far.map(inset)].map((p) => camera.project(p)));
    const g = ctx.createLinearGradient(start.x, start.y, end.x, end.y);
    g.addColorStop(0, "rgba(255,236,190,0.13)");
    g.addColorStop(0.55, "rgba(255,220,160,0.06)");
    g.addColorStop(1, "rgba(255,210,150,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    hull.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  }
  paintDust(ctx, camera, mood);
  ctx.restore();
}

/** Specks of dust drifting down the beam and turning, catching the light as they go. */
function paintDust(ctx: Ctx, camera: Camera, mood: RoomMood) {
  const t = mood.reducedMotion ? 0 : mood.time;
  for (let i = 0; i < 110; i++) {
    const u = hash(i * 1.71);
    const v = hash(i * 3.33 + 1);
    const along = (hash(i * 5.17 + 2) + t * (0.006 + hash(i) * 0.01)) % 1;
    const base = vec(WINDOW.x0 + (WINDOW.x1 - WINDOW.x0) * u, WINDOW.y0 + (WINDOW.y1 - WINDOW.y0) * v, ROOM.wall);
    const wobble = vec(Math.sin(t * 0.7 + i) * 0.03, Math.sin(t * 0.5 + i * 2) * 0.03, 0);
    const p = camera.project(add(add(base, scale(SUN, 0.15 + along * SHAFT * 0.8)), wobble));
    if (p.depth <= camera.near) continue;
    const twinkle = 0.5 + 0.5 * Math.sin(t * (1.5 + hash(i * 7) * 2) + i);
    const fade = Math.sin(Math.PI * along);
    ctx.fillStyle = `rgba(255,246,220,${0.75 * twinkle * fade})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(0.7, p.scale * (0.0035 + hash(i * 9) * 0.004)), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The last word on light: a warm afternoon wash by day, deep corners by night. */
export function paintGrade(ctx: Ctx, camera: Camera, mood: RoomMood) {
  const { width, height } = camera;
  if (mood.dark) {
    const v = ctx.createRadialGradient(width * 0.52, height * 0.55, height * 0.3, width * 0.5, height * 0.5, height * 1.05);
    v.addColorStop(0, "rgba(6,3,0,0)");
    v.addColorStop(1, "rgba(6,3,0,0.7)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, width, height);
    return;
  }
  const win = camera.project(vec((WINDOW.x0 + WINDOW.x1) / 2, (WINDOW.y0 + WINDOW.y1) / 2, ROOM.wall));
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const wash = ctx.createRadialGradient(win.x, win.y, 0, win.x, win.y, height * 1.1);
  wash.addColorStop(0, "rgba(255,220,160,0.16)");
  wash.addColorStop(1, "rgba(255,220,160,0)");
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
  const v = ctx.createRadialGradient(width / 2, height * 0.5, height * 0.45, width / 2, height * 0.5, height * 1.1);
  v.addColorStop(0, "rgba(60,25,5,0)");
  v.addColorStop(1, "rgba(60,25,5,0.28)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, width, height);
}
