import { css, mix, shade, type Rgb } from "../../scene/color";
import type { Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";
import type { GunPose } from "../types";

/*
 * A bronze field gun of the Napoleonic wars side-on, facing right: a long
 * bronze barrel with its muzzle swell and reinforcing rings on a wooden
 * carriage painted grey-green, two tall spoked wheels, the trail resting
 * on the grass. Its crew in dark blue coats and shakos: the man with the
 * rammer at the muzzle, the man with the linstock, the gunner at the trail
 * with his handspike. With rounds landing close they crouch behind the
 * wheel, hands over their heads.
 */

type GunColors = { bronze: Rgb; bronzeDark: Rgb; wood: Rgb; woodDark: Rgb; iron: Rgb; rim: Rgb; coat: Rgb; coatDark: Rgb; trousers: Rgb; facing: Rgb; skin: Rgb };

const COLORS: Record<Appearance, GunColors> = {
  day: {
    bronze: [176, 128, 62],
    bronzeDark: [118, 82, 38],
    wood: [104, 118, 96],
    woodDark: [70, 80, 64],
    iron: [42, 42, 44],
    rim: [255, 240, 200],
    coat: [40, 52, 92],
    coatDark: [26, 33, 60],
    trousers: [222, 216, 200],
    facing: [176, 48, 40],
    skin: [214, 170, 136],
  },
  night: {
    bronze: [76, 60, 40],
    bronzeDark: [44, 36, 26],
    wood: [32, 36, 34],
    woodDark: [20, 23, 22],
    iron: [12, 12, 14],
    rim: [130, 140, 170],
    coat: [18, 22, 36],
    coatDark: [11, 14, 22],
    trousers: [56, 58, 64],
    facing: [60, 26, 26],
    skin: [70, 58, 52],
  },
};

/** The gun with its crew, standing on the ground at (x, y). `wheel` is the wheel's diameter in pixels. */
export function drawBronzeGun(ctx: Ctx, x: number, y: number, wheel: number, pose: GunPose, appearance: Appearance) {
  const c = COLORS[appearance];
  const r = wheel / 2;
  const axle = { x, y: y - r };
  const ducking = pose.crew === "ducking";
  if (ducking) crouching(ctx, x - wheel * 2.3, y, wheel, c, -1);
  else gunner(ctx, x - wheel * 2.35, y, wheel, c, "handspike");
  carriage(ctx, axle, x - wheel * 2.2, y, wheel, c);
  barrel(ctx, axle, wheel, pose, c);
  wheelOf(ctx, axle, r, c);
  if (ducking) {
    crouching(ctx, x - wheel * 0.8, y, wheel, c, 1);
    crouching(ctx, x + wheel * 0.75, y, wheel, c, -1);
  } else {
    gunner(ctx, x - wheel * 1.05, y, wheel, c, "linstock");
    gunner(ctx, x + wheel * 1.25, y, wheel, c, "rammer");
  }
}

/** The muzzle at rest, from the point the gun is drawn at: the trunnions sit just above the axle and the barrel reaches 1.95 wheels out. */
export function bronzeGunMuzzle(wheel: number, elevation: number) {
  const angle = (elevation * Math.PI) / 180;
  return { x: wheel * 0.02 + Math.cos(angle) * wheel * 1.95, y: -wheel * 0.62 - Math.sin(angle) * wheel * 1.95 };
}

/** The carriage: two cheeks of timber from the axle down to the trail on the grass, iron-shod, with the elevating screw. */
function carriage(ctx: Ctx, axle: { x: number; y: number }, endX: number, groundY: number, wheel: number, c: GunColors) {
  ctx.fillStyle = css(c.wood);
  ctx.beginPath();
  ctx.moveTo(axle.x + wheel * 0.22, axle.y - wheel * 0.2);
  ctx.lineTo(axle.x - wheel * 0.3, axle.y - wheel * 0.26);
  ctx.lineTo(endX + wheel * 0.1, groundY - wheel * 0.16);
  ctx.lineTo(endX - wheel * 0.05, groundY);
  ctx.lineTo(endX + wheel * 0.32, groundY);
  ctx.lineTo(axle.x + wheel * 0.18, axle.y + wheel * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(c.woodDark);
  ctx.lineWidth = Math.max(0.6, wheel * 0.025);
  ctx.beginPath();
  ctx.moveTo(axle.x - wheel * 0.25, axle.y - wheel * 0.12);
  ctx.lineTo(endX + wheel * 0.18, groundY - wheel * 0.06);
  ctx.stroke();
  // Iron straps and the trail's ring.
  ctx.fillStyle = css(c.iron);
  for (const k of [0.3, 0.6]) {
    const sx = axle.x + (endX - axle.x) * k;
    const sy = axle.y + (groundY - axle.y) * k;
    ctx.fillRect(sx - wheel * 0.03, sy - wheel * 0.16, wheel * 0.06, wheel * 0.3);
  }
  ctx.beginPath();
  ctx.arc(endX + wheel * 0.02, groundY - wheel * 0.1, wheel * 0.06, 0, Math.PI * 2);
  ctx.lineWidth = Math.max(0.6, wheel * 0.02);
  ctx.strokeStyle = css(c.iron);
  ctx.stroke();
  ctx.strokeStyle = css(c.rim, 0.35);
  ctx.beginPath();
  ctx.moveTo(axle.x - wheel * 0.3, axle.y - wheel * 0.26);
  ctx.lineTo(endX + wheel * 0.1, groundY - wheel * 0.16);
  ctx.stroke();
}

/** The bronze barrel: cascabel knob at the breech, rings, a long taper to the swell at the muzzle. */
function barrel(ctx: Ctx, axle: { x: number; y: number }, wheel: number, pose: GunPose, c: GunColors) {
  const angle = (-pose.elevation * Math.PI) / 180;
  const pivot = { x: axle.x + wheel * 0.02, y: axle.y - wheel * 0.12 };
  const back = wheel * (0.62 + pose.recoil * 0.35);
  const front = wheel * 1.95 - pose.recoil * wheel * 0.35;
  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate(angle);
  const g = ctx.createLinearGradient(0, -wheel * 0.16, 0, wheel * 0.16);
  g.addColorStop(0, css(mix(c.bronze, c.rim, 0.35)));
  g.addColorStop(0.35, css(c.bronze));
  g.addColorStop(1, css(c.bronzeDark));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-back, -wheel * 0.15);
  ctx.lineTo(front - wheel * 0.18, -wheel * 0.095);
  ctx.quadraticCurveTo(front - wheel * 0.06, -wheel * 0.13, front, -wheel * 0.115);
  ctx.lineTo(front, wheel * 0.115);
  ctx.quadraticCurveTo(front - wheel * 0.06, wheel * 0.13, front - wheel * 0.18, wheel * 0.095);
  ctx.lineTo(-back, wheel * 0.15);
  ctx.closePath();
  ctx.fill();
  // The cascabel: a neck and a knob behind the breech.
  ctx.fillStyle = css(c.bronzeDark);
  ctx.fillRect(-back - wheel * 0.1, -wheel * 0.05, wheel * 0.1, wheel * 0.1);
  ctx.beginPath();
  ctx.arc(-back - wheel * 0.14, 0, wheel * 0.06, 0, Math.PI * 2);
  ctx.fill();
  // Reinforcing rings.
  ctx.strokeStyle = css(c.bronzeDark, 0.9);
  ctx.lineWidth = Math.max(0.6, wheel * 0.03);
  for (const at of [0.05, 0.32, 0.62, 0.92]) {
    const rx = -back + (front + back) * at;
    const half = wheel * (0.15 - at * 0.05);
    ctx.beginPath();
    ctx.moveTo(rx, -half);
    ctx.lineTo(rx, half);
    ctx.stroke();
  }
  // The bore at the muzzle and a glint along the top.
  ctx.fillStyle = css(c.iron);
  ctx.beginPath();
  ctx.ellipse(front, 0, wheel * 0.025, wheel * 0.06, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = css(c.rim, 0.55);
  ctx.lineWidth = Math.max(0.6, wheel * 0.02);
  ctx.beginPath();
  ctx.moveTo(-back * 0.9, -wheel * 0.12);
  ctx.lineTo(front - wheel * 0.25, -wheel * 0.08);
  ctx.stroke();
  ctx.restore();
  // The trunnion cap holding the barrel to the carriage.
  ctx.fillStyle = css(c.iron);
  ctx.beginPath();
  ctx.arc(pivot.x, pivot.y, wheel * 0.07, 0, Math.PI * 2);
  ctx.fill();
}

/** A tall wooden wheel: an iron tyre, a felloe of six pieces, twelve spokes and a heavy hub. */
function wheelOf(ctx: Ctx, axle: { x: number; y: number }, r: number, c: GunColors) {
  ctx.save();
  ctx.translate(axle.x, axle.y);
  ctx.strokeStyle = css(c.iron);
  ctx.lineWidth = Math.max(1, r * 0.09);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.95, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = css(c.wood);
  ctx.lineWidth = Math.max(1, r * 0.12);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = Math.max(0.6, r * 0.06);
  ctx.strokeStyle = css(shade(c.wood, 0.9));
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.16, Math.sin(a) * r * 0.16);
    ctx.lineTo(Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78);
    ctx.stroke();
  }
  ctx.fillStyle = css(c.woodDark);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(c.iron);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = css(c.rim, 0.4);
  ctx.lineWidth = Math.max(0.6, r * 0.04);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.97, Math.PI * 1.05, Math.PI * 1.6);
  ctx.stroke();
  ctx.restore();
}

type Duty = "rammer" | "linstock" | "handspike";

/** A gunner standing at his post: coat with its tails, white trousers, the shako with its plume. */
function gunner(ctx: Ctx, x: number, y: number, wheel: number, c: GunColors, duty: Duty) {
  const h = wheel * 1.55;
  const legW = h * 0.07;
  // Legs, a little apart.
  ctx.fillStyle = css(c.trousers);
  ctx.fillRect(x - h * 0.08, y - h * 0.46, legW, h * 0.46);
  ctx.fillRect(x + h * 0.02, y - h * 0.46, legW, h * 0.46);
  ctx.fillStyle = css(c.iron);
  ctx.fillRect(x - h * 0.1, y - h * 0.05, legW * 1.3, h * 0.05);
  ctx.fillRect(x + h * 0.01, y - h * 0.05, legW * 1.3, h * 0.05);
  // Coat with tails behind.
  ctx.fillStyle = css(c.coat);
  ctx.beginPath();
  ctx.moveTo(x - h * 0.11, y - h * 0.8);
  ctx.lineTo(x + h * 0.1, y - h * 0.8);
  ctx.lineTo(x + h * 0.11, y - h * 0.46);
  ctx.lineTo(x - h * 0.06, y - h * 0.44);
  ctx.lineTo(x - h * 0.16, y - h * 0.34);
  ctx.lineTo(x - h * 0.12, y - h * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(c.facing);
  ctx.fillRect(x - h * 0.02, y - h * 0.8, h * 0.06, h * 0.06);
  // White cross belts.
  ctx.strokeStyle = css(c.trousers, 0.9);
  ctx.lineWidth = Math.max(0.6, h * 0.025);
  ctx.beginPath();
  ctx.moveTo(x - h * 0.1, y - h * 0.78);
  ctx.lineTo(x + h * 0.1, y - h * 0.5);
  ctx.stroke();
  // Head and shako.
  ctx.fillStyle = css(c.skin);
  ctx.beginPath();
  ctx.arc(x, y - h * 0.86, h * 0.055, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(c.coatDark);
  ctx.fillRect(x - h * 0.06, y - h * 1.02, h * 0.12, h * 0.13);
  ctx.fillRect(x - h * 0.07, y - h * 0.9, h * 0.15, h * 0.025);
  ctx.fillStyle = css(c.facing);
  ctx.fillRect(x - h * 0.01, y - h * 1.09, h * 0.03, h * 0.08);
  // Arms and what each holds.
  ctx.strokeStyle = css(c.coat);
  ctx.lineWidth = Math.max(1, h * 0.06);
  ctx.lineCap = "round";
  ctx.beginPath();
  if (duty === "rammer") {
    ctx.moveTo(x, y - h * 0.74);
    ctx.lineTo(x - h * 0.12, y - h * 0.6);
    ctx.stroke();
    staff(ctx, x - h * 0.15, y - h * 0.62, -0.3, h * 1.2, c, "sponge");
  } else if (duty === "linstock") {
    ctx.moveTo(x, y - h * 0.74);
    ctx.lineTo(x + h * 0.14, y - h * 0.68);
    ctx.stroke();
    staff(ctx, x + h * 0.16, y - h * 0.7, 0.35, h * 0.7, c, "match");
  } else {
    ctx.moveTo(x, y - h * 0.74);
    ctx.lineTo(x + h * 0.12, y - h * 0.55);
    ctx.stroke();
    staff(ctx, x + h * 0.12, y - h * 0.55, 1.15, h * 0.55, c, "plain");
  }
}

/** A long staff held at `x, y`, tipped at angle `lean` from upright: the sponge and rammer, the linstock with its smouldering match, a handspike. */
function staff(ctx: Ctx, x: number, y: number, lean: number, length: number, c: GunColors, tip: "sponge" | "match" | "plain") {
  const top = { x: x + Math.sin(lean) * length * 0.75, y: y - Math.cos(lean) * length * 0.75 };
  const foot = { x: x - Math.sin(lean) * length * 0.25, y: y + Math.cos(lean) * length * 0.25 };
  ctx.strokeStyle = css(shade(c.wood, 1.25));
  ctx.lineWidth = Math.max(0.8, length * 0.025);
  ctx.beginPath();
  ctx.moveTo(foot.x, foot.y);
  ctx.lineTo(top.x, top.y);
  ctx.stroke();
  if (tip === "sponge") {
    ctx.fillStyle = css(c.coatDark);
    ctx.beginPath();
    ctx.ellipse(top.x, top.y, length * 0.03, length * 0.07, lean, 0, Math.PI * 2);
    ctx.fill();
  } else if (tip === "match") {
    ctx.fillStyle = "rgb(255 140 50)";
    ctx.beginPath();
    ctx.arc(top.x, top.y, Math.max(1, length * 0.03), 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Crouched behind the wheel, hands over the shako. */
function crouching(ctx: Ctx, x: number, y: number, wheel: number, c: GunColors, facing: 1 | -1) {
  const h = wheel * 1.55;
  ctx.fillStyle = css(c.trousers);
  ctx.fillRect(x - h * 0.1 * facing, y - h * 0.18, h * 0.2 * facing, h * 0.08);
  ctx.fillStyle = css(c.coat);
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.3, h * 0.16, h * 0.13, 0.5 * facing, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(c.coatDark);
  ctx.fillRect(x + h * 0.08 * facing - h * 0.05, y - h * 0.5, h * 0.11, h * 0.1);
  ctx.strokeStyle = css(c.coat);
  ctx.lineWidth = Math.max(1, h * 0.06);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y - h * 0.38);
  ctx.lineTo(x + h * 0.1 * facing, y - h * 0.48);
  ctx.stroke();
}
