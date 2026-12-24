import { LIVERY, SHADOW_OFFSET, WRECK, type Livery } from "./palette";

/*
 * A tank seen from above, drawn about its own centre facing along +x: two
 * tracks whose treads run as it drives, the hull with its glacis, engine
 * deck and stowage, a turret with hatch and periscope, and the gun, which
 * jumps back when it fires. Light comes from the top-left of the table, so
 * the shading turns with the tank. A wreck is the same tank burnt out, its
 * turret knocked askew.
 */

type Ctx = CanvasRenderingContext2D;

export const HULL_LENGTH = 54;
export const TRACK_LENGTH = 62;
export const TRACK_WIDTH = 11;
export const HALF_WIDTH = 23;
const LIGHT = { x: -0.6, y: -0.8 };

export type TankPose = {
  x: number;
  y: number;
  heading: number;
  odometer: number;
  /** Seconds since it fired; the barrel recoils and runs out again. */
  sinceShot: number;
};

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A gradient across the hull from the lit side to the shaded side, wherever the tank is facing. */
function litGradient(ctx: Ctx, heading: number, reach: number, light: string, dark: string) {
  const c = Math.cos(-heading);
  const s = Math.sin(-heading);
  const lx = LIGHT.x * c - LIGHT.y * s;
  const ly = LIGHT.x * s + LIGHT.y * c;
  const g = ctx.createLinearGradient(lx * reach, ly * reach, -lx * reach, -ly * reach);
  g.addColorStop(0, light);
  g.addColorStop(1, dark);
  return g;
}

function track(ctx: Ctx, side: -1 | 1, livery: Livery, odometer: number) {
  const y = side * (HALF_WIDTH - TRACK_WIDTH / 2);
  roundRect(ctx, -TRACK_LENGTH / 2, y - TRACK_WIDTH / 2, TRACK_LENGTH, TRACK_WIDTH, 4);
  ctx.fillStyle = livery.track;
  ctx.fill();
  // Tread plates, sliding back along the ground as the tank drives on.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = livery.trackLight;
  const pitch = 5;
  const start = -TRACK_LENGTH / 2 - (odometer % pitch);
  for (let x = start; x < TRACK_LENGTH / 2; x += pitch) ctx.fillRect(x, y - TRACK_WIDTH / 2 + 1.2, 2.2, TRACK_WIDTH - 2.4);
  ctx.restore();
  // The road wheels showing through, a row of dull hubs.
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(-20 + i * 10, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function hull(ctx: Ctx, livery: Livery, heading: number) {
  const w = HALF_WIDTH * 2 - 8;
  roundRect(ctx, -HULL_LENGTH / 2, -w / 2, HULL_LENGTH, w, 5);
  ctx.fillStyle = litGradient(ctx, heading, 26, livery.light, livery.dark);
  ctx.fill();
  ctx.fillStyle = livery.body;
  roundRect(ctx, -HULL_LENGTH / 2 + 3, -w / 2 + 3, HULL_LENGTH - 6, w - 6, 3);
  ctx.fill();
  // The sloped glacis plate at the front, a little paler.
  ctx.fillStyle = livery.light;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(HULL_LENGTH / 2 - 3, -w / 2 + 3);
  ctx.lineTo(HULL_LENGTH / 2 - 11, -w / 2 + 6);
  ctx.lineTo(HULL_LENGTH / 2 - 11, w / 2 - 6);
  ctx.lineTo(HULL_LENGTH / 2 - 3, w / 2 - 3);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;
  // Engine deck grille at the back.
  ctx.strokeStyle = livery.dark;
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const x = -HULL_LENGTH / 2 + 5 + i * 2.6;
    ctx.moveTo(x, -8);
    ctx.lineTo(x, 8);
  }
  ctx.stroke();
  // Stowage boxes on the fenders and a pair of headlamps.
  ctx.fillStyle = livery.dark;
  ctx.fillRect(-8, -w / 2 + 1, 12, 4);
  ctx.fillRect(-14, w / 2 - 5, 9, 4);
  ctx.fillStyle = "#f4e7b0";
  ctx.beginPath();
  ctx.arc(HULL_LENGTH / 2 - 2, -w / 2 + 4, 1.8, 0, Math.PI * 2);
  ctx.arc(HULL_LENGTH / 2 - 2, w / 2 - 4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  // A side's stripe across the rear deck, so the two are told apart even in the dark.
  ctx.fillStyle = livery.stripe;
  ctx.globalAlpha = 0.75;
  ctx.fillRect(-HULL_LENGTH / 2 + 18, -w / 2 + 4, 3, w - 8);
  ctx.globalAlpha = 1;
}

function turret(ctx: Ctx, livery: Livery, heading: number, recoil: number) {
  // The gun first, so the turret sits over its breech.
  const barrelStart = 6 - recoil;
  ctx.fillStyle = livery.dark;
  ctx.fillRect(barrelStart, -2.8, 30, 5.6);
  ctx.fillStyle = livery.light;
  ctx.fillRect(barrelStart, -2.8, 30, 1.6);
  ctx.fillStyle = livery.dark;
  ctx.fillRect(barrelStart + 28, -4, 6, 8);
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  ctx.fillRect(barrelStart + 33, -1.6, 1.4, 3.2);
  ctx.save();
  ctx.shadowColor = "rgba(30, 20, 5, 0.45)";
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 1.5;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.ellipse(-3, 0, 14, 12.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = litGradient(ctx, heading, 13, livery.light, livery.dark);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(-3, 0, 11, 9.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = livery.body;
  ctx.fill();
  // Hatch, periscope and a glint of light on the dome.
  ctx.beginPath();
  ctx.arc(-6, 3.5, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = livery.dark;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-6, 3.5, 2.4, 0, Math.PI * 2);
  ctx.fillStyle = livery.light;
  ctx.fill();
  ctx.fillStyle = livery.dark;
  ctx.fillRect(-1, -6.5, 4, 3);
  ctx.beginPath();
  ctx.ellipse(-7, -4, 4, 2.2, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(255, 250, 220, 0.35)";
  ctx.fill();
}

/** The soft shadow a tank throws on the sand, drawn first under everything. */
export function tankShadow(ctx: Ctx, pose: Pick<TankPose, "x" | "y" | "heading">) {
  ctx.save();
  ctx.translate(pose.x + SHADOW_OFFSET.x, pose.y + SHADOW_OFFSET.y);
  ctx.rotate(pose.heading);
  ctx.scale(TANK_DRAW_SCALE, TANK_DRAW_SCALE);
  ctx.filter = "blur(3px)";
  ctx.fillStyle = "rgba(50, 32, 12, 0.42)";
  roundRect(ctx, -TRACK_LENGTH / 2, -HALF_WIDTH, TRACK_LENGTH, HALF_WIDTH * 2, 7);
  ctx.fill();
  ctx.restore();
}

/** A whip antenna at the turret's back with the side's pennant, so the two tanks are told apart at a glance. */
function pennant(ctx: Ctx, livery: Livery, sway: number) {
  ctx.strokeStyle = "rgba(20, 18, 12, 0.8)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-13, -6);
  ctx.lineTo(-27, -11 + sway);
  ctx.stroke();
  ctx.fillStyle = livery.stripe;
  ctx.beginPath();
  ctx.moveTo(-27, -11 + sway);
  ctx.lineTo(-36, -9 + sway * 1.6);
  ctx.lineTo(-27, -6 + sway);
  ctx.closePath();
  ctx.fill();
}

/** Drawn a little larger than the tank's footprint for the board's scale; the footprint is what collides. */
export const TANK_DRAW_SCALE = 1.15;

export function drawTank(ctx: Ctx, side: 0 | 1, pose: TankPose) {
  const livery = LIVERY[side];
  const recoil = 7 * Math.exp(-pose.sinceShot * 9) * (pose.sinceShot < 1 ? 1 : 0);
  ctx.save();
  ctx.translate(pose.x, pose.y);
  ctx.rotate(pose.heading);
  ctx.scale(TANK_DRAW_SCALE, TANK_DRAW_SCALE);
  track(ctx, -1, livery, pose.odometer);
  track(ctx, 1, livery, pose.odometer);
  hull(ctx, livery, pose.heading);
  turret(ctx, livery, pose.heading, recoil);
  pennant(ctx, livery, Math.sin(pose.odometer * 0.15) * 1.5);
  ctx.restore();
}

/** The shimmer round a tank that has just rolled in and cannot be hurt yet. */
export function drawShield(ctx: Ctx, x: number, y: number, left: number, time: number) {
  ctx.save();
  ctx.globalAlpha = Math.min(1, left * 2) * (0.55 + 0.25 * Math.sin(time * 18));
  ctx.strokeStyle = "#fff6c8";
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 7]);
  ctx.lineDashOffset = -time * 40;
  ctx.beginPath();
  ctx.arc(x, y, 38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

/** A tank after the hit: blackened, its tracks thrown, its turret turned and its gun drooping. */
export function drawWreck(ctx: Ctx, x: number, y: number, heading: number, seedAngle: number, fresh: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.scale(TANK_DRAW_SCALE, TANK_DRAW_SCALE);
  ctx.fillStyle = WRECK.dark;
  roundRect(ctx, -TRACK_LENGTH / 2, -HALF_WIDTH, TRACK_LENGTH - 6, TRACK_WIDTH, 3);
  ctx.fill();
  roundRect(ctx, -TRACK_LENGTH / 2 + 5, HALF_WIDTH - TRACK_WIDTH, TRACK_LENGTH - 4, TRACK_WIDTH, 3);
  ctx.fill();
  const w = HALF_WIDTH * 2 - 8;
  roundRect(ctx, -HULL_LENGTH / 2, -w / 2, HULL_LENGTH, w, 5);
  ctx.fillStyle = litGradient(ctx, heading, 26, WRECK.light, WRECK.dark);
  ctx.fill();
  ctx.fillStyle = WRECK.hull;
  roundRect(ctx, -HULL_LENGTH / 2 + 4, -w / 2 + 4, HULL_LENGTH - 8, w - 8, 3);
  ctx.fill();
  // Scorch streaks and the glow of embers while it still burns.
  ctx.strokeStyle = "rgba(0,0,0,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-18, -9);
  ctx.lineTo(10, 6);
  ctx.moveTo(-6, 10);
  ctx.lineTo(16, -4);
  ctx.stroke();
  if (fresh > 0) {
    ctx.fillStyle = WRECK.ember;
    ctx.globalAlpha = Math.min(1, fresh / 3) * 0.85;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-18 + ((i * 13) % 36), -8 + ((i * 7) % 16), 1.6 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.rotate(seedAngle);
  ctx.fillStyle = WRECK.dark;
  ctx.save();
  ctx.rotate(0.35);
  ctx.fillRect(4, -2.5, 24, 5);
  ctx.restore();
  ctx.beginPath();
  ctx.ellipse(-2, 0, 12, 10.5, 0, 0, Math.PI * 2);
  ctx.fillStyle = WRECK.light;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-5, 3, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = "#0d0b09";
  ctx.fill();
  ctx.restore();
}
