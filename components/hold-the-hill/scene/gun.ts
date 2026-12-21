import { css, mix, shade, type Rgb } from "@/components/over-short/scene/color";
import { dab, type Ctx } from "@/components/over-short/scene/paint";
import type { Palette } from "./palette";

/*
 * The field gun, side on: two spoked wheels on their axle, the box trail
 * running back to its spade in the ground, the cradle with the recoil
 * cylinder under the barrel, the sight, and the shield in front with its
 * rolled edge and rivets. `f` is the figure scale, the same as the men's,
 * so the gun stands a little lower than a man. It runs back on its slide
 * when it fires and flashes at the muzzle; a gun that has taken a direct
 * hit is drawn wrecked and scorched.
 */

export type GunState = {
  /** Degrees above the horizontal, towards the enemy. */
  aim: number;
  /** Seconds since it fired; past a second and a half it has settled. */
  since: number;
  destroyed: boolean;
};

const WHEEL = 1;
const BREECH = 1.15;
const MUZZLE = 3.1;
/** Barrel thickness at the breech and at the muzzle. */
const BORE = { breech: 0.17, muzzle: 0.11 };

/** Draws the gun with the middle of its axle above (x, ground). `toward` is 1 when it points right. */
export function drawGun(ctx: Ctx, x: number, ground: number, f: number, toward: number, palette: Palette, gun: GunState) {
  const recoil = gun.since >= 0 && gun.since < 1.5 ? Math.exp(-gun.since * 5) * (1 - Math.exp(-gun.since * 60)) : 0;
  const metal = gun.destroyed ? mix(palette.metal, [34, 30, 28], 0.6) : palette.metal;
  const wood = gun.destroyed ? shade(palette.wood, 0.45) : palette.wood;
  const axle = { x: 0, y: -WHEEL * f };
  ctx.save();
  ctx.translate(x - toward * recoil * f * 0.12, ground);
  ctx.scale(toward, 1);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  trail(ctx, f, metal, wood, palette);
  const angle = gun.destroyed ? -0.25 : (Math.max(-5, Math.min(85, gun.aim)) * Math.PI) / 180;
  barrel(ctx, f, axle, angle, recoil, metal, palette, gun.destroyed);
  shield(ctx, f, metal, palette, gun.destroyed);
  wheel(ctx, f, axle, recoil, metal, wood, palette, gun.destroyed);
  if (gun.destroyed) scorch(ctx, f);
  else if (gun.since >= 0 && gun.since < 0.14) {
    const muzzle = muzzlePoint(f, axle, angle, recoil);
    flash(ctx, muzzle, Math.cos(angle), -Math.sin(angle), f, palette, 1 - gun.since / 0.14);
  }
  ctx.restore();
}

/** Where the muzzle is, relative to the gun's axle point on the ground, for the smoke the scene adds. */
export function muzzleOffset(f: number, aim: number) {
  const angle = (aim * Math.PI) / 180;
  const p = muzzlePoint(f, { x: 0, y: -WHEEL * f }, angle, 0);
  return { x: p.x, y: p.y };
}

function muzzlePoint(f: number, axle: { x: number; y: number }, angle: number, recoil: number) {
  const pivot = { x: axle.x + 0.05 * f, y: axle.y - 0.16 * f };
  const reach = (MUZZLE - recoil * 0.5) * f;
  return { x: pivot.x + Math.cos(angle) * reach, y: pivot.y - Math.sin(angle) * reach };
}

function trail(ctx: Ctx, f: number, metal: Rgb, wood: Rgb, palette: Palette) {
  // The box trail from under the axle down to the ground behind, with its spade dug in and a handspike.
  ctx.fillStyle = css(shade(metal, 0.82));
  ctx.beginPath();
  ctx.moveTo(0.1 * f, -WHEEL * f - 0.1 * f);
  ctx.lineTo(-3.0 * f, -0.24 * f);
  ctx.lineTo(-3.05 * f, -0.02 * f);
  ctx.lineTo(0.05 * f, -WHEEL * f + 0.22 * f);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(mix(metal, palette.lit, 0.35), 0.6);
  ctx.lineWidth = f * 0.025;
  ctx.beginPath();
  ctx.moveTo(0.05 * f, -WHEEL * f - 0.04 * f);
  ctx.lineTo(-2.95 * f, -0.19 * f);
  ctx.stroke();
  ctx.fillStyle = css(shade(metal, 0.6));
  ctx.beginPath();
  ctx.moveTo(-3.08 * f, -0.26 * f);
  ctx.lineTo(-2.92 * f, -0.26 * f);
  ctx.lineTo(-2.98 * f, 0.08 * f);
  ctx.lineTo(-3.12 * f, 0.08 * f);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(wood);
  ctx.lineWidth = f * 0.05;
  ctx.beginPath();
  ctx.moveTo(-2.7 * f, -0.28 * f);
  ctx.lineTo(-2.45 * f, -0.75 * f);
  ctx.stroke();
}

function barrel(ctx: Ctx, f: number, axle: { x: number; y: number }, angle: number, recoil: number, metal: Rgb, palette: Palette, destroyed: boolean) {
  ctx.save();
  ctx.translate(axle.x + 0.05 * f, axle.y - 0.16 * f);
  ctx.rotate(-angle);
  // The cradle and the recoil cylinder stay put; the barrel slides back along them when it fires.
  ctx.fillStyle = css(shade(metal, 0.75));
  ctx.beginPath();
  ctx.roundRect(-0.6 * f, 0.08 * f, 2.2 * f, 0.22 * f, 0.06 * f);
  ctx.fill();
  ctx.fillStyle = css(shade(metal, 0.65));
  ctx.beginPath();
  ctx.roundRect(-0.3 * f, -0.08 * f, 0.5 * f, 0.3 * f, 0.06 * f);
  ctx.fill();
  const back = recoil * 0.5 * f;
  ctx.translate(-back, 0);
  const length = destroyed ? MUZZLE * 0.55 : MUZZLE;
  ctx.fillStyle = css(metal);
  ctx.beginPath();
  ctx.moveTo(-BREECH * f, -BORE.breech * f);
  ctx.lineTo(length * f, -BORE.muzzle * f);
  ctx.lineTo(length * f, BORE.muzzle * f);
  ctx.lineTo(-BREECH * f, BORE.breech * f);
  ctx.closePath();
  ctx.fill();
  // The breech block, the muzzle swell and a line of light along the top.
  ctx.fillStyle = css(shade(metal, 0.7));
  ctx.fillRect(-BREECH * f - 0.14 * f, -0.2 * f, 0.26 * f, 0.4 * f);
  if (!destroyed) ctx.fillRect((length - 0.16) * f, -0.14 * f, 0.16 * f, 0.28 * f);
  else {
    // A torn, splayed end where the barrel burst.
    ctx.fillStyle = css([40, 34, 30]);
    ctx.beginPath();
    ctx.moveTo(length * f, -0.12 * f);
    ctx.lineTo((length + 0.18) * f, -0.2 * f);
    ctx.lineTo((length + 0.08) * f, 0);
    ctx.lineTo((length + 0.2) * f, 0.18 * f);
    ctx.lineTo(length * f, 0.1 * f);
    ctx.fill();
  }
  ctx.strokeStyle = css(mix(metal, palette.lit, 0.5), 0.7 * (1 - palette.night * 0.5));
  ctx.lineWidth = f * 0.03;
  ctx.beginPath();
  ctx.moveTo(-BREECH * f, -0.1 * f);
  ctx.lineTo(length * f, -0.06 * f);
  ctx.stroke();
  // The sight on its bracket by the breech.
  ctx.fillStyle = css(shade(metal, 0.5));
  ctx.fillRect(-0.6 * f, -0.34 * f, 0.05 * f, 0.22 * f);
  ctx.fillRect(-0.7 * f, -0.38 * f, 0.22 * f, 0.07 * f);
  ctx.restore();
}

function shield(ctx: Ctx, f: number, metal: Rgb, palette: Palette, destroyed: boolean) {
  // Seen a little from the front, so its face shows as a narrow plate, darker at the edges, with rivets.
  const plate: [number, number][] = destroyed
    ? [
        [0.3, -0.45],
        [0.48, -0.42],
        [0.52, -1.3],
        [0.42, -1.05],
        [0.36, -1.45],
      ]
    : [
        [0.32, -0.5],
        [0.62, -0.46],
        [0.52, -2.35],
        [0.2, -2.3],
      ];
  ctx.fillStyle = css(metal);
  ctx.beginPath();
  plate.forEach(([px, py], i) => (i ? ctx.lineTo(px * f, py * f) : ctx.moveTo(px * f, py * f)));
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = css(shade(metal, 0.55));
  ctx.lineWidth = f * 0.04;
  ctx.stroke();
  if (destroyed) return;
  ctx.strokeStyle = css(mix(metal, palette.lit, 0.45), 0.75 * (1 - palette.night * 0.4));
  ctx.lineWidth = f * 0.06;
  ctx.beginPath();
  ctx.moveTo(0.21 * f, -2.29 * f);
  ctx.lineTo(0.53 * f, -2.34 * f);
  ctx.stroke();
  ctx.fillStyle = css(shade(metal, 0.55));
  for (let i = 0; i < 6; i++) {
    const t = i / 5;
    ctx.beginPath();
    ctx.arc((0.5 - t * 0.12) * f, (-0.62 - t * 1.55) * f, f * 0.028, 0, Math.PI * 2);
    ctx.fill();
  }
}

function wheel(ctx: Ctx, f: number, axle: { x: number; y: number }, recoil: number, metal: Rgb, wood: Rgb, palette: Palette, destroyed: boolean) {
  const r = WHEEL * f;
  ctx.save();
  ctx.translate(axle.x, axle.y);
  if (destroyed) {
    ctx.translate(0.1 * f, 0.15 * f);
    ctx.rotate(0.12);
  }
  // Iron tyre, wooden felloe, twelve spokes, the hub.
  ctx.strokeStyle = css(shade(metal, 0.5));
  ctx.lineWidth = f * 0.1;
  ctx.beginPath();
  ctx.arc(0, 0, r - f * 0.05, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = css(wood);
  ctx.lineWidth = f * 0.09;
  ctx.beginPath();
  ctx.arc(0, 0, r - f * 0.14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = f * 0.05;
  const turn = recoil * 0.5;
  for (let i = 0; i < 12; i++) {
    if (destroyed && i % 4 === 1) continue;
    const a = (i / 12) * Math.PI * 2 - turn;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * f * 0.12, Math.sin(a) * f * 0.12);
    ctx.lineTo(Math.cos(a) * (r - f * 0.17), Math.sin(a) * (r - f * 0.17));
    ctx.stroke();
  }
  ctx.fillStyle = css(shade(metal, 0.6));
  ctx.beginPath();
  ctx.arc(0, 0, f * 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = css(mix(metal, palette.lit, 0.4));
  ctx.beginPath();
  ctx.arc(0, 0, f * 0.07, 0, Math.PI * 2);
  ctx.fill();
  if (!palette.night && !destroyed) {
    ctx.strokeStyle = css(palette.lit, 0.4);
    ctx.lineWidth = f * 0.04;
    ctx.beginPath();
    ctx.arc(0, 0, r - f * 0.04, Math.PI * 0.8, Math.PI * 1.35);
    ctx.stroke();
  }
  ctx.restore();
}

function scorch(ctx: Ctx, f: number) {
  dab(ctx, -0.6 * f, -0.4 * f, 2.2 * f, [20, 16, 14], 0.45, 0.4);
}

/** The flash at the muzzle: a white-hot core, a tongue of flame thrown out along the barrel, a ring of sparks; at night it lights the crew. */
function flash(ctx: Ctx, muzzle: { x: number; y: number }, dx: number, dy: number, f: number, palette: Palette, strength: number) {
  dab(ctx, muzzle.x, muzzle.y, f * (palette.night ? 7 : 2.5), [255, 200, 120], (palette.night ? 0.55 : 0.35) * strength);
  const tip = { x: muzzle.x + dx * f * 1.4 * strength, y: muzzle.y + dy * f * 1.4 * strength };
  const side = { x: -dy * f * 0.32, y: dx * f * 0.32 };
  ctx.fillStyle = `rgb(255 214 140 / ${(0.9 * strength).toFixed(2)})`;
  ctx.beginPath();
  ctx.moveTo(muzzle.x + side.x, muzzle.y + side.y);
  ctx.quadraticCurveTo(muzzle.x + dx * f * 0.5 + side.x * 1.4, muzzle.y + dy * f * 0.5 + side.y * 1.4, tip.x, tip.y);
  ctx.quadraticCurveTo(muzzle.x + dx * f * 0.5 - side.x * 1.4, muzzle.y + dy * f * 0.5 - side.y * 1.4, muzzle.x - side.x, muzzle.y - side.y);
  ctx.fill();
  dab(ctx, muzzle.x + dx * f * 0.25, muzzle.y + dy * f * 0.25, f * 0.45, [255, 250, 230], strength);
  ctx.strokeStyle = `rgb(255 230 170 / ${(0.8 * strength).toFixed(2)})`;
  ctx.lineWidth = Math.max(0.6, f * 0.03);
  for (let i = 0; i < 7; i++) {
    const a = Math.atan2(dy, dx) + (i - 3) * 0.32;
    const r0 = f * 0.4;
    const r1 = f * (0.7 + (i % 3) * 0.2) * (1.4 - strength * 0.4);
    ctx.beginPath();
    ctx.moveTo(muzzle.x + Math.cos(a) * r0, muzzle.y + Math.sin(a) * r0);
    ctx.lineTo(muzzle.x + Math.cos(a) * r1, muzzle.y + Math.sin(a) * r1);
    ctx.stroke();
  }
}
