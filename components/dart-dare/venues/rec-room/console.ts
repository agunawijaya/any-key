import { vec, type Camera, type Vec3 } from "../../scene/camera";
import { facing, fillPoly, hash, inPlane, level, mixHex, trace, type Ctx } from "../paint";
import { CONSOLE } from "./layout";
import type { RoomPalette } from "./palette";
import type { RoomMood } from "./room";

/*
 * The long walnut hi-fi console under the cork board: speaker grilles at the
 * ends, sliding doors in the middle, and on top the record player (lid up,
 * a record turning), a stack of magazines and room at the end for the lava
 * lamp. When a dart misses, the needle jumps a groove.
 */

export type ConsoleMood = RoomMood & { sinceMiss: number | null };

const TURNTABLE = { x0: -0.86, x1: -0.3, z0: 3.97, z1: 4.31, height: 0.09 };
const PLATTER = { x: -0.62, z: 4.14, radius: 0.15 };
const ARM_PIVOT = vec(-0.38, CONSOLE.top + TURNTABLE.height + 0.03, 4.25);

/** A horizontal circle as a polygon, for discs seen from above. */
const disc = (x: number, y: number, z: number, r: number, n = 36): Vec3[] =>
  Array.from({ length: n }, (_, i) => vec(x + Math.cos((i / n) * Math.PI * 2) * r, y, z + Math.sin((i / n) * Math.PI * 2) * r));

export function paintConsole(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: ConsoleMood) {
  const { x0, x1, top, front, back } = CONSOLE;
  // The top, seen from a little above, with a long reflection of the room in its varnish.
  fillPoly(ctx, camera, level(x0, front, x1, back, top), pal.cabinetTop);
  const a = camera.project(vec(0, top, back));
  const b = camera.project(vec(0, top, front));
  const sheen = ctx.createLinearGradient(0, a.y, 0, b.y);
  sheen.addColorStop(0, mood.dark ? "rgba(255,200,140,0.04)" : "rgba(255,235,200,0.16)");
  sheen.addColorStop(1, "rgba(0,0,0,0.18)");
  fillPoly(ctx, camera, level(x0, front, x1, back, top), sheen);
  paintFront(ctx, camera, pal, mood);
  paintMagazines(ctx, camera, mood);
  paintTurntable(ctx, camera, pal, mood);
}

function paintFront(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  const { x0, x1, top, front } = CONSOLE;
  fillPoly(ctx, camera, facing(x0, 0, x1, top, front), pal.cabinet);
  // A lip under the top and a dark plinth.
  fillPoly(ctx, camera, facing(x0, top - 0.035, x1, top, front - 0.005), mixHex(pal.cabinetTop, "#000000", 0.15));
  for (const [g0, g1] of [
    [x0 + 0.06, -0.86],
    [0.86, x1 - 0.06],
  ])
    paintGrille(ctx, camera, pal, mood, g0, g1);
  // Two sliding doors with brass pulls.
  for (const [d0, d1] of [
    [-0.8, 0],
    [0, 0.8],
  ]) {
    const door = facing(d0 + 0.01, 0.12, d1 - 0.01, top - 0.06, front - 0.004);
    fillPoly(ctx, camera, door, mixHex(pal.cabinet, pal.cabinetTop, 0.45));
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    inPlane(ctx, camera, mood.dpr, vec((d0 + d1) / 2, (0.12 + top - 0.06) / 2, front - 0.006), () => {
      // Horizontal grain across the door.
      ctx.strokeStyle = "rgba(0,0,0,0.16)";
      ctx.lineWidth = 0.004;
      for (let i = 0; i < 9; i++) {
        const y = -0.28 + i * 0.065 + hash(i + d0) * 0.02;
        ctx.beginPath();
        ctx.moveTo(-0.39, y);
        ctx.bezierCurveTo(-0.15, y + 0.02, 0.15, y - 0.02, 0.39, y + 0.01);
        ctx.stroke();
      }
      const pullX = d0 < 0 ? 0.3 : -0.3;
      const pull = ctx.createRadialGradient(pullX - 0.006, -0.03, 0.002, pullX, -0.024, 0.03);
      pull.addColorStop(0, "#fff0c0");
      pull.addColorStop(0.5, "#c59a3e");
      pull.addColorStop(1, "#5e4210");
      ctx.fillStyle = pull;
      ctx.beginPath();
      ctx.arc(pullX, -0.024, 0.026, 0, Math.PI * 2);
      ctx.fill();
    });
  }
}

function paintGrille(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood, g0: number, g1: number) {
  const { top, front } = CONSOLE;
  const y0 = 0.1;
  const y1 = top - 0.07;
  fillPoly(ctx, camera, facing(g0, y0, g1, y1, front - 0.004), pal.grille);
  inPlane(ctx, camera, mood.dpr, vec((g0 + g1) / 2, (y0 + y1) / 2, front - 0.006), () => {
    const w = g1 - g0;
    const h = y1 - y0;
    // Woven cloth: fine ribs.
    ctx.strokeStyle = "rgba(40,20,5,0.25)";
    ctx.lineWidth = 0.003;
    for (let y = -h / 2; y < h / 2; y += 0.012) {
      ctx.beginPath();
      ctx.moveTo(-w / 2, y);
      ctx.lineTo(w / 2, y);
      ctx.stroke();
    }
    // Wooden fretwork over it: a row of pointed arches, very 1978.
    ctx.strokeStyle = mixHex(pal.cabinet, "#000000", 0.1);
    ctx.lineWidth = 0.022;
    const arches = 4;
    for (let i = 0; i < arches; i++) {
      const cx = -w / 2 + (w * (i + 0.5)) / arches;
      const half = w / arches / 2 - 0.012;
      ctx.beginPath();
      ctx.moveTo(cx - half, h / 2);
      ctx.lineTo(cx - half, -h * 0.05);
      ctx.quadraticCurveTo(cx - half, -h / 2 + 0.02, cx, -h / 2 + 0.01);
      ctx.quadraticCurveTo(cx + half, -h / 2 + 0.02, cx + half, -h * 0.05);
      ctx.lineTo(cx + half, h / 2);
      ctx.stroke();
    }
    ctx.strokeRect(-w / 2, -h / 2, w, h);
  });
}

/** Six magazines stacked a little askew; from here mostly their spines show, in six colours. */
function paintMagazines(ctx: Ctx, camera: Camera, mood: RoomMood) {
  const colours = ["#d9592b", "#2f6fb5", "#f2b33d", "#5f7a2e", "#c0392b", "#efe6d0"];
  const { top } = CONSOLE;
  let y = top;
  colours.forEach((colour, i) => {
    const turn = (hash(i * 4.4) - 0.5) * 0.18;
    const cx = 0.24 + (hash(i * 2.2) - 0.5) * 0.03;
    const cz = 4.13;
    const corner = (dx: number, dz: number) => vec(cx + dx * Math.cos(turn) - dz * Math.sin(turn), y, cz + dx * Math.sin(turn) + dz * Math.cos(turn));
    const thick = 0.011 + hash(i) * 0.006;
    const base = [corner(-0.15, -0.11), corner(0.15, -0.11), corner(0.15, 0.11), corner(-0.15, 0.11)];
    const lift = (p: Vec3) => vec(p.x, p.y + thick, p.z);
    const c = mood.dark ? mixHex(colour, "#000000", 0.55) : colour;
    fillPoly(ctx, camera, [base[0], base[1], lift(base[1]), lift(base[0])], mixHex(c, "#000000", 0.18));
    fillPoly(ctx, camera, base.map(lift), c);
    y += thick;
    if (i === colours.length - 1) {
      // The top cover's masthead and a block of picture.
      const band = [lift(corner(-0.15, 0.06)), lift(corner(0.15, 0.06)), lift(corner(0.15, 0.11)), lift(corner(-0.15, 0.11))];
      fillPoly(ctx, camera, band, mood.dark ? "#4a1a10" : "#b03a2e");
      const pic = [lift(corner(-0.11, -0.08)), lift(corner(0.11, -0.08)), lift(corner(0.11, 0.04)), lift(corner(-0.11, 0.04))];
      fillPoly(ctx, camera, pic, mood.dark ? "#1c2a3a" : "#3c6fb6");
    }
  });
}

function paintTurntable(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: ConsoleMood) {
  const { x0, x1, z0, z1, height } = TURNTABLE;
  const base = CONSOLE.top;
  const deck = base + height;
  // The smoked lid, propped open against the wall.
  const lid = facing(x0 + 0.01, deck, x1 - 0.01, deck + 0.36, z1 + 0.02);
  fillPoly(ctx, camera, lid, mood.dark ? "rgba(40,30,30,0.45)" : "rgba(70,50,45,0.35)");
  ctx.strokeStyle = mood.dark ? "rgba(255,220,180,0.12)" : "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1;
  ctx.stroke();
  // The plinth: front face in wood, top in brushed aluminium.
  fillPoly(ctx, camera, facing(x0, base, x1, deck, z0), mixHex(pal.cabinet, "#000000", 0.2));
  fillPoly(ctx, camera, level(x0, z0, x1, z1, deck), mood.dark ? "#4a4842" : "#bdb8ac");
  // The record, turning at 33⅓: a light streak in the grooves and the label's mark go round.
  const spin = mood.reducedMotion ? 0 : mood.time * 3.49;
  // With reduced motion the record stands still and the needle stays in its groove.
  const skip = needleSkip(mood.reducedMotion ? null : mood.sinceMiss);
  const y = deck + 0.012 + skip.wobble;
  fillPoly(ctx, camera, disc(PLATTER.x, deck + 0.006, PLATTER.z, PLATTER.radius + 0.006), mood.dark ? "#2a2a2a" : "#6b6b6b");
  fillPoly(ctx, camera, disc(PLATTER.x, y, PLATTER.z, PLATTER.radius), "#141214");
  ctx.strokeStyle = "rgba(255,255,255,0.06)";
  ctx.lineWidth = 0.8;
  for (let r = PLATTER.radius - 0.012; r > 0.05; r -= 0.014) {
    trace(ctx, camera, disc(PLATTER.x, y, PLATTER.z, r));
    ctx.stroke();
  }
  const shine = [0, 1].map((k) => spin + k * Math.PI);
  ctx.strokeStyle = mood.dark ? "rgba(255,200,150,0.12)" : "rgba(255,255,255,0.28)";
  ctx.lineWidth = 2;
  for (const s of shine) {
    trace(ctx, camera, [vec(PLATTER.x + Math.cos(s) * 0.06, y, PLATTER.z + Math.sin(s) * 0.06), vec(PLATTER.x + Math.cos(s) * 0.14, y, PLATTER.z + Math.sin(s) * 0.14)], false);
    ctx.stroke();
  }
  fillPoly(ctx, camera, disc(PLATTER.x, y + 0.001, PLATTER.z, 0.045, 20), mood.dark ? "#7a2a1c" : "#e0533d");
  trace(ctx, camera, [vec(PLATTER.x, y + 0.002, PLATTER.z), vec(PLATTER.x + Math.cos(spin) * 0.04, y + 0.002, PLATTER.z + Math.sin(spin) * 0.04)], false);
  ctx.strokeStyle = "#f6e6c8";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  paintTonearm(ctx, camera, mood, skip);
}

/** After a miss the stylus jumps: a hop up and out, a few bounces, then it finds its groove again. */
function needleSkip(since: number | null) {
  if (since === null || since > 1.4) return { hop: 0, swing: 0, wobble: 0 };
  const settle = Math.exp(-since * 4);
  return { hop: Math.abs(Math.sin(since * 18)) * 0.025 * settle, swing: 0.12 * settle, wobble: Math.sin(since * 40) * 0.003 * settle };
}

function paintTonearm(ctx: Ctx, camera: Camera, mood: RoomMood, skip: ReturnType<typeof needleSkip>) {
  const deck = CONSOLE.top + TURNTABLE.height;
  const angle = 2.45 + skip.swing;
  const head = vec(ARM_PIVOT.x + Math.cos(angle) * 0.23, deck + 0.025 + skip.hop, ARM_PIVOT.z + Math.sin(angle) * 0.23);
  const weight = vec(ARM_PIVOT.x - Math.cos(angle) * 0.06, ARM_PIVOT.y, ARM_PIVOT.z - Math.sin(angle) * 0.06);
  fillPoly(ctx, camera, disc(ARM_PIVOT.x, deck + 0.002, ARM_PIVOT.z, 0.025, 14), mood.dark ? "#303030" : "#8a8a8a");
  ctx.lineCap = "round";
  trace(ctx, camera, [weight, ARM_PIVOT, head], false);
  ctx.strokeStyle = mood.dark ? "#9a9890" : "#e8e6e0";
  ctx.lineWidth = Math.max(1.5, camera.project(ARM_PIVOT).scale * 0.008);
  ctx.stroke();
  const w = camera.project(weight);
  ctx.fillStyle = mood.dark ? "#4a4a48" : "#3a3a3a";
  ctx.beginPath();
  ctx.arc(w.x, w.y, Math.max(2, w.scale * 0.018), 0, Math.PI * 2);
  ctx.fill();
  const h = camera.project(head);
  ctx.fillStyle = mood.dark ? "#2a2a2a" : "#1a1a1a";
  ctx.fillRect(h.x - h.scale * 0.015, h.y - h.scale * 0.008, h.scale * 0.03, h.scale * 0.016);
}
