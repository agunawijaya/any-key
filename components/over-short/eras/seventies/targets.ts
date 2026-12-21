import type { TargetKind } from "@/lib/over-short/engagement";
import { createRng } from "@/lib/kit/rng";
import { css, mix, shade, type Rgb } from "../../scene/color";
import type { FrontProp } from "../../scene/front";
import { clamp, lerp } from "../../scene/noise";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance, Lighting } from "../../scene/side";
import type { TargetLook } from "../types";
import { ERA_ID, paletteFor, type Palette } from "./palette";

/*
 * The 1970s' targets, equipment and positions only: a rocket launcher in
 * its revetment, a fuel and ammunition dump, a girder bridge, a rail
 * siding, a radar mast, a column of trucks. Each is drawn as a prop in the
 * observer's sight, in metres, and as a small silhouette in the side view,
 * in three states.
 *
 * By day the observer sees them in colour through binoculars. By night the
 * sight is a thermal camera, white-hot: there is no colour and no light,
 * only heat. So every part is painted with a day colour and a heat (0 is
 * the cold night ground, 1 a running engine), and the night picks the heat.
 */

export const NAMES: Record<TargetKind, string> = {
  battery: "rocket launcher",
  dump: "fuel dump",
  bridge: "girder bridge",
  railyard: "rail siding",
  mast: "radar mast",
  convoy: "truck column",
};

type Tone = { pal: Palette; thermal: boolean; k: number };

const toneOf = (appearance: Appearance, lighting: Lighting): Tone => ({ pal: paletteFor(appearance, lighting), thermal: appearance === "night", k: 1 });

/** Grey for a heat from 0 (cold ground) to 1 (white-hot). */
export const thermalGrey = (heat: number): Rgb => {
  const v = lerp(34, 252, clamp(heat) ** 1.25);
  return [v, v, v];
};

/** A part's colour: its day colour, or by night the grey of its heat. */
const paint = (t: Tone, day: Rgb, heat: number): Rgb => (t.thermal ? thermalGrey(heat) : shade(day, t.k));

const wrecked = (look: TargetLook) => look.state === "destroyed";
/** A wreck is charred by day; by night it is still hot from the fire. */
const charred = (t: Tone, day: Rgb, heat: number, look: TargetLook): Rgb => (wrecked(look) ? paint(t, mix(day, [28, 25, 22], 0.75), 0.5) : paint(t, day, heat));

const OLIVE: Rgb = [94, 100, 60];
const STEEL: Rgb = [122, 126, 126];
const RUBBER: Rgb = [36, 35, 34];
const CONCRETE: Rgb = [198, 192, 178];
const RUST: Rgb = [140, 82, 52];

/* ---------- Shared pieces ---------- */

/** A box lit on its top edge and darker at its foot. */
function box(ctx: Ctx, x: number, y: number, w: number, h: number, color: Rgb) {
  const g = ctx.createLinearGradient(0, y - h, 0, y);
  g.addColorStop(0, css(shade(color, 1.18)));
  g.addColorStop(0.18, css(color));
  g.addColorStop(1, css(shade(color, 0.72)));
  ctx.fillStyle = g;
  ctx.fillRect(x, y - h, w, h);
}

function wheel(ctx: Ctx, x: number, y: number, r: number, t: Tone, heat = 0.3) {
  ctx.fillStyle = css(paint(t, RUBBER, heat));
  ctx.beginPath();
  ctx.arc(x, y - r, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(paint(t, shade(OLIVE, 0.7), heat * 0.8));
  ctx.beginPath();
  ctx.arc(x, y - r, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

/** The scorched or trampled ground a target stands on. */
function pad(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook, width = 18) {
  const color = wrecked(look) ? paint(t, [22, 19, 16], 0.42) : paint(t, t.pal.dustDark, 0.16);
  dab(ctx, x, y + s * 0.4, s * width, color, wrecked(look) ? 0.75 : 0.5, 0.15);
}

/** A lattice strut between two points: two chords and the zig-zag between them. */
function lattice(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, half: number, panels: number, color: Rgb, lineWidth: number) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * half;
  const ny = (dx / len) * half;
  ctx.strokeStyle = css(color);
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.moveTo(x0 + nx, y0 + ny);
  ctx.lineTo(x1 + nx * 0.6, y1 + ny * 0.6);
  ctx.moveTo(x0 - nx, y0 - ny);
  ctx.lineTo(x1 - nx * 0.6, y1 - ny * 0.6);
  ctx.stroke();
  ctx.lineWidth = lineWidth * 0.6;
  ctx.beginPath();
  for (let k = 0; k < panels; k++) {
    const a = k / panels;
    const b = (k + 1) / panels;
    const side = k % 2 ? 1 : -1;
    const wa = 1 - a * 0.4;
    const wb = 1 - b * 0.4;
    ctx.moveTo(x0 + dx * a + nx * wa * side, y0 + dy * a + ny * wa * side);
    ctx.lineTo(x0 + dx * b - nx * wb * side, y0 + dy * b - ny * wb * side);
    ctx.moveTo(x0 + dx * b - nx * wb, y0 + dy * b - ny * wb);
    ctx.lineTo(x0 + dx * b + nx * wb, y0 + dy * b + ny * wb);
  }
  ctx.stroke();
}

/** A cargo truck side-on, cab to the right: bonnet, cab, a canvas tilt or a load, three axles. */
function truckSide(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook, load: "tilt" | "flat" = "tilt") {
  const body = charred(t, OLIVE, 0.4, look);
  ctx.save();
  ctx.translate(x, y);
  if (wrecked(look)) ctx.rotate(-0.07);
  box(ctx, -s * 3.4, -s * 0.9, s * 6.6, s * 0.35, shade(body, 0.7));
  if (load === "tilt") {
    const canvas = charred(t, [112, 112, 74], 0.3, look);
    const g = ctx.createLinearGradient(0, -s * 3, 0, -s * 1.2);
    g.addColorStop(0, css(shade(canvas, 1.15)));
    g.addColorStop(1, css(shade(canvas, 0.75)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-s * 3.4, -s * 1.25);
    ctx.lineTo(-s * 3.4, -s * 2.6);
    ctx.quadraticCurveTo(-s * 1.4, -s * 3.1, s * 0.7, -s * 2.6);
    ctx.lineTo(s * 0.7, -s * 1.25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = css(shade(canvas, 0.6), 0.7);
    ctx.lineWidth = Math.max(0.5, s * 0.05);
    ctx.beginPath();
    for (const rx of [-2.4, -1.4, -0.4]) {
      ctx.moveTo(rx * s, -s * 2.8);
      ctx.lineTo(rx * s, -s * 1.3);
    }
    ctx.stroke();
  }
  // Cab and bonnet; the engine under the bonnet is the hottest thing on the truck.
  box(ctx, s * 0.9, -s * 1.25, s * 1.3, s * 1.45, body);
  box(ctx, s * 2.2, -s * 1.25, s * 1.1, s * 0.85, charred(t, OLIVE, 0.92, look));
  ctx.fillStyle = css(charred(t, [150, 176, 190], 0.22, look));
  ctx.fillRect(s * 1.35, -s * 2.5, s * 0.72, s * 0.55);
  for (const wx of [-2.6, -1.6, 2.2]) wheel(ctx, wx * s, 0, s * 0.55, t, wrecked(look) ? 0.5 : 0.45);
  ctx.restore();
}

/* ---------- In the observer's view ---------- */

export function targetProp(look: () => TargetLook, across: number, away: number): FrontProp {
  return {
    across,
    away,
    draw: (ctx, x, y, scale, appearance, lighting) => {
      const l = look();
      const t = toneOf(appearance, lighting);
      if (l.kind === "battery") launcher(ctx, x, y, scale * 1.5, t, l);
      else if (l.kind === "dump") fuelDump(ctx, x, y, scale * 1.5, t, l);
      else if (l.kind === "bridge") girderBridge(ctx, x, y, scale * 1.3, t, l);
      else if (l.kind === "railyard") siding(ctx, x, y, scale * 1.25, t, l);
      else if (l.kind === "mast") radar(ctx, x, y, scale * 1.3, t, l);
    },
  };
}

/* The radar: a lattice mast with a turning mesh antenna, its cabin and a generator on a pad. */

/** How far over the mast has gone, 0 standing to 1 flat, `since` seconds after the hit that felled it. */
const fallen = (since: number) => {
  const k = clamp(since / 1.9);
  // Slow to start, then gathering speed, with a small bounce as it meets the ground.
  const drop = k * k * (3 - 2 * k) ** 1.2;
  return since > 1.9 ? 1 - Math.max(0, Math.sin((since - 1.9) * 9)) * 0.03 * Math.exp(-(since - 1.9) * 4) : drop;
};

function radar(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  pad(ctx, x, y, s, t, look, 16);
  const steel = charred(t, STEEL, 0.36, look);
  const down = wrecked(look);
  const fall = down ? fallen(look.since) : 0;
  // The concrete pad and the guy anchors.
  ctx.fillStyle = css(paint(t, mix(CONCRETE, t.pal.dust, 0.5), 0.24));
  ctx.beginPath();
  ctx.ellipse(x, y + s * 0.2, s * 8, s * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  // The generator trailer, left: running, so it glows in the thermal sight until it is hit.
  const gx = x - s * 9.5;
  box(ctx, gx - s * 2.2, y - s * 0.6, s * 4.4, s * 1.9, charred(t, OLIVE, 0.95, look));
  box(ctx, gx - s * 2.2, y - s * 2.5, s * 4.4, s * 0.25, charred(t, shade(OLIVE, 0.8), 0.7, look));
  ctx.fillStyle = css(charred(t, shade(OLIVE, 0.5), 1, look));
  for (let k = 0; k < 5; k++) ctx.fillRect(gx - s * 1.7 + k * s * 0.5, y - s * 2, s * 0.25, s * 1);
  wheel(ctx, gx - s * 1.2, y, s * 0.5, t);
  wheel(ctx, gx + s * 1.2, y, s * 0.5, t);
  if (!down && !t.thermal) {
    ctx.strokeStyle = css(shade(STEEL, 0.6));
    ctx.lineWidth = Math.max(0.5, s * 0.12);
    ctx.beginPath();
    ctx.moveTo(gx + s * 1.6, y - s * 2.7);
    ctx.lineTo(gx + s * 1.6, y - s * 3.8);
    ctx.stroke();
  }
  // The control cabin, right: a shelter on a truck bed with its door, steps and a cable to the mast.
  const cx = x + s * 9;
  box(ctx, cx - s * 3, y - s * 1, s * 6, s * 3, charred(t, mix(OLIVE, CONCRETE, 0.15), 0.55, look));
  box(ctx, cx - s * 3.4, y - s * 0.55, s * 6.8, s * 0.45, charred(t, shade(OLIVE, 0.6), 0.3, look));
  ctx.fillStyle = css(charred(t, shade(OLIVE, 0.55), 0.7, look));
  ctx.fillRect(cx - s * 0.6, y - s * 3.2, s * 1.2, s * 2.1);
  ctx.fillStyle = css(charred(t, [236, 214, 150], 0.9, look));
  ctx.fillRect(cx + s * 1.3, y - s * 3.3, s * 1, s * 0.6);
  wheel(ctx, cx - s * 1.9, y, s * 0.55, t);
  wheel(ctx, cx + s * 1.9, y, s * 0.55, t);
  ctx.strokeStyle = css(paint(t, RUBBER, 0.3));
  ctx.lineWidth = Math.max(0.5, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(cx - s * 3, y - s * 0.3);
  ctx.quadraticCurveTo(x + s * 3, y + s * 0.6, x + s * 0.8, y + s * 0.1);
  ctx.stroke();

  // The mast itself, hinged at its foot: it leans, then goes over to the right.
  const height = s * 24;
  const angle = fall * (Math.PI / 2 - 0.06);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (!down) {
    ctx.strokeStyle = css(steel, 0.55);
    ctx.lineWidth = Math.max(0.4, s * 0.05);
    ctx.beginPath();
    for (const side of [-1, 1]) {
      ctx.moveTo(0, -height * 0.78);
      ctx.lineTo(side * s * 6.6, s * 0.2);
    }
    ctx.stroke();
  }
  lattice(ctx, 0, 0, 0, -height, s * 1.3, 12, steel, Math.max(0.7, s * 0.2));
  // The turntable and the antenna: a wide mesh reflector seen turning, edge-on to full face and back.
  const turn = down ? 0.4 : look.state === "damaged" ? 1.1 : look.since * 1.6;
  antenna(ctx, 0, -height, s, turn, t, look);
  ctx.restore();
  if (!down && !t.thermal) {
    // The red obstruction light at the masthead.
    dab(ctx, x, y - height - s * 4.4, s * 0.5, [255, 60, 44], 0.9);
  }
}

/** The antenna on its turntable at (x, y): the reflector's width swings with `turn`, the feed horn out in front of it. */
function antenna(ctx: Ctx, x: number, y: number, s: number, turn: number, t: Tone, look: TargetLook) {
  const face = Math.cos(turn);
  const half = s * (0.5 + Math.abs(face) * 4.6);
  const steel = charred(t, STEEL, 0.5, look);
  box(ctx, x - s * 0.9, y, s * 1.8, s * 0.8, charred(t, OLIVE, 0.85, look));
  const top = y - s * 4.2;
  const mesh = charred(t, mix(STEEL, [190, 196, 190], 0.5), 0.42, look);
  ctx.fillStyle = css(mesh, 0.5);
  ctx.strokeStyle = css(steel);
  ctx.lineWidth = Math.max(0.6, s * 0.14);
  ctx.beginPath();
  ctx.moveTo(x - half, y - s * 0.9);
  ctx.quadraticCurveTo(x - half * 1.08, y - s * 2.6, x - half * 0.9, top);
  ctx.lineTo(x + half * 0.9, top);
  ctx.quadraticCurveTo(x + half * 1.08, y - s * 2.6, x + half, y - s * 0.9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // The mesh's ribs, closing up as the reflector turns edge-on.
  ctx.lineWidth = Math.max(0.4, s * 0.06);
  ctx.beginPath();
  for (let k = -3; k <= 3; k++) {
    ctx.moveTo(x + (k / 4) * half, y - s * 0.9);
    ctx.lineTo(x + (k / 4) * half * 0.9, top);
  }
  for (const level of [0.3, 0.55, 0.8]) {
    ctx.moveTo(x - half, y - s * 0.9 - level * s * 3.3);
    ctx.lineTo(x + half, y - s * 0.9 - level * s * 3.3);
  }
  ctx.stroke();
  // The feed horn on its boom, swinging round ahead of the reflector.
  const horn = x + Math.sin(turn) * s * 2.6;
  ctx.lineWidth = Math.max(0.5, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.9);
  ctx.lineTo(horn, y - s * 2.4);
  ctx.stroke();
  ctx.fillStyle = css(charred(t, shade(STEEL, 0.6), 0.95, look));
  ctx.fillRect(horn - s * 0.3, y - s * 2.8, s * 0.6, s * 0.7);
}

/* The rocket launcher: a truck with a box of tubes raised to fire, inside a horseshoe of bulldozed earth. */

function launcher(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  pad(ctx, x, y, s, t, look);
  const earth = paint(t, mix(t.pal.dust, t.pal.dustDark, 0.4), 0.14);
  // The revetment's far bank, behind the vehicle.
  berm(ctx, x, y - s * 0.6, s * 13, s * 2.6, shade(earth, 0.88));
  const down = wrecked(look);
  truckSide(ctx, x + s * 0.6, y + s * 0.3, s * 1.25, t, look, "flat");
  // The launcher: three rows of tubes in a frame on a turntable, raised; knocked flat once destroyed.
  ctx.save();
  ctx.translate(x - s * 1.6, y - s * 1.6);
  ctx.rotate(down ? 0.18 : -0.52);
  const frame = charred(t, shade(OLIVE, 0.9), 0.5, look);
  box(ctx, -s * 3.6, 0, s * 7.2, s * 2, frame);
  ctx.strokeStyle = css(shade(frame, 0.6));
  ctx.lineWidth = Math.max(0.5, s * 0.07);
  ctx.beginPath();
  for (let k = 1; k < 3; k++) {
    ctx.moveTo(-s * 3.6, -s * 2 + (k * s * 2) / 3);
    ctx.lineTo(s * 3.6, -s * 2 + (k * s * 2) / 3);
  }
  ctx.stroke();
  // The tubes' mouths at the front end: hot after a salvo.
  ctx.fillStyle = css(charred(t, [30, 30, 28], 0.85, look));
  for (let k = 0; k < 3; k++) ctx.fillRect(s * 3.3, -s * 1.9 + (k * s * 2) / 3, s * 0.3, s * 0.45);
  ctx.restore();
  if (!down) {
    // The elevating ram under the launcher.
    ctx.strokeStyle = css(paint(t, STEEL, 0.5));
    ctx.lineWidth = Math.max(0.6, s * 0.2);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.4, y - s * 1.3);
    ctx.lineTo(x + s * 0.3, y - s * 2.5);
    ctx.stroke();
  }
  // The near banks either side, with a camouflage net slung on poles over the left one.
  berm(ctx, x - s * 9.5, y + s * 0.8, s * 5.5, s * 2.4, earth);
  berm(ctx, x + s * 10, y + s * 0.8, s * 5.5, s * 2.2, earth);
  if (!down) camouflageNet(ctx, x - s * 9.5, y - s * 1.4, s, t);
}

/** A bank of pushed-up earth: a rounded heap lit along its crest. */
function berm(ctx: Ctx, x: number, y: number, half: number, h: number, color: Rgb) {
  const g = ctx.createLinearGradient(0, y - h, 0, y);
  g.addColorStop(0, css(shade(color, 1.16)));
  g.addColorStop(1, css(shade(color, 0.74)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - half, y);
  ctx.bezierCurveTo(x - half * 0.6, y - h * 1.2, x + half * 0.5, y - h * 1.25, x + half, y);
  ctx.closePath();
  ctx.fill();
}

function camouflageNet(ctx: Ctx, x: number, y: number, s: number, t: Tone) {
  const r = createRng(`${ERA_ID}/net`).float;
  ctx.strokeStyle = css(paint(t, shade(STEEL, 0.6), 0.25));
  ctx.lineWidth = Math.max(0.5, s * 0.1);
  ctx.beginPath();
  for (const px of [-3, 0, 3]) {
    ctx.moveTo(x + px * s, y + s * 1.4);
    ctx.lineTo(x + px * s, y - s * 1.6);
  }
  ctx.stroke();
  for (let k = 0; k < 40; k++) {
    const u = r() * 2 - 1;
    const nx = x + u * s * 4.6;
    const ny = y - s * 1.6 + Math.abs(u) ** 1.6 * s * 2.4 + r() * s * 0.6;
    ctx.fillStyle = css(paint(t, r() < 0.5 ? [84, 92, 56] : [122, 110, 72], 0.16 + r() * 0.08), 0.85);
    ctx.beginPath();
    ctx.ellipse(nx, ny, s * (0.4 + r() * 0.5), s * (0.2 + r() * 0.25), r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/* The fuel dump: three tanks on cradles behind a blast wall, rows of drums, pallets of ammunition under a net. */

function fuelDump(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  pad(ctx, x, y, s, t, look);
  const r = createRng(`${ERA_ID}/dump`).float;
  const down = wrecked(look);
  for (const [k, tx] of [-7.5, -1.5, 4.5].entries()) {
    const tank = charred(t, k === 1 ? [186, 184, 170] : [164, 168, 150], 0.5 + k * 0.08, look);
    const ty = y - s * 1.2;
    if (down) {
      // Split open and slumped off its cradle.
      ctx.fillStyle = css(shade(tank, 0.8));
      ctx.beginPath();
      ctx.moveTo(tx * s + x - s * 2.6, ty + s * 1.2);
      ctx.quadraticCurveTo(tx * s + x - s * 2, ty - s * (1.6 - k * 0.5), tx * s + x, ty - s * 0.4);
      ctx.quadraticCurveTo(tx * s + x + s * 1.6, ty - s * (0.6 + k * 0.6), tx * s + x + s * 2.6, ty + s * 1.2);
      ctx.closePath();
      ctx.fill();
      continue;
    }
    const cx = x + tx * s;
    const g = ctx.createLinearGradient(0, ty - s * 2.6, 0, ty);
    g.addColorStop(0, css(shade(tank, 1.2)));
    g.addColorStop(0.35, css(tank));
    g.addColorStop(1, css(shade(tank, 0.62)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(cx - s * 2.7, ty - s * 2.6, s * 5.4, s * 2.6, s * 1.2);
    ctx.fill();
    ctx.strokeStyle = css(shade(tank, 0.6), 0.8);
    ctx.lineWidth = Math.max(0.5, s * 0.08);
    ctx.beginPath();
    for (const band of [-1.2, 1.2]) {
      ctx.moveTo(cx + band * s, ty - s * 2.6);
      ctx.lineTo(cx + band * s, ty);
    }
    ctx.stroke();
    ctx.fillStyle = css(paint(t, shade(STEEL, 0.6), 0.3));
    ctx.fillRect(cx - s * 1.8, ty, s * 0.5, s * 1.2);
    ctx.fillRect(cx + s * 1.3, ty, s * 0.5, s * 1.2);
    // A warning diamond, the only bright colour in the place.
    if (!t.thermal) {
      ctx.fillStyle = "rgb(214 60 40)";
      ctx.beginPath();
      ctx.moveTo(cx, ty - s * 1.9);
      ctx.lineTo(cx + s * 0.5, ty - s * 1.4);
      ctx.lineTo(cx, ty - s * 0.9);
      ctx.lineTo(cx - s * 0.5, ty - s * 1.4);
      ctx.fill();
    }
  }
  // Ammunition on pallets under a net, right.
  for (let row = 0; row < (down ? 1 : 3); row++) {
    for (let k = 0; k < 4 - row; k++) box(ctx, x + s * (8.2 + k * 1.5 + row * 0.75), y - row * s * 0.85, s * 1.4, s * 0.8, charred(t, shade(OLIVE, 0.85 + r() * 0.3), 0.2, look));
  }
  // Drums in two ranks along the front, and the low blast wall of filled bags.
  for (let k = 0; k < 14; k++) {
    const dx = x - s * 10 + k * s * 1.05;
    const lying = down && r() < 0.6;
    const drum = charred(t, k % 5 === 2 ? RUST : [70, 96, 90], 0.34, look);
    if (lying) box(ctx, dx, y + s * 1.2, s * 1.5, s * 0.8, drum);
    else {
      box(ctx, dx, y + s * 1.2, s * 0.9, s * 1.5, drum);
      ctx.fillStyle = css(shade(drum, 0.6));
      ctx.fillRect(dx, y - s * 0.1, s * 0.9, s * 0.08);
      ctx.fillRect(dx, y + s * 0.5, s * 0.9, s * 0.08);
    }
  }
  berm(ctx, x + s * 9.5, y + s * 1.6, s * 4.5, s * 1.1, paint(t, mix(t.pal.dust, t.pal.dustDark, 0.4), 0.14));
}

/* The girder bridge: a steel through-truss on concrete piers over a dry wash. */

function girderBridge(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  const half = s * 15;
  const deckY = y - s * 3.2;
  const steel = charred(t, [116, 128, 122], 0.38, look);
  const concrete = paint(t, CONCRETE, 0.3);
  // The wash under the bridge: a darker bed with pale stones.
  dab(ctx, x, y + s * 0.8, s * 13, paint(t, t.pal.dustDark, 0.1), 0.7, 0.14);
  dab(ctx, x, y + s * 1, s * 7, paint(t, t.pal.dustLight, 0.2), 0.35, 0.08);
  // The abutments and the road running off either end.
  for (const side of [-1, 1]) {
    box(ctx, x + side * half - (side > 0 ? 0 : s * 3), y + s * 0.4, s * 3, s * 3.8, concrete);
    ctx.fillStyle = css(paint(t, [86, 84, 82], 0.34));
    ctx.fillRect(side > 0 ? x + half : x - half - s * 14, deckY - s * 0.2, s * 14, s * 0.5);
  }
  const down = wrecked(look);
  const hurt = look.state === "damaged";
  box(ctx, x - s * 1, y + s * 0.9, s * 2, s * (down ? 2.4 : 4.1), concrete);
  // Each half-span from its abutment to the pier; destroyed, the pier ends drop into the wash.
  for (const side of [-1, 1]) {
    const sag = down ? s * (side > 0 ? 3.6 : 2.9) : hurt && side > 0 ? s * 0.5 : 0;
    span(ctx, x + side * half, deckY, x + side * s * (down ? 1.6 : 0), deckY + sag, s, steel, hurt && side > 0);
  }
}

/** One truss span from (x0, y0) to (x1, y1): deck, top chord, posts and diagonals. */
function span(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, s: number, steel: Rgb, holed: boolean) {
  const panels = 5;
  const rise = s * 3.4;
  const at = (k: number) => ({ x: lerp(x0, x1, k / panels), y: lerp(y0, y1, k / panels) });
  ctx.strokeStyle = css(steel);
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(0.8, s * 0.45);
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.7, s * 0.3);
  ctx.beginPath();
  ctx.moveTo(at(0).x, at(0).y);
  ctx.lineTo(at(1).x, at(1).y - rise);
  ctx.lineTo(at(panels).x, at(panels).y - rise);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.5, s * 0.18);
  ctx.beginPath();
  for (let k = 1; k <= panels; k++) {
    if (holed && k === 3) continue;
    const a = at(k);
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(a.x, a.y - rise);
    if (k < panels) {
      const b = at(k + 1);
      ctx.moveTo(a.x, a.y - (k % 2 ? rise : 0));
      ctx.lineTo(b.x, b.y - (k % 2 ? 0 : rise));
    }
  }
  ctx.stroke();
  ctx.lineCap = "butt";
  ctx.strokeStyle = css(shade(steel, 1.35), 0.6);
  ctx.lineWidth = Math.max(0.4, s * 0.08);
  ctx.beginPath();
  ctx.moveTo(at(1).x, at(1).y - rise - s * 0.12);
  ctx.lineTo(at(panels).x, at(panels).y - rise - s * 0.12);
  ctx.stroke();
}

/* The rail siding: a diesel shunter, a tank wagon and flat wagons on a pair of tracks, a signal and a hut. */

function siding(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  pad(ctx, x, y, s, t, look, 20);
  const down = wrecked(look);
  // Ballast and rails: the steel holds the day's heat a little.
  for (const ry of [-0.6, 1.3]) {
    ctx.fillStyle = css(paint(t, [112, 104, 94], 0.2));
    ctx.fillRect(x - s * 19, y + ry * s, s * 38, s * 0.5);
    ctx.fillStyle = css(paint(t, [150, 150, 150], 0.4));
    ctx.fillRect(x - s * 19, y + ry * s - s * 0.08, s * 38, s * 0.12);
  }
  // A hut and the signal behind the back track.
  box(ctx, x - s * 14, y - s * 0.8, s * 4, s * 2.4, charred(t, [176, 150, 112], 0.3, look));
  ctx.fillStyle = css(charred(t, [110, 72, 56], 0.24, look));
  ctx.beginPath();
  ctx.moveTo(x - s * 14.4, y - s * 3.2);
  ctx.lineTo(x - s * 12, y - s * 4.2);
  ctx.lineTo(x - s * 9.6, y - s * 3.2);
  ctx.fill();
  if (!down) {
    ctx.fillStyle = css(paint(t, shade(STEEL, 0.6), 0.3));
    ctx.fillRect(x + s * 14, y - s * 6.4, s * 0.25, s * 5.8);
    box(ctx, x + s * 13.6, y - s * 5, s * 1, s * 1.6, paint(t, [30, 30, 30], 0.3));
    if (!t.thermal) dab(ctx, x + s * 14.1, y - s * 6.1, s * 0.4, [80, 230, 120], 0.95);
  }
  // On the back track, flat wagons loaded with crates under tarpaulins.
  for (const [k, wx] of [-6, 1.5].entries()) wagon(ctx, x + wx * s, y - s * 0.6, s, t, look, k ? "crates" : "tarp");
  // On the front track, the shunter and a tank wagon.
  wagon(ctx, x - s * 4.5, y + s * 1.3, s * 1.1, t, look, "tank");
  shunter(ctx, x + s * 5.5, y + s * 1.3, s * 1.1, t, look);
}

function wagon(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook, load: "tarp" | "crates" | "tank") {
  ctx.save();
  ctx.translate(x, y);
  if (wrecked(look)) ctx.rotate(load === "tank" ? 0.12 : -0.06);
  box(ctx, -s * 3.2, -s * 0.7, s * 6.4, s * 0.45, charred(t, [80, 62, 50], 0.3, look));
  for (const wx of [-2.3, -1.4, 1.4, 2.3]) wheel(ctx, wx * s, 0, s * 0.38, t, 0.34);
  if (load === "tank") {
    const tank = charred(t, [60, 62, 64], 0.5, look);
    const g = ctx.createLinearGradient(0, -s * 2.9, 0, -s * 1.1);
    g.addColorStop(0, css(shade(tank, 1.5)));
    g.addColorStop(1, css(shade(tank, 0.7)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(-s * 2.9, -s * 2.9, s * 5.8, s * 1.8, s * 0.85);
    ctx.fill();
    ctx.fillRect(-s * 0.4, -s * 3.2, s * 0.8, s * 0.4);
  } else if (load === "tarp") {
    ctx.fillStyle = css(charred(t, [104, 108, 76], 0.22, look));
    ctx.beginPath();
    ctx.moveTo(-s * 2.9, -s * 1.15);
    ctx.bezierCurveTo(-s * 2.4, -s * 3.2, s * 2.2, -s * 3.3, s * 2.9, -s * 1.15);
    ctx.fill();
  } else {
    for (let k = 0; k < 3; k++) box(ctx, -s * 2.8 + k * s * 1.9, -s * 1.15, s * 1.7, s * (1.2 + (k % 2) * 0.5), charred(t, [150, 118, 78], 0.2, look));
  }
  ctx.restore();
}

/** A small diesel shunter: a long bonnet over the engine, the cab at one end, an exhaust stack. */
function shunter(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  const body = charred(t, [176, 120, 40], 0.6, look);
  box(ctx, x - s * 3.2, y - s * 0.5, s * 6.4, s * 0.5, charred(t, [40, 40, 42], 0.4, look));
  box(ctx, x - s * 3, y - s * 1, s * 4, s * 1.5, charred(t, [176, 120, 40], 1, look));
  box(ctx, x + s * 1, y - s * 1, s * 2, s * 2.4, body);
  ctx.fillStyle = css(charred(t, [150, 176, 190], 0.3, look));
  ctx.fillRect(x + s * 1.3, y - s * 3, s * 1.4, s * 0.8);
  ctx.fillStyle = css(charred(t, [40, 40, 42], 1, look));
  ctx.fillRect(x - s * 2, y - s * 3, s * 0.4, s * 0.6);
  if (!t.thermal && !wrecked(look)) {
    ctx.fillStyle = "rgb(30 30 30)";
    for (let k = 0; k < 4; k++) ctx.fillRect(x - s * 2.8 + k * s * 0.9, y - s * 2.2, s * 0.5, s * 0.9);
  }
  for (const wx of [-2.2, -0.8, 0.8, 2.2]) wheel(ctx, x + wx * s, y, s * 0.5, t, 0.4);
}

/* The truck column: cargo trucks on a road running away from the observer. */

/** Metres between the trucks of the column. */
export const TRUCK_SPACING = 26;

/** One truck seen from behind: tailboard, canvas tilt, twin rear wheels; wrecked, slewed and burnt out. */
export function drawTruck(ctx: Ctx, x: number, y: number, s: number, appearance: Appearance, lighting: Lighting, isWrecked: boolean) {
  const t = toneOf(appearance, lighting);
  const look: TargetLook = { kind: "convoy", state: isWrecked ? "destroyed" : "intact", since: 10 };
  const body = charred(t, OLIVE, 0.42, look);
  const canvas = charred(t, [116, 116, 78], 0.3, look);
  ctx.save();
  ctx.translate(x, y);
  if (isWrecked) ctx.rotate(0.2);
  for (const side of [-1, 1]) {
    ctx.fillStyle = css(paint(t, RUBBER, 0.5));
    ctx.fillRect(side * s * 1.05 - s * 0.3, -s * 0.9, s * 0.6, s * 0.9);
  }
  box(ctx, -s * 1.25, -s * 0.5, s * 2.5, s * 1, body);
  const g = ctx.createLinearGradient(0, -s * 3.3, 0, -s * 1.5);
  g.addColorStop(0, css(shade(canvas, 1.15)));
  g.addColorStop(1, css(shade(canvas, 0.78)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-s * 1.25, -s * 1.5);
  ctx.lineTo(-s * 1.25, -s * 2.9);
  ctx.quadraticCurveTo(0, -s * 3.5, s * 1.25, -s * 2.9);
  ctx.lineTo(s * 1.25, -s * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(shade(canvas, 0.4), 0.9);
  ctx.fillRect(-s * 0.7, -s * 2.7, s * 1.4, s * 1.2);
  // The exhaust under the tailboard: the brightest spot in the thermal sight.
  if (t.thermal && !isWrecked) dab(ctx, -s * 0.8, -s * 0.4, s * 0.5, [255, 255, 255], 0.9);
  else if (!isWrecked) {
    ctx.fillStyle = "rgb(190 50 40)";
    ctx.fillRect(-s * 1.15, -s * 1.3, s * 0.3, s * 0.2);
    ctx.fillRect(s * 0.85, -s * 1.3, s * 0.3, s * 0.2);
  }
  ctx.restore();
}

/** A truck side-on for Field Artillery's side view, facing left (−1) or right, `s` pixels a metre, lit 0–1 at night. */
export function drawTruckSide(ctx: Ctx, x: number, roadY: number, s: number, facing: 1 | -1, appearance: Appearance, light: number, isWrecked: boolean) {
  const t: Tone = { pal: paletteFor(appearance), thermal: false, k: appearance === "night" ? 0.25 + light * 0.75 : 1 };
  ctx.save();
  ctx.translate(x, roadY);
  ctx.scale(facing, 1);
  truckSide(ctx, 0, 0, s, t, { kind: "convoy", state: isWrecked ? "destroyed" : "intact", since: 10 });
  ctx.restore();
}

/* ---------- In the side view ---------- */

/** A target side-on, standing on the ground at (x, y), `size` pixels tall, drawn larger than life like a symbol on a map. */
export function drawTargetSide(ctx: Ctx, look: TargetLook, x: number, y: number, size: number, appearance: Appearance, time = 0) {
  const pal = paletteFor(appearance);
  const night = appearance === "night";
  const down = wrecked(look);
  const ink: Rgb = down ? (night ? [8, 11, 16] : [42, 36, 30]) : night ? [14, 20, 29] : mix(pal.oliveDark, [40, 40, 34], 0.4);
  const u = size / 10;
  ctx.save();
  // By night a patch of moonlit hardstanding under it, so the dark shape has something pale to stand against.
  if (night) dab(ctx, x, y - u * 0.5, u * 20, pal.dustLight, 0.5, 0.2);
  ctx.fillStyle = css(ink);
  ctx.strokeStyle = css(ink);
  ctx.lineCap = "round";
  switch (look.kind) {
    case "mast": {
      const fall = down ? fallen(look.since) : 0;
      ctx.fillRect(x - u * 7, y - u * 2.4, u * 4, u * 2.4);
      ctx.fillRect(x + u * 4, y - u * 3, u * 5, u * 3);
      ctx.translate(x, y);
      ctx.rotate(fall * (Math.PI / 2 - 0.05));
      lattice(ctx, 0, 0, 0, -u * 17, u * 1.1, 8, ink, Math.max(1, u * 0.35));
      const face = Math.abs(Math.cos(down ? 0.4 : time * 1.6));
      const half = u * (0.5 + face * 3.6);
      ctx.beginPath();
      ctx.moveTo(-half, -u * 17.4);
      ctx.lineTo(-half * 0.9, -u * 20.6);
      ctx.lineTo(half * 0.9, -u * 20.6);
      ctx.lineTo(half, -u * 17.4);
      ctx.closePath();
      ctx.fill();
      if (!down) dab(ctx, 0, -u * 21.4, u * 0.9, [255, 60, 44], night ? 0.95 : 0.75);
      break;
    }
    case "battery":
      ctx.beginPath();
      ctx.moveTo(x - u * 9, y);
      ctx.quadraticCurveTo(x - u * 6, y - u * 3.4, x - u * 4, y);
      ctx.moveTo(x + u * 4, y);
      ctx.quadraticCurveTo(x + u * 6.5, y - u * 3.2, x + u * 9, y);
      ctx.fill();
      ctx.fillRect(x - u * 4, y - u * 1.6, u * 8.6, u * 1);
      ctx.fillRect(x + u * 2.2, y - u * 3.4, u * 2.2, u * 2.2);
      for (const wx of [-2.6, -1, 3.2]) {
        ctx.beginPath();
        ctx.arc(x + wx * u, y - u * 0.7, u * 0.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.translate(x - u * 1.4, y - u * 2.6);
      ctx.rotate(down ? 0.2 : -0.55);
      ctx.fillRect(-u * 3.4, -u * 1.8, u * 6.8, u * 1.9);
      break;
    case "dump":
      for (const [k, tx] of [-5.6, -0.4, 4.8].entries()) {
        if (down && k === 1) continue;
        ctx.beginPath();
        ctx.roundRect(x + tx * u - u * 2.3, y - u * (down ? 2.2 : 3.6), u * 4.6, u * 2.4, u * 1.1);
        ctx.fill();
        ctx.fillRect(x + tx * u - u * 1.5, y - u * 1.3, u * 0.5, u * 1.3);
        ctx.fillRect(x + tx * u + u * 1, y - u * 1.3, u * 0.5, u * 1.3);
      }
      if (!down) {
        ctx.fillStyle = night ? "rgb(110 40 32)" : "rgb(200 56 40)";
        ctx.fillRect(x - u * 0.9, y - u * 3, u * 1, u * 1);
      }
      break;
    case "bridge": {
      const sag = down ? u * 2.6 : 0;
      ctx.fillRect(x - u * 11, y - u * 3.2, u * 2, u * 3.2);
      ctx.fillRect(x + u * 9, y - u * 3.2, u * 2, u * 3.2);
      ctx.fillRect(x - u * 0.7, y - u * (down ? 1.4 : 3.2), u * 1.4, u * (down ? 1.4 : 3.2));
      ctx.lineWidth = Math.max(1, u * 0.5);
      for (const side of [-1, 1]) {
        const x0 = x + side * u * 10;
        const x1 = x + side * u * (down ? 1.2 : 0);
        ctx.beginPath();
        ctx.moveTo(x0, y - u * 3.4);
        ctx.lineTo(x1, y - u * 3.4 + sag);
        ctx.moveTo(x0, y - u * 3.4);
        ctx.lineTo(lerp(x0, x1, 0.25), y - u * 6.2 + sag * 0.25);
        ctx.lineTo(x1, y - u * 6.2 + sag);
        for (let k = 1; k <= 3; k++) {
          const px = lerp(x0, x1, k / 4 + 0.25 * (k / 3));
          const drop = sag * (k / 4 + 0.25 * (k / 3));
          ctx.moveTo(px, y - u * 3.4 + drop);
          ctx.lineTo(lerp(x0, x1, (k + 0.3) / 4), y - u * 6.2 + drop);
        }
        ctx.stroke();
      }
      break;
    }
    case "railyard":
      ctx.fillRect(x - u * 10, y - u * 0.4, u * 20, u * 0.4);
      ctx.fillRect(x - u * 9, y - u * 3.2, u * 5, u * 2.2);
      ctx.beginPath();
      ctx.roundRect(x - u * 3, y - u * (down ? 2.6 : 3.4), u * 5.4, u * 2.2, u);
      ctx.fill();
      ctx.fillRect(x + u * 3.4, y - u * 3.2, u * 5.4, u * 2.4);
      ctx.fillRect(x + u * 7, y - u * 4.8, u * 1.8, u * 1.8);
      if (!down) {
        ctx.fillRect(x + u * 10.4, y - u * 8, u * 0.4, u * 8);
        ctx.fillStyle = night ? "rgb(70 200 110)" : "rgb(60 170 90)";
        ctx.fillRect(x + u * 10, y - u * 8.6, u * 1.2, u * 1.2);
      }
      break;
    default:
      ctx.fillRect(x - u * 4, y - u * 2.6, u * 8, u * 2.6);
  }
  ctx.restore();
}

/** A radar mast far off on the plain, as scenery in the observer's view: small, turning with `turn`. */
export function distantRadar(ctx: Ctx, x: number, y: number, s: number, appearance: Appearance, lighting: Lighting, turn: number) {
  const t = toneOf(appearance, lighting);
  const steel = paint(t, shade(STEEL, 0.8), 0.3);
  lattice(ctx, x, y, x, y - s * 16, s * 0.9, 8, steel, Math.max(0.6, s * 0.16));
  antenna(ctx, x, y - s * 16, s * 0.7, turn, t, { kind: "mast", state: "intact", since: 0 });
}
