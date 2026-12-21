import { css, mix, shade, type Rgb } from "../../scene/color";
import type { Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";
import type { GunPose } from "../types";

/*
 * A self-propelled howitzer of the 1970s side-on, facing right: a long
 * tracked hull with seven road wheels, a big slab-sided turret set well
 * back, and a long barrel with a fume extractor and a muzzle brake. The
 * commander stands in his hatch with a headset on; a loader waits at the
 * open rear door with the next round. With rounds landing close the hatch
 * is shut and the loader is down behind the hull. `unit` is the size the
 * other eras call a wheel: the whole vehicle is about five of them long.
 */

type GunColors = { olive: Rgb; oliveLight: Rgb; oliveDark: Rgb; track: Rgb; rubber: Rgb; steel: Rgb; rim: Rgb; uniform: Rgb; skin: Rgb; brass: Rgb; star: Rgb };

const COLORS: Record<Appearance, GunColors> = {
  day: {
    olive: [92, 98, 58],
    oliveLight: [128, 134, 84],
    oliveDark: [58, 62, 38],
    track: [50, 46, 40],
    rubber: [34, 33, 32],
    steel: [86, 88, 84],
    rim: [255, 244, 214],
    uniform: [84, 92, 60],
    skin: [206, 164, 130],
    brass: [196, 160, 80],
    star: [232, 228, 210],
  },
  night: {
    olive: [52, 66, 68],
    oliveLight: [96, 116, 128],
    oliveDark: [24, 32, 38],
    track: [14, 18, 24],
    rubber: [10, 13, 18],
    steel: [58, 70, 84],
    rim: [176, 198, 230],
    uniform: [50, 62, 66],
    skin: [96, 92, 96],
    brass: [96, 92, 76],
    star: [150, 164, 180],
  },

};

/** Where the barrel pivots in the turret's front, and how far the muzzle is from there, in units. */
const TRUNNION = { x: 0.35, y: 1.42 };
const BARREL = 2.75;

/** The howitzer standing on the ground at (x, y). */
export function drawHowitzer(ctx: Ctx, x: number, y: number, unit: number, pose: GunPose, appearance: Appearance) {
  const c = COLORS[appearance];
  const ducking = pose.crew === "ducking";
  // The whole vehicle rocks back on its suspension as it fires.
  const rock = pose.recoil * 0.035;
  if (ducking) crouchedLoader(ctx, x - unit * 3.55, y, unit, c);
  else loader(ctx, x - unit * 3.6, y, unit, c);
  runningGear(ctx, x, y, unit, c);
  ctx.save();
  ctx.translate(x - unit * 2.4, y - unit * 0.55);
  ctx.rotate(-rock);
  ctx.translate(-(x - unit * 2.4), -(y - unit * 0.55));
  barrel(ctx, x, y, unit, pose, c);
  hull(ctx, x, y, unit, c);
  turret(ctx, x, y, unit, c, ducking);
  ctx.restore();
}

/** The muzzle at rest, from the point the howitzer is drawn at. */
export function howitzerMuzzle(unit: number, elevation: number) {
  const angle = (elevation * Math.PI) / 180;
  return { x: unit * TRUNNION.x + Math.cos(angle) * unit * BARREL, y: -unit * TRUNNION.y - Math.sin(angle) * unit * BARREL };
}

/** Tracks, road wheels, the drive sprocket at the front and the idler at the back. */
function runningGear(ctx: Ctx, x: number, y: number, u: number, c: GunColors) {
  const left = x - u * 3.1;
  const right = x + u * 1.75;
  const top = y - u * 0.62;
  ctx.fillStyle = css(c.track);
  ctx.beginPath();
  ctx.moveTo(left + u * 0.3, top);
  ctx.lineTo(right - u * 0.25, top);
  ctx.quadraticCurveTo(right + u * 0.12, top + u * 0.1, right - u * 0.05, y - u * 0.2);
  ctx.lineTo(right - u * 0.45, y);
  ctx.lineTo(left + u * 0.45, y);
  ctx.quadraticCurveTo(left - u * 0.1, y - u * 0.3, left + u * 0.3, top);
  ctx.closePath();
  ctx.fill();
  // Track links: a row of small teeth along the bottom run.
  ctx.fillStyle = css(shade(c.track, 1.5));
  for (let k = 0; k < 22; k++) ctx.fillRect(left + u * 0.48 + k * u * 0.195, y - u * 0.04, u * 0.11, u * 0.05);
  for (let k = 0; k < 7; k++) roadWheel(ctx, left + u * 0.62 + k * u * 0.6, y - u * 0.27, u * 0.25, c);
  roadWheel(ctx, right - u * 0.2, y - u * 0.42, u * 0.2, c);
  roadWheel(ctx, left + u * 0.22, y - u * 0.4, u * 0.19, c);
}

function roadWheel(ctx: Ctx, x: number, y: number, r: number, c: GunColors) {
  ctx.fillStyle = css(c.rubber);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(c.oliveDark);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(c.olive);
  ctx.beginPath();
  ctx.arc(x, y, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

/** The hull: a low box with a sloped nose, the engine deck forward, stowage bins and a towing eye. */
function hull(ctx: Ctx, x: number, y: number, u: number, c: GunColors) {
  const left = x - u * 3.15;
  const right = x + u * 1.85;
  const deck = y - u * 1.05;
  const sill = y - u * 0.55;
  const g = ctx.createLinearGradient(0, deck, 0, sill);
  g.addColorStop(0, css(c.oliveLight));
  g.addColorStop(0.25, css(c.olive));
  g.addColorStop(1, css(c.oliveDark));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(left, sill);
  ctx.lineTo(left, deck + u * 0.04);
  ctx.lineTo(left + u * 0.1, deck);
  ctx.lineTo(right - u * 0.75, deck);
  ctx.lineTo(right, sill - u * 0.12);
  ctx.lineTo(right - u * 0.1, sill);
  ctx.closePath();
  ctx.fill();
  // Mudguard along the top of the track, in shadow below.
  ctx.fillStyle = css(c.oliveDark);
  ctx.fillRect(left - u * 0.04, sill - u * 0.03, right - left - u * 0.05, u * 0.07);
  // Engine louvres on the nose, stowage bins and their latches along the side.
  ctx.strokeStyle = css(c.oliveDark, 0.9);
  ctx.lineWidth = Math.max(0.6, u * 0.02);
  ctx.beginPath();
  for (let k = 0; k < 5; k++) {
    ctx.moveTo(right - u * (1.5 - k * 0.12), deck + u * 0.08);
    ctx.lineTo(right - u * (1.42 - k * 0.12), deck + u * 0.3);
  }
  for (const bx of [-2.7, -2.0, -1.3]) ctx.rect(x + bx * u, deck + u * 0.12, u * 0.58, u * 0.26);
  ctx.stroke();
  ctx.fillStyle = css(c.star);
  star(ctx, x - u * 0.35, deck + u * 0.26, u * 0.11);
  // The rear door standing open, and a headlamp on the nose.
  ctx.fillStyle = css(c.oliveDark);
  ctx.fillRect(left - u * 0.08, deck + u * 0.06, u * 0.08, u * 0.44);
  ctx.fillStyle = css(mix(c.steel, c.rim, 0.5));
  ctx.beginPath();
  ctx.arc(right - u * 0.5, deck + u * 0.16, u * 0.05, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = css(c.rim, 0.3);
  ctx.lineWidth = Math.max(0.6, u * 0.018);
  ctx.beginPath();
  ctx.moveTo(left + u * 0.1, deck + u * 0.01);
  ctx.lineTo(right - u * 0.75, deck + u * 0.01);
  ctx.stroke();
}

function star(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
    const d = k % 2 ? r * 0.42 : r;
    ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

/** The turret: a tall slab-sided box set back on the hull, a cupola with its machine-gun mount, a rack on the bustle. */
function turret(ctx: Ctx, x: number, y: number, u: number, c: GunColors, shut: boolean) {
  const deck = y - u * 1.05;
  const roof = y - u * 1.86;
  const back = x - u * 2.55;
  const front = x + u * 0.5;
  if (!shut) commander(ctx, x - u * 1.35, roof, u, c);
  const g = ctx.createLinearGradient(0, roof, 0, deck);
  g.addColorStop(0, css(c.oliveLight));
  g.addColorStop(0.2, css(c.olive));
  g.addColorStop(1, css(shade(c.olive, 0.8)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(back, deck);
  ctx.lineTo(back - u * 0.06, roof + u * 0.14);
  ctx.lineTo(back + u * 0.12, roof);
  ctx.lineTo(front - u * 0.55, roof);
  ctx.lineTo(front, roof + u * 0.3);
  ctx.lineTo(front + u * 0.04, deck);
  ctx.closePath();
  ctx.fill();
  // The mantlet where the barrel comes through, darker and rounded.
  ctx.fillStyle = css(c.oliveDark);
  ctx.beginPath();
  ctx.ellipse(x + u * TRUNNION.x, y - u * TRUNNION.y, u * 0.2, u * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Weld seams, a side hatch, the bustle rack with rolled camouflage net.
  ctx.strokeStyle = css(c.oliveDark, 0.85);
  ctx.lineWidth = Math.max(0.6, u * 0.02);
  ctx.beginPath();
  ctx.rect(x - u * 1.15, roof + u * 0.22, u * 0.5, u * 0.42);
  ctx.moveTo(back + u * 0.5, roof + u * 0.04);
  ctx.lineTo(back + u * 0.46, deck - u * 0.02);
  ctx.stroke();
  ctx.fillStyle = css(mix(c.oliveDark, c.uniform, 0.4));
  ctx.beginPath();
  ctx.ellipse(back + u * 0.18, roof + u * 0.42, u * 0.2, u * 0.13, 0, 0, Math.PI * 2);
  ctx.fill();
  // The cupola, and its hatch lid: standing open behind the commander, or flat when shut.
  ctx.fillStyle = css(c.oliveDark);
  ctx.fillRect(x - u * 1.62, roof - u * 0.09, u * 0.56, u * 0.1);
  if (shut) ctx.fillRect(x - u * 1.58, roof - u * 0.13, u * 0.48, u * 0.05);
  else ctx.fillRect(x - u * 1.66, roof - u * 0.4, u * 0.06, u * 0.33);
  // The machine gun on its pintle, pointing forward.
  ctx.strokeStyle = css(c.steel);
  ctx.lineWidth = Math.max(0.8, u * 0.035);
  ctx.beginPath();
  ctx.moveTo(x - u * 0.95, roof);
  ctx.lineTo(x - u * 0.95, roof - u * 0.2);
  ctx.moveTo(x - u * 1.12, roof - u * 0.22);
  ctx.lineTo(x - u * 0.42, roof - u * 0.26);
  ctx.stroke();
  // A whip aerial.
  ctx.lineWidth = Math.max(0.5, u * 0.012);
  ctx.beginPath();
  ctx.moveTo(back + u * 0.3, roof);
  ctx.quadraticCurveTo(back + u * 0.26, roof - u * 0.8, back + u * 0.05, roof - u * 1.35);
  ctx.stroke();
  ctx.strokeStyle = css(c.rim, 0.35);
  ctx.lineWidth = Math.max(0.6, u * 0.02);
  ctx.beginPath();
  ctx.moveTo(back + u * 0.12, roof + u * 0.01);
  ctx.lineTo(front - u * 0.55, roof + u * 0.01);
  ctx.stroke();
}

/** The barrel: a thick sleeve at the mantlet, the fume extractor half-way, the double-baffle brake at the muzzle. */
function barrel(ctx: Ctx, x: number, y: number, u: number, pose: GunPose, c: GunColors) {
  const angle = (pose.elevation * Math.PI) / 180;
  const slide = pose.recoil * u * 0.42;
  ctx.save();
  ctx.translate(x + u * TRUNNION.x, y - u * TRUNNION.y);
  ctx.rotate(-angle);
  ctx.translate(-slide, 0);
  const g = ctx.createLinearGradient(0, -u * 0.09, 0, u * 0.09);
  g.addColorStop(0, css(c.oliveLight));
  g.addColorStop(0.45, css(c.olive));
  g.addColorStop(1, css(c.oliveDark));
  ctx.fillStyle = g;
  ctx.fillRect(-u * 0.1, -u * 0.075, u * (BARREL - 0.1), u * 0.15);
  ctx.fillRect(-u * 0.1, -u * 0.11, u * 0.85, u * 0.22);
  ctx.fillRect(u * 1.35, -u * 0.115, u * 0.42, u * 0.23);
  // The muzzle brake: two collars with a gap the blast vents through.
  ctx.fillRect(u * (BARREL - 0.36), -u * 0.12, u * 0.13, u * 0.24);
  ctx.fillRect(u * (BARREL - 0.15), -u * 0.12, u * 0.15, u * 0.24);
  ctx.fillStyle = css(c.track);
  ctx.fillRect(u * (BARREL - 0.23), -u * 0.05, u * 0.08, u * 0.1);
  ctx.restore();
}

/** The commander from the chest up in his hatch: helmet, headset, one hand on the cupola. */
function commander(ctx: Ctx, x: number, roof: number, u: number, c: GunColors) {
  ctx.fillStyle = css(c.uniform);
  ctx.beginPath();
  ctx.moveTo(x - u * 0.17, roof);
  ctx.quadraticCurveTo(x - u * 0.17, roof - u * 0.34, x, roof - u * 0.36);
  ctx.quadraticCurveTo(x + u * 0.17, roof - u * 0.34, x + u * 0.19, roof);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(c.skin);
  ctx.beginPath();
  ctx.arc(x + u * 0.02, roof - u * 0.45, u * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(c.oliveDark);
  ctx.beginPath();
  ctx.arc(x + u * 0.01, roof - u * 0.48, u * 0.115, Math.PI * 0.95, Math.PI * 2.05);
  ctx.fill();
  ctx.fillRect(x - u * 0.06, roof - u * 0.5, u * 0.07, u * 0.12);
}

/** The loader standing at the rear door with a round cradled in his arms. */
function loader(ctx: Ctx, x: number, y: number, u: number, c: GunColors) {
  ctx.fillStyle = css(shade(c.uniform, 0.85));
  ctx.fillRect(x - u * 0.1, y - u * 0.6, u * 0.09, u * 0.6);
  ctx.fillRect(x + u * 0.02, y - u * 0.6, u * 0.09, u * 0.6);
  ctx.fillStyle = css(c.uniform);
  ctx.beginPath();
  ctx.moveTo(x - u * 0.14, y - u * 0.55);
  ctx.lineTo(x - u * 0.12, y - u * 1.02);
  ctx.lineTo(x + u * 0.14, y - u * 1.02);
  ctx.lineTo(x + u * 0.14, y - u * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(c.skin);
  ctx.beginPath();
  ctx.arc(x + u * 0.02, y - u * 1.12, u * 0.085, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(c.oliveDark);
  ctx.beginPath();
  ctx.arc(x + u * 0.02, y - u * 1.15, u * 0.1, Math.PI, Math.PI * 2);
  ctx.fill();
  // The round: an olive shell with a yellow band and a brass-coloured fuze.
  ctx.save();
  ctx.translate(x + u * 0.05, y - u * 0.78);
  ctx.rotate(-0.25);
  ctx.fillStyle = css(c.oliveLight);
  ctx.fillRect(-u * 0.05, -u * 0.07, u * 0.42, u * 0.14);
  ctx.fillStyle = css(c.brass);
  ctx.beginPath();
  ctx.moveTo(u * 0.37, -u * 0.07);
  ctx.lineTo(u * 0.52, 0);
  ctx.lineTo(u * 0.37, u * 0.07);
  ctx.fill();
  ctx.fillRect(u * 0.08, -u * 0.07, u * 0.05, u * 0.14);
  ctx.restore();
  ctx.strokeStyle = css(c.uniform);
  ctx.lineWidth = u * 0.08;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x - u * 0.06, y - u * 0.96);
  ctx.lineTo(x + u * 0.2, y - u * 0.76);
  ctx.stroke();
  ctx.lineCap = "butt";
}

/** The loader down on one knee behind the hull, an arm over his helmet. */
function crouchedLoader(ctx: Ctx, x: number, y: number, u: number, c: GunColors) {
  ctx.fillStyle = css(c.uniform);
  ctx.beginPath();
  ctx.ellipse(x + u * 0.1, y - u * 0.3, u * 0.24, u * 0.3, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - u * 0.08, y - u * 0.14, u * 0.4, u * 0.14);
  ctx.fillStyle = css(c.oliveDark);
  ctx.beginPath();
  ctx.arc(x + u * 0.26, y - u * 0.56, u * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = css(c.uniform);
  ctx.lineWidth = u * 0.08;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x + u * 0.08, y - u * 0.48);
  ctx.quadraticCurveTo(x + u * 0.2, y - u * 0.76, x + u * 0.36, y - u * 0.62);
  ctx.stroke();
  ctx.lineCap = "butt";
}
