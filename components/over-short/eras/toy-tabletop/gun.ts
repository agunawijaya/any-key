import { css, shade } from "../../scene/color";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance } from "../../scene/side";
import type { GunPose } from "../types";
import { lit, PAINT, toyLight, type ToyLight } from "./palette";

/*
 * A spring cannon side-on, facing right: a blue tin barrel with the coils
 * of its spring showing at the breech and a pull-knob behind, on a red
 * wooden block with two yellow wheels. Its crew are three painted peg
 * soldiers on round green stands. When the other side's marshmallows land
 * close, they tip over flat on their backs, stands in the air. Drawn at
 * any size from the wheel's diameter; firing lets the spring go, so the
 * knob snaps forward and the barrel jumps back.
 */

/** The barrel pivots this far above the axle and reaches this far out, in wheels. */
const PIVOT = { x: 0.05, y: 0.62 };
const BARREL = 1.9;

export function drawSpringCannon(ctx: Ctx, x: number, y: number, wheel: number, pose: GunPose, appearance: Appearance) {
  const light = toyLight(appearance, "ambient", appearance === "night" ? 1.15 : 1);
  const ducking = pose.crew === "ducking";
  dab(ctx, x + wheel * 0.5, y, wheel * 2.6, [36, 24, 48], light.night ? 0.4 : 0.24, 0.14);
  pegSoldier(ctx, x - wheel * 2.2, y, wheel, light, ducking, PAINT.red);
  carriage(ctx, x, y, wheel, light);
  barrel(ctx, x, y, wheel, pose, light);
  wheelOf(ctx, x, y - wheel / 2, wheel / 2, light);
  pegSoldier(ctx, x - wheel * 1.25, y, wheel, light, ducking, PAINT.blue);
  pegSoldier(ctx, x + wheel * 1.15, y, wheel, light, ducking, PAINT.red);
}

/** The muzzle at rest, from the point the cannon is drawn at. */
export function springCannonMuzzle(wheel: number, elevation: number) {
  const angle = (elevation * Math.PI) / 180;
  return { x: wheel * PIVOT.x + Math.cos(angle) * wheel * BARREL, y: -wheel * (0.5 + PIVOT.y) - Math.sin(angle) * wheel * BARREL };
}

/** The block the barrel rides on, with a wedge behind and a string to pull it by. */
function carriage(ctx: Ctx, x: number, y: number, wheel: number, light: ToyLight) {
  const body = lit(PAINT.red, light);
  ctx.fillStyle = css(body);
  ctx.beginPath();
  ctx.roundRect(x - wheel * 0.9, y - wheel * 0.95, wheel * 1.6, wheel * 0.55, wheel * 0.08);
  ctx.fill();
  ctx.fillStyle = css(shade(body, 1.22));
  ctx.fillRect(x - wheel * 0.86, y - wheel * 0.95, wheel * 1.5, wheel * 0.08);
  ctx.fillStyle = css(shade(body, 0.74));
  ctx.beginPath();
  ctx.moveTo(x - wheel * 0.9, y - wheel * 0.6);
  ctx.lineTo(x - wheel * 1.75, y);
  ctx.lineTo(x - wheel * 1.45, y);
  ctx.lineTo(x - wheel * 0.5, y - wheel * 0.4);
  ctx.closePath();
  ctx.fill();
  // The upright the barrel is pinned to.
  ctx.fillStyle = css(lit(PAINT.plain, light));
  ctx.beginPath();
  ctx.roundRect(x - wheel * 0.12, y - wheel * 1.22, wheel * 0.34, wheel * 0.36, wheel * 0.06);
  ctx.fill();
}

function barrel(ctx: Ctx, x: number, y: number, wheel: number, pose: GunPose, light: ToyLight) {
  const tin = lit(PAINT.blue, light);
  const kick = pose.recoil * wheel * 0.3;
  ctx.save();
  ctx.translate(x + wheel * PIVOT.x, y - wheel * (0.5 + PIVOT.y));
  ctx.rotate((-pose.elevation * Math.PI) / 180);
  ctx.translate(-kick, 0);
  // The spring: stretched back while the cannon is cocked, gone slack for a moment after firing.
  const spring = wheel * (0.55 - pose.recoil * 0.3);
  ctx.strokeStyle = css(lit([200, 204, 214], light));
  ctx.lineWidth = Math.max(1, wheel * 0.045);
  ctx.beginPath();
  for (let k = 0; k <= 12; k++) ctx.lineTo(-wheel * 0.5 - (k / 12) * spring, (k % 2 ? 1 : -1) * wheel * 0.1);
  ctx.stroke();
  ctx.fillStyle = css(lit(PAINT.yellow, light));
  ctx.beginPath();
  ctx.arc(-wheel * 0.5 - spring - wheel * 0.08, 0, wheel * 0.13, 0, Math.PI * 2);
  ctx.fill();
  const g = ctx.createLinearGradient(0, -wheel * 0.17, 0, wheel * 0.17);
  g.addColorStop(0, css(shade(tin, 1.35)));
  g.addColorStop(0.45, css(tin));
  g.addColorStop(1, css(shade(tin, 0.62)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-wheel * 0.55, -wheel * 0.17, wheel * (BARREL + 0.55), wheel * 0.34, wheel * 0.07);
  ctx.fill();
  // Painted bands and the flared mouth.
  ctx.fillStyle = css(lit(PAINT.yellow, light));
  ctx.fillRect(wheel * 0.3, -wheel * 0.17, wheel * 0.1, wheel * 0.34);
  ctx.fillRect(wheel * 1.1, -wheel * 0.17, wheel * 0.1, wheel * 0.34);
  ctx.fillStyle = css(lit(PAINT.red, light));
  ctx.beginPath();
  ctx.roundRect(wheel * (BARREL - 0.14), -wheel * 0.23, wheel * 0.16, wheel * 0.46, wheel * 0.04);
  ctx.fill();
  ctx.restore();
}

function wheelOf(ctx: Ctx, x: number, y: number, radius: number, light: ToyLight) {
  const paint = lit(PAINT.yellow, light);
  ctx.fillStyle = css(paint);
  ctx.strokeStyle = css(shade(paint, 0.62));
  ctx.lineWidth = Math.max(1, radius * 0.1);
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = css(shade(paint, 1.2), 0.8);
  ctx.beginPath();
  ctx.arc(x - radius * 0.2, y - radius * 0.24, radius * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(lit(PAINT.red, light));
  for (let k = 0; k < 6; k++) {
    ctx.beginPath();
    ctx.arc(x + Math.cos((k * Math.PI) / 3) * radius * 0.62, y + Math.sin((k * Math.PI) / 3) * radius * 0.62, radius * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * A peg soldier on his stand at (x, y): a turned wooden body in a painted
 * coat with crossed white belts, a round head with dots for eyes, a tall
 * black hat with a yellow plume. Tipped over, he lies on his back with his
 * stand in the air, as stiff as he stood.
 */
function pegSoldier(ctx: Ctx, x: number, y: number, wheel: number, light: ToyLight, down: boolean, coat: (typeof PAINT)[keyof typeof PAINT]) {
  const u = wheel * 0.2;
  ctx.save();
  ctx.translate(x, y);
  if (down) {
    ctx.translate(-u * 1.2, -u * 0.95);
    ctx.rotate(-Math.PI / 2);
  }
  ctx.fillStyle = css(lit(PAINT.green, light));
  ctx.beginPath();
  ctx.ellipse(0, -u * 0.18, u * 1.3, u * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs, coat, head, hat: one peg, painted in bands.
  ctx.fillStyle = css(lit(PAINT.cream, light));
  ctx.fillRect(-u * 0.62, -u * 2.4, u * 1.24, u * 2.2);
  ctx.fillStyle = css(lit(PAINT.black, light));
  ctx.fillRect(-u * 0.06, -u * 2.2, u * 0.12, u * 2);
  const body = lit(coat, light);
  const g = ctx.createLinearGradient(-u * 0.8, 0, u * 0.8, 0);
  g.addColorStop(0, css(shade(body, 1.2)));
  g.addColorStop(1, css(shade(body, 0.7)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-u * 0.8, -u * 4.9, u * 1.6, u * 2.7, u * 0.4);
  ctx.fill();
  ctx.strokeStyle = css(lit(PAINT.cream, light));
  ctx.lineWidth = Math.max(0.8, u * 0.22);
  ctx.beginPath();
  ctx.moveTo(-u * 0.7, -u * 4.6);
  ctx.lineTo(u * 0.7, -u * 2.6);
  ctx.moveTo(u * 0.7, -u * 4.6);
  ctx.lineTo(-u * 0.7, -u * 2.6);
  ctx.stroke();
  ctx.fillStyle = css(lit([240, 196, 160], light));
  ctx.beginPath();
  ctx.arc(0, -u * 5.6, u * 0.78, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(lit(PAINT.black, light));
  ctx.beginPath();
  ctx.arc(u * 0.34, -u * 5.6, u * 0.11, 0, Math.PI * 2);
  ctx.arc(u * 0.02, -u * 5.6, u * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(-u * 0.74, -u * 7.7, u * 1.48, u * 1.7, u * 0.2);
  ctx.fill();
  ctx.fillRect(-u * 0.74, -u * 6.2, u * 1.9, u * 0.2);
  ctx.fillStyle = css(lit(PAINT.yellow, light));
  ctx.beginPath();
  ctx.ellipse(0, -u * 8, u * 0.26, u * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
