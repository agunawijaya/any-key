import { vec, type Camera } from "../../scene/camera";
import { facing, fillPoly, hash, inPlane, level, mixHex, sideways, trace, type Ctx } from "../paint";
import { ROOM, WINDOW } from "./layout";
import type { RoomPalette } from "./palette";

/*
 * The room itself: a beamed ceiling, walnut panelling on three walls and the
 * small window up by the ceiling, where the garden is at eye level for the
 * grass. Planks and beams are traced corner by corner, so they keep their
 * perspective when the follow camera flies past them.
 */

export type RoomMood = { dark: boolean; time: number; dpr: number; reducedMotion: boolean };

/** Plank edges across the back wall: sheets of panelling grooved at uneven widths, as the real ones were. */
const PLANK_EDGES = (() => {
  const edges = [ROOM.left];
  for (let i = 0, x = ROOM.left; x < ROOM.right; i++) {
    x += 0.15 + hash(i * 3.17) * 0.13;
    edges.push(Math.min(x, ROOM.right));
  }
  return edges;
})();

const BEAMS = [-2.75, -1.95, -1.15, -0.35, 0.45, 1.25, 2.05, 2.85];
const BEAM_WIDTH = 0.13;
const BEAM_DEPTH = 0.17;

export function paintCeiling(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  const { left, right, ceiling, near, wall } = ROOM;
  fillPoly(ctx, camera, level(left, near, right, wall, ceiling), pal.ceiling);
  // Boards between the beams run front to back.
  ctx.strokeStyle = mixHex(pal.ceiling, pal.beamSide, 0.35);
  ctx.lineWidth = 1;
  for (let x = left + 0.1; x < right; x += 0.2) {
    trace(ctx, camera, [vec(x, ceiling, near), vec(x, ceiling, wall)], false);
    ctx.stroke();
  }
  // Beams from the outside in, so the nearer side faces overlap the farther ones properly.
  const order = [...BEAMS].sort((a, b) => Math.abs(b) - Math.abs(a));
  for (const x of order) {
    const low = ceiling - BEAM_DEPTH;
    const side = x < 0 ? x + BEAM_WIDTH / 2 : x - BEAM_WIDTH / 2;
    fillPoly(ctx, camera, sideways(near, low, wall, ceiling, side), pal.beamSide);
    fillPoly(ctx, camera, level(x - BEAM_WIDTH / 2, near, x + BEAM_WIDTH / 2, wall, low), pal.beam);
  }
  // The far end of the ceiling is lit by the room; the near end falls into shadow.
  const far = camera.project(vec(0, ceiling, wall));
  const shade = ctx.createLinearGradient(0, 0, 0, far.y);
  shade.addColorStop(0, mood.dark ? "rgba(4,2,0,0.72)" : "rgba(40,20,5,0.55)");
  shade.addColorStop(1, mood.dark ? "rgba(4,2,0,0.15)" : "rgba(40,20,5,0)");
  ctx.save();
  trace(ctx, camera, [vec(left, ceiling, near), vec(right, ceiling, near), vec(right, ceiling, wall), vec(left, ceiling, wall)]);
  ctx.clip();
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, camera.width, far.y + 2);
  ctx.restore();
}

export function paintWalls(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  paintSideWall(ctx, camera, pal, ROOM.left, mood);
  paintSideWall(ctx, camera, pal, ROOM.right, mood);
  paintBackWall(ctx, camera, pal, mood);
  paintCorners(ctx, camera, mood);
}

function paintBackWall(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  const { ceiling, wall } = ROOM;
  for (let i = 0; i < PLANK_EDGES.length - 1; i++) {
    const x0 = PLANK_EDGES[i];
    const x1 = PLANK_EDGES[i + 1];
    fillPoly(ctx, camera, facing(x0, 0, x1, ceiling, wall), mixHex(pal.plankLight, pal.plankDark, hash(i * 7.73) * 0.9));
    paintGrain(ctx, camera, pal, x0, x1, i);
  }
  // V-grooves: a dark cut with a lit lip beside it.
  for (const x of PLANK_EDGES.slice(1, -1)) {
    const a = camera.project(vec(x, 0, wall));
    const b = camera.project(vec(x, ceiling, wall));
    ctx.strokeStyle = pal.groove;
    ctx.lineWidth = Math.max(1, 0.012 * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.strokeStyle = mood.dark ? "rgba(255,200,140,0.06)" : "rgba(255,225,180,0.22)";
    ctx.lineWidth = Math.max(0.6, 0.005 * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.x + ctx.lineWidth * 2, a.y);
    ctx.lineTo(b.x + ctx.lineWidth * 2, b.y);
    ctx.stroke();
  }
  paintKnots(ctx, camera, pal, mood);
}

/** Wavy darker streaks running up each plank, the figure of the veneer. */
function paintGrain(ctx: Ctx, camera: Camera, pal: RoomPalette, x0: number, x1: number, plank: number) {
  const { ceiling, wall } = ROOM;
  const w = x1 - x0;
  ctx.strokeStyle = mixHex(pal.plankDark, pal.groove, 0.45);
  for (let k = 0; k < 4; k++) {
    const seed = plank * 13 + k;
    const at = 0.15 + hash(seed) * 0.7;
    const phase = hash(seed + 0.5) * 6.28;
    ctx.globalAlpha = 0.18 + hash(seed + 0.9) * 0.22;
    ctx.lineWidth = 0.6 + hash(seed + 0.3) * 1.2;
    const points = [];
    for (let j = 0; j <= 12; j++) {
      const y = (ceiling * j) / 12;
      const x = x0 + w * (at + Math.sin(y * 1.9 + phase) * 0.09 + Math.sin(y * 6.1 + phase * 2) * 0.03);
      points.push(vec(x, y, wall));
    }
    trace(ctx, camera, points, false);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function paintKnots(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  const knots = [
    [-2.45, 1.4],
    [-1.75, 0.55],
    [1.62, 2.86],
    [3.12, 1.05],
    [-2.9, 2.35],
  ];
  for (const [x, y] of knots) {
    inPlane(ctx, camera, mood.dpr, vec(x, y, ROOM.wall), () => {
      // A knot: a dark eye with the grain swirling round it, long and narrow like the planks.
      ctx.globalAlpha = 0.55;
      for (let r = 2; r >= 1; r--) {
        ctx.strokeStyle = mixHex(pal.plankDark, pal.groove, 0.25 + r * 0.1);
        ctx.lineWidth = 0.005;
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.008 * r + 0.006, 0.04 * r + 0.02, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = mixHex(pal.plankDark, pal.groove, 0.6);
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.007, 0.018, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }
}

function paintSideWall(ctx: Ctx, camera: Camera, pal: RoomPalette, x: number, mood: RoomMood) {
  const { near, wall, ceiling } = ROOM;
  const quad = sideways(near, 0, wall, ceiling, x);
  fillPoly(ctx, camera, quad, pal.sideWall);
  ctx.strokeStyle = pal.groove;
  for (let z = wall - 0.2; z > near; z -= 0.19 + hash(z * 9) * 0.06) {
    const a = camera.project(vec(x, 0, z));
    const b = camera.project(vec(x, ceiling, z));
    ctx.lineWidth = Math.max(1, 0.012 * a.scale);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  // Side walls turn away from the light: darker towards the thrower.
  const back = camera.project(vec(x, ceiling / 2, wall));
  const edge = x < 0 ? 0 : camera.width;
  const fade = ctx.createLinearGradient(back.x, 0, edge, 0);
  fade.addColorStop(0, mood.dark ? "rgba(3,1,0,0.35)" : "rgba(30,14,4,0.18)");
  fade.addColorStop(1, mood.dark ? "rgba(3,1,0,0.8)" : "rgba(30,14,4,0.5)");
  fillPoly(ctx, camera, quad, fade);
}

/** Soft shadow where the walls meet each other and the ceiling. */
function paintCorners(ctx: Ctx, camera: Camera, mood: RoomMood) {
  const { left, right, ceiling, wall } = ROOM;
  const lines = [
    [vec(left, 0, wall), vec(left, ceiling, wall)],
    [vec(right, 0, wall), vec(right, ceiling, wall)],
    [vec(left, ceiling, wall), vec(right, ceiling, wall)],
  ];
  ctx.save();
  ctx.lineCap = "round";
  for (const [a, b] of lines) {
    for (const [width, alpha] of [
      [26, 0.12],
      [10, 0.18],
      [3, 0.35],
    ]) {
      ctx.strokeStyle = `rgba(20,8,0,${mood.dark ? alpha * 1.4 : alpha})`;
      ctx.lineWidth = width * (camera.height / 1080);
      trace(ctx, camera, [a, b], false);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/* ---------- The window ---------- */

export function paintWindow(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  const { x0, x1, y0, y1, depth } = WINDOW;
  const wall = ROOM.wall;
  const glass = wall + depth;
  // The deep reveal of a basement wall: its underside and the far jamb show from down here.
  fillPoly(ctx, camera, [vec(x0, y1, wall), vec(x1, y1, wall), vec(x1, y1, glass), vec(x0, y1, glass)], mixHex(pal.plankDark, "#000000", mood.dark ? 0.6 : 0.45));
  fillPoly(ctx, camera, [vec(x0, y0, wall), vec(x0, y0, glass), vec(x0, y1, glass), vec(x0, y1, wall)], mixHex(pal.plankDark, "#000000", mood.dark ? 0.5 : 0.25));

  // Outside: sky, a hedge and the lawn right at the sill.
  const pane = facing(x0, y0, x1, y1, glass);
  const top = camera.project(vec(0, y1, glass));
  const bottom = camera.project(vec(0, y0, glass));
  const sky = ctx.createLinearGradient(0, top.y, 0, bottom.y);
  sky.addColorStop(0, pal.sky[0]);
  sky.addColorStop(1, pal.sky[1]);
  fillPoly(ctx, camera, pane, sky);
  ctx.save();
  trace(ctx, camera, pane);
  ctx.clip();
  paintGarden(ctx, camera, pal, mood, glass);
  ctx.restore();

  // White-painted sash bars.
  ctx.fillStyle = pal.windowFrame;
  const bar = 0.035;
  fillPoly(ctx, camera, facing((x0 + x1) / 2 - bar / 2, y0, (x0 + x1) / 2 + bar / 2, y1, glass - 0.01), pal.windowFrame);
  for (const [a, b] of [
    [x0, x0 + bar],
    [x1 - bar, x1],
  ])
    fillPoly(ctx, camera, facing(a, y0, b, y1, glass - 0.01), pal.windowFrame);
  fillPoly(ctx, camera, facing(x0, y0, x1, y0 + bar, glass - 0.01), pal.windowFrame);
  fillPoly(ctx, camera, facing(x0, y1 - bar, x1, y1, glass - 0.01), pal.windowFrame);
  // A sheen on the glass.
  ctx.save();
  trace(ctx, camera, pane);
  ctx.clip();
  const a = camera.project(vec(x0, y1, glass));
  const b = camera.project(vec(x1, y0, glass));
  const sheen = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
  sheen.addColorStop(0.2, "rgba(255,255,255,0)");
  sheen.addColorStop(0.35, mood.dark ? "rgba(160,180,255,0.08)" : "rgba(255,255,255,0.35)");
  sheen.addColorStop(0.45, "rgba(255,255,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(a.x, a.y, b.x - a.x, b.y - a.y);
  ctx.restore();

  // A painted casing round the opening, so it reads as a window in the panelling.
  const trim = 0.055;
  const casing = mixHex(pal.windowFrame, "#000000", mood.dark ? 0.2 : 0.06);
  for (const bar of [
    facing(x0 - trim, y0 - trim, x1 + trim, y0, wall - 0.01),
    facing(x0 - trim, y1, x1 + trim, y1 + trim, wall - 0.01),
    facing(x0 - trim, y0, x0, y1, wall - 0.01),
    facing(x1, y0, x1 + trim, y1, wall - 0.01),
  ])
    fillPoly(ctx, camera, bar, casing);
  fillPoly(ctx, camera, facing(x0 - trim * 1.6, y0 - trim * 1.5, x1 + trim * 1.6, y0 - trim * 0.6, wall - 0.012), mixHex(casing, "#000000", 0.12));
  // Café curtain valance in burnt-orange gingham across the top.
  paintValance(ctx, camera, pal, mood);
}

function paintGarden(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood, z: number) {
  const { x0, x1, y0 } = WINDOW;
  // A hedge, far off, then grass blades right against the glass.
  ctx.fillStyle = mood.dark ? "#0b1410" : "#5c8a3c";
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const x = x0 + ((x1 - x0) * i) / 24;
    const y = y0 + 0.2 + Math.sin(i * 1.7) * 0.025 + hash(i) * 0.03;
    const p = camera.project(vec(x, y, z));
    if (i === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  }
  const br = camera.project(vec(x1, y0 - 0.1, z));
  const bl = camera.project(vec(x0, y0 - 0.1, z));
  ctx.lineTo(br.x, br.y);
  ctx.lineTo(bl.x, bl.y);
  ctx.fill();
  if (mood.dark) {
    // A street lamp somewhere beyond the hedge.
    const lamp = camera.project(vec(x0 + (x1 - x0) * 0.72, y0 + 0.36, z));
    const g = ctx.createRadialGradient(lamp.x, lamp.y, 0, lamp.x, lamp.y, 0.3 * lamp.scale);
    g.addColorStop(0, "rgba(255,210,140,0.85)");
    g.addColorStop(0.15, "rgba(255,180,100,0.35)");
    g.addColorStop(1, "rgba(255,160,80,0)");
    ctx.fillStyle = g;
    ctx.fillRect(lamp.x - 0.3 * lamp.scale, lamp.y - 0.3 * lamp.scale, 0.6 * lamp.scale, 0.6 * lamp.scale);
  }
  ctx.strokeStyle = pal.grass;
  ctx.lineCap = "round";
  const sway = mood.reducedMotion ? 0 : Math.sin(mood.time * 0.9) * 0.008;
  for (let i = 0; i < 70; i++) {
    const x = x0 + (x1 - x0) * hash(i * 2.3);
    const h = 0.05 + hash(i * 5.1) * 0.12;
    const lean = (hash(i * 1.3) - 0.5) * 0.04 + sway * (0.5 + hash(i));
    const a = camera.project(vec(x, y0 - 0.02, z));
    const b = camera.project(vec(x + lean, y0 + h, z));
    ctx.lineWidth = Math.max(1, 0.008 * a.scale);
    ctx.globalAlpha = 0.75 + hash(i * 3.7) * 0.25;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(a.x, (a.y + b.y) / 2, b.x, b.y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function paintValance(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  const { x0, x1, y1 } = WINDOW;
  const z = ROOM.wall - 0.03;
  const w = x1 - x0 + 0.16;
  inPlane(ctx, camera, mood.dpr, vec((x0 + x1) / 2, y1 + 0.02, z), () => {
    // The rod.
    ctx.fillStyle = mood.dark ? "#5a4a30" : "#c9a45a";
    ctx.fillRect(-w / 2 - 0.03, -0.012, w + 0.06, 0.018);
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    for (let i = 0; i <= 10; i++) {
      const x = -w / 2 + (w * i) / 10;
      ctx.quadraticCurveTo(x - w / 20, 0.13, x, 0.1);
    }
    ctx.lineTo(w / 2, 0);
    ctx.closePath();
    ctx.fillStyle = pal.curtain;
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Gingham: two crossing sets of translucent stripes.
    ctx.fillStyle = "rgba(255,245,225,0.32)";
    for (let x = -w / 2; x < w / 2; x += 0.04) ctx.fillRect(x, 0, 0.02, 0.14);
    for (let y = 0; y < 0.14; y += 0.04) ctx.fillRect(-w / 2, y, w, 0.02);
    const fold = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    for (let i = 0; i <= 10; i++) fold.addColorStop(i / 10, i % 2 ? "rgba(0,0,0,0.16)" : "rgba(255,255,255,0.08)");
    ctx.fillStyle = fold;
    ctx.fillRect(-w / 2, 0, w, 0.14);
    ctx.restore();
  });
}
