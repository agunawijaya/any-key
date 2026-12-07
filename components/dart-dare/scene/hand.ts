/*
 * The thrower's own arm, seen from just behind the shoulder: a rolled sleeve
 * in the player's colour, the forearm, the back of the hand and a dart
 * pinched between thumb and forefinger. Drawn in screen space in hand units
 * (one unit from wrist to knuckles and a bit), with the forearm always
 * pointing back at the shoulder, so the arm swings like an arm.
 */

export type HandPose = {
  /** The wrist, in CSS pixels. */
  x: number;
  y: number;
  /** Where the shoulder is, for the arm to come from. */
  shoulderX: number;
  shoulderY: number;
  /** Pixels per hand unit. */
  size: number;
  /** Whether a dart is held. */
  holding: boolean;
};

export type HandLook = { sleeve: string; cuff: string; skin: string; skinShadow: string; skinLight: string; rim: string | null };
export type HeldDart = { barrel: string; flight: string; flightEdge: string };

type Ctx = CanvasRenderingContext2D;

export function paintArm(ctx: Ctx, pose: HandPose, look: HandLook, dart: HeldDart) {
  const dx = pose.shoulderX - pose.x;
  const dy = pose.shoulderY - pose.y;
  const reach = Math.hypot(dx, dy) / pose.size;
  ctx.save();
  ctx.translate(pose.x, pose.y);
  // Local +y points at the shoulder; the hand reaches the other way.
  ctx.rotate(Math.atan2(-dx, dy));
  ctx.scale(pose.size, pose.size);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  paintSleeve(ctx, look, reach);
  paintForearm(ctx, look);
  paintCurledFingers(ctx, look);
  paintBackOfHand(ctx, look);
  paintIndex(ctx, look);
  if (pose.holding) paintDartInHand(ctx, dart);
  paintThumb(ctx, look);
  ctx.restore();
}

const skinAcross = (ctx: Ctx, look: HandLook, x0: number, x1: number) => {
  const g = ctx.createLinearGradient(x0, 0, x1, 0);
  g.addColorStop(0, look.skinLight);
  g.addColorStop(0.45, look.skin);
  g.addColorStop(1, look.skinShadow);
  return g;
};

function paintSleeve(ctx: Ctx, look: HandLook, reach: number) {
  const end = Math.max(reach + 1, 3);
  ctx.beginPath();
  ctx.moveTo(-0.27, 0.82);
  ctx.quadraticCurveTo(-0.38, end * 0.5, -0.5, end);
  ctx.lineTo(0.56, end);
  ctx.quadraticCurveTo(0.42, end * 0.5, 0.3, 0.82);
  ctx.closePath();
  const g = ctx.createLinearGradient(-0.5, 0, 0.56, 0);
  g.addColorStop(0, look.cuff);
  g.addColorStop(0.35, look.sleeve);
  g.addColorStop(1, look.cuff);
  ctx.fillStyle = g;
  ctx.fill();
  // Creases where the sleeve is pushed up.
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = 0.03;
  for (const y of [1.15, 1.4]) {
    ctx.beginPath();
    ctx.moveTo(-0.24, y);
    ctx.quadraticCurveTo(0.02, y + 0.08, 0.2, y - 0.03);
    ctx.stroke();
  }
  // The rolled cuff.
  ctx.fillStyle = look.cuff;
  ctx.beginPath();
  ctx.roundRect(-0.3, 0.72, 0.62, 0.17, 0.08);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.fillRect(-0.28, 0.74, 0.58, 0.04);
  if (look.rim) {
    ctx.strokeStyle = look.rim;
    ctx.lineWidth = 0.025;
    ctx.beginPath();
    ctx.moveTo(0.33, 0.85);
    ctx.quadraticCurveTo(0.43, end * 0.5, 0.55, end);
    ctx.stroke();
  }
}

function paintForearm(ctx: Ctx, look: HandLook) {
  ctx.beginPath();
  ctx.moveTo(-0.16, 0);
  ctx.quadraticCurveTo(-0.24, 0.4, -0.25, 0.76);
  ctx.lineTo(0.27, 0.76);
  ctx.quadraticCurveTo(0.24, 0.35, 0.16, 0);
  ctx.closePath();
  ctx.fillStyle = skinAcross(ctx, look, -0.25, 0.27);
  ctx.fill();
}

function paintCurledFingers(ctx: Ctx, look: HandLook) {
  // Middle, ring and little finger fold under: only their first joints show past the knuckles.
  const fingers = [
    { x: -0.04, len: 0.17, w: 0.115 },
    { x: 0.08, len: 0.15, w: 0.105 },
    { x: 0.18, len: 0.11, w: 0.09 },
  ];
  for (const f of fingers) {
    const g = ctx.createLinearGradient(0, -0.4, 0, -0.42 - f.len);
    g.addColorStop(0, look.skin);
    g.addColorStop(1, look.skinShadow);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.roundRect(f.x - f.w / 2, -0.44 - f.len, f.w, f.len + 0.08, f.w / 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(70,35,20,0.28)";
    ctx.lineWidth = 0.012;
    ctx.stroke();
  }
}

function paintBackOfHand(ctx: Ctx, look: HandLook) {
  ctx.beginPath();
  ctx.moveTo(-0.16, 0.02);
  ctx.bezierCurveTo(-0.22, -0.12, -0.25, -0.3, -0.21, -0.43);
  ctx.quadraticCurveTo(0.0, -0.5, 0.24, -0.4);
  ctx.bezierCurveTo(0.26, -0.26, 0.23, -0.1, 0.16, 0.02);
  ctx.closePath();
  const g = ctx.createRadialGradient(-0.08, -0.28, 0.02, 0, -0.2, 0.36);
  g.addColorStop(0, look.skinLight);
  g.addColorStop(0.55, look.skin);
  g.addColorStop(1, look.skinShadow);
  ctx.fillStyle = g;
  ctx.fill();
  // Knuckles catch the light; tendons fan back to the wrist.
  ctx.fillStyle = "rgba(255,240,225,0.22)";
  for (const [x, y] of [
    [-0.13, -0.42],
    [-0.02, -0.45],
    [0.09, -0.44],
    [0.19, -0.4],
  ]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 0.045, 0.025, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,240,225,0.12)";
  ctx.lineWidth = 0.022;
  for (const x of [-0.11, 0.0, 0.1]) {
    ctx.beginPath();
    ctx.moveTo(x * 0.5, -0.04);
    ctx.lineTo(x, -0.38);
    ctx.stroke();
  }
}

function paintIndex(ctx: Ctx, look: HandLook) {
  // The forefinger reaches forward and hooks over the barrel.
  ctx.strokeStyle = look.skinShadow;
  ctx.lineWidth = 0.135;
  ctx.beginPath();
  ctx.moveTo(-0.15, -0.42);
  ctx.quadraticCurveTo(-0.19, -0.68, -0.09, -0.8);
  ctx.stroke();
  ctx.strokeStyle = look.skin;
  ctx.lineWidth = 0.105;
  ctx.stroke();
  ctx.strokeStyle = look.skinLight;
  ctx.lineWidth = 0.03;
  ctx.beginPath();
  ctx.moveTo(-0.18, -0.46);
  ctx.quadraticCurveTo(-0.21, -0.66, -0.13, -0.77);
  ctx.stroke();
}

function paintThumb(ctx: Ctx, look: HandLook) {
  // The thumb comes up the near side and presses the barrel against the finger.
  ctx.strokeStyle = look.skinShadow;
  ctx.lineWidth = 0.15;
  ctx.beginPath();
  ctx.moveTo(-0.2, -0.12);
  ctx.quadraticCurveTo(-0.27, -0.5, -0.11, -0.7);
  ctx.stroke();
  ctx.strokeStyle = look.skin;
  ctx.lineWidth = 0.12;
  ctx.stroke();
  ctx.strokeStyle = look.skinLight;
  ctx.lineWidth = 0.035;
  ctx.beginPath();
  ctx.moveTo(-0.25, -0.2);
  ctx.quadraticCurveTo(-0.3, -0.48, -0.17, -0.66);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,228,215,0.6)";
  ctx.beginPath();
  ctx.ellipse(-0.115, -0.705, 0.035, 0.025, -0.7, 0, Math.PI * 2);
  ctx.fill();
  if (look.rim) {
    ctx.strokeStyle = look.rim;
    ctx.lineWidth = 0.02;
    ctx.beginPath();
    ctx.moveTo(-0.3, -0.3);
    ctx.quadraticCurveTo(-0.31, -0.5, -0.19, -0.66);
    ctx.stroke();
  }
}

/** The dart in the hand: the point reaching out past the fingertips, the flights back over the knuckles. */
function paintDartInHand(ctx: Ctx, dart: HeldDart) {
  ctx.save();
  ctx.translate(-0.08, -0.76);
  ctx.rotate(0.06);
  ctx.scale(1.45, 1.45);
  // Flights, seen from behind and above: a narrow cross.
  for (const tilt of [-0.55, 0.55]) {
    ctx.save();
    ctx.translate(0, 0.5);
    ctx.rotate(tilt);
    ctx.fillStyle = dart.flight;
    ctx.strokeStyle = dart.flightEdge;
    ctx.lineWidth = 0.012;
    ctx.beginPath();
    ctx.moveTo(0, -0.18);
    ctx.lineTo(0.05, 0.06);
    ctx.lineTo(0, 0.1);
    ctx.lineTo(-0.05, 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  // Shaft.
  ctx.fillStyle = "#2f2d36";
  ctx.fillRect(-0.016, 0.06, 0.032, 0.3);
  // Barrel with its grip rings, lit from the upper left.
  const g = ctx.createLinearGradient(-0.04, 0, 0.04, 0);
  g.addColorStop(0, "rgba(255,255,255,0.55)");
  g.addColorStop(0.35, dart.barrel);
  g.addColorStop(1, "rgba(0,0,0,0.55)");
  ctx.fillStyle = dart.barrel;
  ctx.beginPath();
  ctx.roundRect(-0.038, -0.2, 0.076, 0.28, 0.02);
  ctx.fill();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = 0.008;
  for (let y = -0.17; y < 0.06; y += 0.032) {
    ctx.beginPath();
    ctx.moveTo(-0.038, y);
    ctx.lineTo(0.038, y);
    ctx.stroke();
  }
  // The steel point, tapering away towards the board.
  const steel = ctx.createLinearGradient(-0.014, 0, 0.014, 0);
  steel.addColorStop(0, "#eef1f5");
  steel.addColorStop(1, "#8c929c");
  ctx.fillStyle = steel;
  ctx.beginPath();
  ctx.moveTo(-0.016, -0.2);
  ctx.lineTo(0, -0.5);
  ctx.lineTo(0.016, -0.2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
