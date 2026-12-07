import { vec, type Camera } from "../../scene/camera";
import { hash, inPlane, mixHex, offscreen, type Ctx } from "../paint";
import { RUG, ROOM } from "./layout";
import type { RoomPalette } from "./palette";
import type { RoomMood } from "./room";

/*
 * The soft things: a shag rug hung on the wall like everybody's was (a
 * latch-hook sunset), a beanbag slumped in the corner, and a spider plant in
 * a macramé hanger turning slowly on its cord.
 */

const rugTextures = new Map<string, HTMLCanvasElement>();
const RUG_PX = 420;

/** Rainbow arches rising off the bottom edge, outermost first, as fractions of the rug's width. */
const ARCHES = [0.6, 0.48, 0.36, 0.24];

/** The rug's pile, drawn once: the arches laid in flat, then thousands of short strands in each band's colour. */
function rugTexture(pal: RoomPalette): HTMLCanvasElement {
  const key = pal.shag.join();
  const cached = rugTextures.get(key);
  if (cached) return cached;
  const w = RUG.x1 - RUG.x0;
  const h = RUG.y1 - RUG.y0;
  const [canvas, t] = offscreen(Math.round(w * RUG_PX), Math.round(h * RUG_PX));
  const cx = canvas.width / 2;
  const cy = canvas.height * 0.97;
  const bands = [pal.shag[2], pal.shag[0], pal.shag[1], pal.shag[4]];
  const colourAt = (x: number, y: number) => {
    if (Math.hypot(x - canvas.width * 0.5, y - canvas.height * 0.2) < canvas.width * 0.12) return pal.shag[1];
    const d = Math.hypot(x - cx, y - cy) / canvas.width;
    for (let i = ARCHES.length - 1; i >= 0; i--) if (d < ARCHES[i]) return bands[i];
    return pal.shag[3];
  };
  t.fillStyle = pal.shag[3];
  t.fillRect(0, 0, canvas.width, canvas.height);
  ARCHES.forEach((r, i) => {
    t.fillStyle = bands[i];
    t.beginPath();
    t.arc(cx, cy, r * canvas.width, Math.PI, 0);
    t.fill();
  });
  // A sun over the rainbow.
  const sun = { x: canvas.width * 0.5, y: canvas.height * 0.2, r: canvas.width * 0.12 };
  t.fillStyle = pal.shag[1];
  t.beginPath();
  t.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
  t.fill();
  t.lineCap = "round";
  for (let i = 0; i < 14000; i++) {
    const x = hash(i * 1.913) * canvas.width;
    const y = hash(i * 7.31 + 2) * canvas.height;
    const angle = Math.PI / 2 + (hash(i * 3.7) - 0.5) * 1.4;
    const len = 5 + hash(i * 9.1) * 6;
    t.strokeStyle = mixHex(colourAt(x, y), hash(i * 2.9) < 0.5 ? "#000000" : "#ffffff", hash(i * 4.1) * 0.14);
    t.lineWidth = 2.2 + hash(i * 6.2) * 1.6;
    t.beginPath();
    t.moveTo(x, y);
    t.quadraticCurveTo(x + Math.cos(angle + 0.6) * len * 0.6, y + Math.sin(angle + 0.6) * len * 0.6, x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    t.stroke();
  }
  rugTextures.set(key, canvas);
  return canvas;
}

export function paintRug(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  const w = RUG.x1 - RUG.x0;
  const h = RUG.y1 - RUG.y0;
  const cx = (RUG.x0 + RUG.x1) / 2;
  const top = RUG.y1;
  inPlane(ctx, camera, mood.dpr, vec(cx, top, ROOM.wall - 0.03), () => {
    // A string over a nail, the dowel, and the rug hanging from it, with a fringe at the bottom.
    ctx.strokeStyle = mood.dark ? "#6a5a40" : "#d8c8a0";
    ctx.lineWidth = 0.006;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 0.05, -0.02);
    ctx.lineTo(0, -0.2);
    ctx.lineTo(w / 2 - 0.05, -0.02);
    ctx.stroke();
    ctx.fillStyle = mood.dark ? "#2a1a0e" : "#3a2414";
    ctx.beginPath();
    ctx.arc(0, -0.2, 0.012, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(-w / 2 + 0.03, 0.03, w, h);
    ctx.drawImage(rugTexture(pal), -w / 2, 0.01, w, h);
    ctx.strokeStyle = pal.shag[2];
    ctx.lineWidth = 0.008;
    for (let x = -w / 2 + 0.02; x < w / 2; x += 0.035) {
      ctx.beginPath();
      ctx.moveTo(x, h);
      ctx.lineTo(x + Math.sin(x * 40) * 0.01, h + 0.07);
      ctx.stroke();
    }
    const dowel = ctx.createLinearGradient(0, -0.02, 0, 0.03);
    dowel.addColorStop(0, mood.dark ? "#6a4424" : "#c98a4a");
    dowel.addColorStop(1, mood.dark ? "#2a1608" : "#6a3a18");
    ctx.fillStyle = dowel;
    ctx.fillRect(-w / 2 - 0.05, -0.015, w + 0.1, 0.04);
  });
}

export const BEANBAG = vec(2.5, 0, 4.12);

/** A vinyl beanbag that somebody has just got up from: two lumps and a hollow between them. */
export function paintBeanbag(ctx: Ctx, camera: Camera, pal: RoomPalette, mood: RoomMood) {
  inPlane(ctx, camera, mood.dpr, BEANBAG, () => {
    const body = () => {
      ctx.beginPath();
      ctx.moveTo(-0.56, 0);
      ctx.bezierCurveTo(-0.62, -0.22, -0.5, -0.5, -0.3, -0.6);
      ctx.bezierCurveTo(-0.16, -0.66, -0.08, -0.56, 0.02, -0.52);
      ctx.bezierCurveTo(0.12, -0.6, 0.3, -0.66, 0.42, -0.5);
      ctx.bezierCurveTo(0.56, -0.34, 0.62, -0.16, 0.58, 0);
      ctx.closePath();
    };
    const vinyl = ctx.createLinearGradient(0, -0.66, 0, 0);
    vinyl.addColorStop(0, mixHex(pal.beanbag, "#ffffff", mood.dark ? 0.06 : 0.22));
    vinyl.addColorStop(0.5, pal.beanbag);
    vinyl.addColorStop(1, mixHex(pal.beanbag, "#000000", 0.5));
    body();
    ctx.fillStyle = vinyl;
    ctx.fill();
    ctx.save();
    body();
    ctx.clip();
    // Soft folds running down from the hollow, and the shine of vinyl on the two lumps.
    ctx.strokeStyle = mixHex(pal.beanbag, "#000000", 0.35);
    ctx.lineCap = "round";
    for (const [x0, x1, width] of [
      [0.02, -0.2, 0.03],
      [0.04, 0.22, 0.026],
      [-0.3, -0.42, 0.02],
    ]) {
      ctx.lineWidth = width;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.moveTo(x0, -0.5);
      ctx.quadraticCurveTo((x0 + x1) / 2 + 0.05, -0.3, x1, -0.08);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const [x, y, rx, ry] of [
      [-0.28, -0.52, 0.12, 0.04],
      [0.28, -0.55, 0.09, 0.03],
    ]) {
      const shine = ctx.createRadialGradient(x, y, 0, x, y, rx);
      shine.addColorStop(0, mood.dark ? "rgba(255,200,120,0.18)" : "rgba(255,250,230,0.7)");
      shine.addColorStop(1, "rgba(255,250,230,0)");
      ctx.fillStyle = shine;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, -0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    const hollow = ctx.createRadialGradient(0.02, -0.5, 0.01, 0.02, -0.46, 0.2);
    hollow.addColorStop(0, "rgba(0,0,0,0.32)");
    hollow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = hollow;
    ctx.fillRect(-0.3, -0.75, 0.6, 0.5);
    ctx.restore();
  });
}

/** Where the plant's cord meets the ceiling beam. */
const HOOK = vec(2.36, ROOM.ceiling - 0.17, 3.72);

export function paintHangingPlant(ctx: Ctx, camera: Camera, mood: RoomMood) {
  const turn = mood.reducedMotion ? 0 : Math.sin(mood.time * 0.35) * 0.03;
  inPlane(ctx, camera, mood.dpr, HOOK, () => {
    ctx.rotate(turn);
    const potTop = 0.58;
    // Four knotted cords from a ring, splitting into a diamond net around the pot.
    ctx.strokeStyle = mood.dark ? "#6e6250" : "#efe2c2";
    ctx.lineWidth = 0.007;
    ctx.lineCap = "round";
    for (const side of [-1, -0.35, 0.35, 1]) {
      ctx.beginPath();
      ctx.moveTo(0, 0.03);
      ctx.quadraticCurveTo(side * 0.06, 0.3, side * 0.14, potTop + 0.02);
      ctx.lineTo(side * 0.13, potTop + 0.2);
      ctx.stroke();
    }
    ctx.fillStyle = mood.dark ? "#6e6250" : "#efe2c2";
    for (const side of [-1, -0.35, 0.35, 1])
      for (const y of [0.16, 0.24, 0.32]) {
        ctx.beginPath();
        ctx.arc(side * 0.06 * (y / 0.3) * 1.6, y, 0.011, 0, Math.PI * 2);
        ctx.fill();
      }
    ctx.strokeStyle = mood.dark ? "#3a3020" : "#8a7a5a";
    ctx.lineWidth = 0.01;
    ctx.beginPath();
    ctx.arc(0, 0.02, 0.025, 0, Math.PI * 2);
    ctx.stroke();
    // The pot: terracotta, a rolled rim.
    const clay = ctx.createLinearGradient(-0.13, 0, 0.13, 0);
    clay.addColorStop(0, mood.dark ? "#4a2010" : "#a4512a");
    clay.addColorStop(0.4, mood.dark ? "#6a3018" : "#d47a46");
    clay.addColorStop(1, mood.dark ? "#2a1008" : "#7a3418");
    ctx.fillStyle = clay;
    ctx.beginPath();
    ctx.moveTo(-0.13, potTop);
    ctx.lineTo(0.13, potTop);
    ctx.lineTo(0.1, potTop + 0.18);
    ctx.lineTo(-0.1, potTop + 0.18);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(-0.145, potTop - 0.035, 0.29, 0.045);
    paintSpiderPlant(ctx, potTop, mood);
  });
}

/** Arching strap leaves with a pale stripe, and two runners trailing baby plants. */
function paintSpiderPlant(ctx: Ctx, potTop: number, mood: RoomMood) {
  const leaf = mood.dark ? "#1e3a1a" : "#4e8a34";
  const stripe = mood.dark ? "#3a5a2e" : "#cfe6a8";
  const sway = mood.reducedMotion ? 0 : Math.sin(mood.time * 0.8) * 0.01;
  for (let i = 0; i < 16; i++) {
    const side = i % 2 ? 1 : -1;
    const reach = 0.12 + hash(i * 2.7) * 0.22;
    const droop = 0.05 + hash(i * 1.9) * 0.3;
    const x0 = (hash(i * 3.1) - 0.5) * 0.12;
    const tip = { x: x0 + side * reach + sway, y: potTop - 0.06 + droop };
    const ctrl = { x: x0 + side * reach * 0.5, y: potTop - 0.18 - hash(i) * 0.08 };
    for (const [colour, width] of [
      [leaf, 0.016],
      [stripe, 0.005],
    ] as const) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x0, potTop - 0.01);
      ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
      ctx.stroke();
    }
  }
  for (const side of [-1, 1]) {
    ctx.strokeStyle = mood.dark ? "#3a3a20" : "#c8c890";
    ctx.lineWidth = 0.004;
    const end = { x: side * 0.34 + sway, y: potTop + 0.5 };
    ctx.beginPath();
    ctx.moveTo(side * 0.08, potTop);
    ctx.quadraticCurveTo(side * 0.32, potTop + 0.05, end.x, end.y);
    ctx.stroke();
    ctx.strokeStyle = leaf;
    ctx.lineWidth = 0.01;
    for (let k = 0; k < 6; k++) {
      const a = -Math.PI / 2 + (k - 2.5) * 0.55;
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(end.x + Math.cos(a) * 0.07, end.y + Math.sin(a) * 0.05 + 0.03);
      ctx.stroke();
    }
  }
}

/** Where the stained-glass lamp hangs from the beam. */
const SWAG = vec(0.95, ROOM.ceiling - 0.17, 2.92);
const GLASS = ["#d9822b", "#b8402a", "#5f7a2e", "#f2c25a"];

/**
 * A stained-glass swag lamp over the room, on a chain from the beam: a dome
 * of amber, red and green panes with a band of small squares at the rim.
 * Off in both lights: the afternoon sun and the lamps do the work.
 */
export function paintSwagLamp(ctx: Ctx, camera: Camera, mood: RoomMood) {
  const sway = mood.reducedMotion ? 0 : Math.sin(mood.time * 0.5) * 0.012;
  inPlane(ctx, camera, mood.dpr, SWAG, () => {
    ctx.rotate(sway);
    const top = 0.28;
    // The chain: little links, alternating face-on and edge-on.
    ctx.strokeStyle = mood.dark ? "#5a4a2a" : "#b8923a";
    ctx.lineWidth = 0.006;
    for (let y = 0; y < top; y += 0.03) {
      ctx.beginPath();
      if (Math.round(y / 0.03) % 2) ctx.ellipse(0, y + 0.015, 0.006, 0.014, 0, 0, Math.PI * 2);
      else {
        ctx.moveTo(0, y);
        ctx.lineTo(0, y + 0.03);
      }
      ctx.stroke();
    }
    const dome = () => {
      ctx.beginPath();
      ctx.moveTo(-0.04, top);
      ctx.bezierCurveTo(-0.16, top + 0.02, -0.25, top + 0.12, -0.27, top + 0.24);
      ctx.lineTo(0.27, top + 0.24);
      ctx.bezierCurveTo(0.25, top + 0.12, 0.16, top + 0.02, 0.04, top);
      ctx.closePath();
    };
    dome();
    ctx.fillStyle = mood.dark ? "#2a1a10" : "#7a3a1a";
    ctx.fill();
    ctx.save();
    dome();
    ctx.clip();
    // Panes in vertical gores, lead lines between them.
    for (let k = 0; k < 9; k++) {
      const x0 = -0.27 + k * 0.06;
      ctx.fillStyle = mood.dark ? mixHex(GLASS[k % 4], "#000000", 0.6) : GLASS[k % 4];
      ctx.fillRect(x0, top, 0.06, 0.2);
    }
    ctx.fillStyle = mood.dark ? "#3a2a14" : "#f2d48a";
    for (let k = 0; k < 18; k++) ctx.fillRect(-0.27 + k * 0.03 + 0.004, top + 0.2, 0.022, 0.035);
    ctx.strokeStyle = "rgba(30,20,10,0.8)";
    ctx.lineWidth = 0.006;
    for (let k = 0; k <= 9; k++) {
      ctx.beginPath();
      ctx.moveTo(-0.27 + k * 0.06, top);
      ctx.lineTo(-0.27 + k * 0.06, top + 0.2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-0.3, top + 0.2);
    ctx.lineTo(0.3, top + 0.2);
    ctx.stroke();
    // Rounded glass: light across the top-left, dark round the far side.
    const round = ctx.createLinearGradient(-0.27, 0, 0.27, 0);
    round.addColorStop(0, "rgba(0,0,0,0.35)");
    round.addColorStop(0.35, mood.dark ? "rgba(255,200,140,0.05)" : "rgba(255,250,230,0.35)");
    round.addColorStop(1, "rgba(0,0,0,0.45)");
    ctx.fillStyle = round;
    ctx.fillRect(-0.3, top, 0.6, 0.25);
    ctx.restore();
    ctx.fillStyle = mood.dark ? "#3a2a14" : "#a87a2a";
    ctx.fillRect(-0.045, top - 0.02, 0.09, 0.025);
  });
}
