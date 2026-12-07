import { cross, dot, normalize, sub, vec, type Camera } from "../../scene/camera";
import { BOARD_CENTRE } from "../../scene/layout";
import { fillPoly, mixHex, trace, type Ctx } from "../paint";
import { BULKHEAD_Z, corner, glassOf, INNER, onFace, OUTER, OUTER_Z } from "./layout";
import type { StationPalette } from "./palette";

/*
 * The dome around the board: eight window faces sloping back towards the
 * thrower, each a thick frame round its glass, and beyond them the module's
 * own walls in the corners of the view. The view outside is painted by the
 * caller, clipped to the glass.
 */

export type ModuleMood = { dark: boolean; time: number; dpr: number; reducedMotion: boolean };

/** Sunlight comes from up and to the right; by night only the module's panels light anything. */
const SUN = normalize(vec(-0.5, -0.7, 0.5));

/** The module's walls, filling the corners of the view beyond the dome's rim. */
export function paintModuleWalls(ctx: Ctx, camera: Camera, pal: StationPalette, mood: ModuleMood) {
  const { width, height } = camera;
  const c = camera.project(BOARD_CENTRE);
  const g = ctx.createRadialGradient(c.x, c.y, height * 0.4, c.x, c.y, height * 1.2);
  g.addColorStop(0, pal.module);
  g.addColorStop(1, pal.moduleShade);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
  // Equipment panels around the rim: a ring of rectangles with a seam between each.
  for (let i = 0; i < 16; i++) {
    const a0 = (i / 16) * Math.PI * 2 + 0.04;
    const a1 = ((i + 1) / 16) * Math.PI * 2 - 0.04;
    const at = (a: number, r: number, z: number) => vec(BOARD_CENTRE.x + Math.cos(a) * r, BOARD_CENTRE.y + Math.sin(a) * r, z);
    const panel = [at(a0, OUTER + 0.1, OUTER_Z), at(a1, OUTER + 0.1, OUTER_Z), at(a1, OUTER + 1.6, OUTER_Z - 1.1), at(a0, OUTER + 1.6, OUTER_Z - 1.1)];
    fillPoly(ctx, camera, panel, mixHex(pal.module, i % 3 === 0 ? pal.moduleShade : "#ffffff", mood.dark ? 0.15 : 0.12));
    ctx.strokeStyle = mood.dark ? "rgba(0,0,0,0.5)" : "rgba(40,50,60,0.35)";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

/** The eight window faces and their frames; `outside` paints what is seen through the glass. */
export function paintWindowRing(ctx: Ctx, camera: Camera, pal: StationPalette, mood: ModuleMood, outside: () => void) {
  for (let i = 0; i < 8; i++) {
    const face = [corner(i, INNER, BULKHEAD_Z), corner(i + 1, INNER, BULKHEAD_Z), corner(i + 1, OUTER, OUTER_Z), corner(i, OUTER, OUTER_Z)];
    const normal = normalize(cross(sub(face[1], face[0]), sub(face[3], face[0])));
    const lit = mood.dark ? 0 : Math.max(0, -dot(normal, SUN));
    fillPoly(ctx, camera, face, mixHex(pal.frameShade, pal.frame, mood.dark ? 0.35 : 0.3 + lit * 0.7));
    // Each face darkens towards the rim, away from the light on the bulkhead; by night the lower ones catch the Earth's glow.
    const inner = camera.project(onFace(i, 0.5, 0));
    const outer = camera.project(onFace(i, 0.5, 1));
    const depth = ctx.createLinearGradient(inner.x, inner.y, outer.x, outer.y);
    const earthshine = mood.dark && Math.sin(((i + 1) * Math.PI) / 4) < 0 ? "rgba(70,120,200,0.14)" : "rgba(0,0,0,0)";
    depth.addColorStop(0, earthshine);
    depth.addColorStop(1, mood.dark ? "rgba(0,0,0,0.35)" : "rgba(40,50,70,0.22)");
    fillPoly(ctx, camera, face, depth);
  }
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    glassOf(i).forEach((p, k) => {
      const q = camera.project(p);
      if (k === 0) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
    });
    ctx.closePath();
  }
  ctx.clip();
  outside();
  ctx.restore();
  for (let i = 0; i < 8; i++) paintGlassEdge(ctx, camera, pal, mood, i);
  paintRim(ctx, camera, pal, mood);
}

/** Each pane: a dark gasket, bolts all round, and a faint reflection of the module in the glass. */
function paintGlassEdge(ctx: Ctx, camera: Camera, pal: StationPalette, mood: ModuleMood, i: number) {
  const glass = glassOf(i);
  trace(ctx, camera, glass);
  ctx.strokeStyle = pal.frameEdge;
  ctx.lineWidth = Math.max(2, camera.project(glass[0]).scale * 0.02);
  ctx.stroke();
  const a = camera.project(glass[0]);
  const b = camera.project(glass[2]);
  ctx.save();
  trace(ctx, camera, glass);
  ctx.clip();
  const sheen = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  sheen.addColorStop(0.3, "rgba(255,255,255,0)");
  sheen.addColorStop(0.42, mood.dark ? "rgba(120,170,255,0.06)" : "rgba(255,255,255,0.12)");
  sheen.addColorStop(0.5, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(Math.min(a.x, b.x) - 400, Math.min(a.y, b.y) - 400, Math.abs(b.x - a.x) + 800, Math.abs(b.y - a.y) + 800);
  ctx.restore();
  ctx.fillStyle = mood.dark ? "#3a4252" : "#8a929e";
  for (const [s, t] of [
    [0.06, 0.07],
    [0.5, 0.07],
    [0.94, 0.07],
    [0.03, 0.5],
    [0.97, 0.5],
    [0.05, 0.92],
    [0.5, 0.92],
    [0.95, 0.92],
  ]) {
    const p = camera.project(onFace(i, s, t));
    ctx.beginPath();
    ctx.arc(p.x, p.y, Math.max(1.5, p.scale * 0.016), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** The thick ring where the dome meets the module, nearest the thrower. */
function paintRim(ctx: Ctx, camera: Camera, pal: StationPalette, mood: ModuleMood) {
  for (let i = 0; i < 8; i++) {
    const band = [corner(i, OUTER, OUTER_Z), corner(i + 1, OUTER, OUTER_Z), corner(i + 1, OUTER + 0.22, OUTER_Z - 0.04), corner(i, OUTER + 0.22, OUTER_Z - 0.04)];
    fillPoly(ctx, camera, band, mixHex(pal.frame, pal.frameShade, mood.dark ? 0.5 : 0.25));
  }
}
