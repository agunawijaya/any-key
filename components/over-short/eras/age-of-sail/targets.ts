import { createRng } from "@/lib/kit/rng";
import type { TargetKind } from "@/lib/over-short/engagement";
import { css, mix, shade, type Rgb } from "../../scene/color";
import type { FrontProp } from "../../scene/front";
import { clamp, smoothstep } from "../../scene/noise";
import { dab, type Ctx } from "../../scene/paint";
import type { Appearance, Lighting } from "../../scene/side";
import type { TargetLook } from "../types";
import { barrel, building, DEPTH_X, DEPTH_Y, groundShadow, quad, rounded, STONE, surface, weather, type Light } from "./build";
import { torchGlow, windmillSails } from "./features";
import { ERA_ID, paletteFor, type Palette } from "./palette";
import { drawShip, type ShipPaint } from "./ship";

/*
 * The Age of Sail's targets, equipment and places only: a shore battery, a
 * powder magazine, a stone bridge, a harbour quay, a brig at anchor, a
 * train of supply wagons. Each is drawn as a prop in the observer's
 * telescope, in metres, and as a small silhouette in the side view, in
 * three states. The brig's mainmast comes down when it is hit.
 */

export const NAMES: Record<TargetKind, string> = {
  battery: "shore battery",
  dump: "powder magazine",
  bridge: "stone bridge",
  railyard: "harbour quay",
  mast: "brig at anchor",
  convoy: "wagon train",
};

type Tone = { pal: Palette; tone: number; lit: number; night: boolean };

function toneOf(appearance: Appearance, lighting: Lighting): Tone {
  return { pal: paletteFor(appearance, lighting), tone: appearance === "night" && lighting === "ambient" ? 0.34 : 1, lit: lighting === "flare" ? 1.2 : 1, night: appearance === "night" };
}

const lightOf = (t: Tone): Light => ({ k: t.tone * t.lit, night: t.night, sky: t.pal.skyLow, glow: t.pal.torch });

const shipPaint = (t: Tone): ShipPaint => ({ ...lightOf(t), canvas: shade(mix([238, 228, 204], t.pal.haze, 0.15), t.tone * t.lit), sea: shade(t.pal.sea, t.tone * t.lit) });

const scorched = (c: Rgb, look: TargetLook) => (look.state === "destroyed" ? mix(c, [30, 26, 24], 0.7) : c);

/**
 * How far the brig's mainmast has fallen, 0 standing to 1 down: it holds
 * for a moment after the hit, then goes slowly at first and then all at
 * once. In the telescope it holds while the smoke clears, long enough for
 * the glass to come up on it; from the gun line it goes almost at once,
 * while the main screen is still on the ship.
 */
const MAST_FALL_SECONDS = 2.6;
const HOLDS_IN_TELESCOPE = 2.3;
const HOLDS_FROM_AFAR = 0.35;
const mastFall = (look: TargetLook, holds = HOLDS_IN_TELESCOPE) => (look.state === "destroyed" ? smoothstep(0, 1, clamp((look.since - holds) / MAST_FALL_SECONDS)) ** 2 : 0);

/* ---------- In the observer's telescope ---------- */

export function targetProp(look: () => TargetLook, across: number, away: number): FrontProp {
  return {
    across,
    away,
    draw: (ctx, x, y, scale, appearance, lighting) => {
      const l = look();
      const t = toneOf(appearance, lighting);
      if (l.kind === "battery") shoreBattery(ctx, x, y, scale * 1.4, t, l);
      else if (l.kind === "dump") magazine(ctx, x, y, scale * 1.5, t, l);
      else if (l.kind === "bridge") stoneBridge(ctx, x, y, scale * 1.3, t, l);
      else if (l.kind === "railyard") quay(ctx, x, y, scale * 1.2, t, l);
      else if (l.kind === "mast") brig(ctx, x, y, scale * 1.3, t, l);
    },
  };
}

/** Dressed stones knocked down into a heap `width` across at the foot of a wall, each block its own tone, lit on top. */
function rubble(ctx: Ctx, x: number, y: number, width: number, s: number, stone: Rgb, seed: string) {
  const r = createRng(`${ERA_ID}/rubble/${seed}`).float;
  for (let k = 0; k < 34; k++) {
    // Piled highest in the middle.
    const u = (r() + r() - 1) * 0.5;
    const bx = x + u * width;
    const by = y - (1 - Math.abs(u) * 2) * s * 1.6 * r();
    const bw = s * (0.6 + r() * 0.9);
    const bh = s * (0.35 + r() * 0.4);
    const tone = 0.7 + r() * 0.45;
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate((r() - 0.5) * 0.9);
    ctx.fillStyle = css(shade(stone, tone));
    ctx.fillRect(-bw / 2, -bh, bw, bh);
    ctx.fillStyle = css(shade(stone, tone * 1.18));
    ctx.fillRect(-bw / 2, -bh, bw, Math.max(0.5, bh * 0.25));
    ctx.fillStyle = "rgb(0 0 0 / 0.3)";
    ctx.fillRect(bw * 0.25, -bh, bw * 0.25, bh);
    ctx.restore();
  }
}

/** A flag on its staff, hanging in soft folds, red with a darker edge where it turns away. */
function flag(ctx: Ctx, x: number, top: number, s: number, staff: number, light: Light, wood: Rgb) {
  rounded(ctx, x, top + staff * s, x, top, s * 0.16, s * 0.1, wood);
  const red = shade([182, 50, 42], light.k);
  const w = s * 5;
  const h = s * 2.6;
  const path = new Path2D();
  path.moveTo(x, top + s * 0.2);
  path.bezierCurveTo(x + w * 0.35, top - s * 0.4, x + w * 0.65, top + s * 0.7, x + w, top + s * 0.4);
  path.lineTo(x + w * 0.96, top + h + s * 0.5);
  path.bezierCurveTo(x + w * 0.65, top + h + s * 0.8, x + w * 0.35, top + h - s * 0.2, x, top + h);
  path.closePath();
  const folds = ctx.createLinearGradient(x, 0, x + w, 0);
  for (let k = 0; k <= 4; k++) folds.addColorStop(k / 4, css(shade(red, k % 2 ? 0.72 : 1.08)));
  ctx.fillStyle = folds;
  ctx.fill(path);
}

/**
 * The shore battery: a turfed rampart, and in front of it a battered stone
 * parapet with three splayed embrasures, a gun's muzzle in each; behind, the
 * guardhouse and the flagstaff. Breached once it falls.
 */
function shoreBattery(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  const { pal } = t;
  const light = lightOf(t);
  const down = look.state === "destroyed";
  const stone = scorched(shade(pal.stone, light.k), look);
  const turf = shade(mix(pal.grass, pal.earth, 0.25), light.k);
  groundShadow(ctx, x - s * 16, y, s * 32, s, 1.2);
  if (down) dab(ctx, x, y - s * 2, s * 14, [24, 22, 20], 0.55, 0.3);

  building(ctx, s, { x: x + s * 3, y: y - s * 5.6, width: 7, height: 3, depth: 4, ridge: 2, wall: scorched(pal.stone, look), roof: pal.roof, rows: 1, columns: 2, chimney: !down, gutted: down, seed: "guardhouse" }, light);
  if (!down) flag(ctx, x - s * 4, y - s * 17, s, 11, light, shade([110, 86, 56], light.k));

  // The rampart: turf banked up behind the wall, lit along its crest.
  const bank = new Path2D();
  bank.moveTo(x - s * 19, y);
  bank.bezierCurveTo(x - s * 15, y - s * 6.5, x + s * 15, y - s * 6.5, x + s * 19, y);
  bank.closePath();
  const g = ctx.createLinearGradient(0, y - s * 6, 0, y);
  g.addColorStop(0, css(shade(turf, 1.18)));
  g.addColorStop(1, css(shade(turf, 0.7)));
  ctx.fillStyle = g;
  ctx.fill(bank);

  // The parapet: battered (wider at its foot), embrasures cut through it, splayed outwards.
  const height = 4.4;
  const embrasures = [-8, 0, 8];
  const face = new Path2D();
  face.moveTo(x - s * 15.4, y);
  face.lineTo(x - s * 14.6, y - s * height);
  for (const e of embrasures) {
    if (down && e === 0) {
      // The breach: a ragged V down nearly to the ground.
      face.lineTo(x - s * 4.5, y - s * height);
      face.lineTo(x - s * 3, y - s * 2.4);
      face.lineTo(x - s * 1.6, y - s * 1.1);
      face.lineTo(x + s * 0.6, y - s * 0.7);
      face.lineTo(x + s * 2.4, y - s * 1.8);
      face.lineTo(x + s * 4.2, y - s * 3.3);
      face.lineTo(x + s * 4.8, y - s * height);
      continue;
    }
    face.lineTo(x + (e - 1.5) * s, y - s * height);
    face.lineTo(x + (e - 0.8) * s, y - s * 1.7);
    face.lineTo(x + (e + 0.8) * s, y - s * 1.7);
    face.lineTo(x + (e + 1.5) * s, y - s * height);
  }
  face.lineTo(x + s * 14.6, y - s * height);
  face.lineTo(x + s * 15.4, y);
  face.closePath();
  // Through the embrasures: the dark of the gun platform and each gun's muzzle.
  for (const e of embrasures) {
    if (down && e === 0) continue;
    ctx.fillStyle = css(shade(stone, 0.25));
    ctx.fillRect(x + (e - 1.5) * s, y - s * height, s * 3, s * (height - 1.6));
    const muzzle = shade([46, 46, 48], light.k);
    const g2 = ctx.createRadialGradient(x + (e - 0.2) * s, y - s * 2.6, 0, x + e * s, y - s * 2.4, s * 0.8);
    g2.addColorStop(0, css(shade(muzzle, 1.8)));
    g2.addColorStop(1, css(muzzle));
    ctx.fillStyle = g2;
    ctx.beginPath();
    ctx.arc(x + e * s, y - s * 2.4, s * 0.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgb(6 6 6)";
    ctx.beginPath();
    ctx.arc(x + e * s, y - s * 2.4, s * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
  surface(ctx, face, "ashlar", stone, s * STONE, x, y);
  weather(ctx, face, y - s * height, y);
  // The embrasures' cheeks: the left one turned to the light, the right in shade.
  for (const e of embrasures) {
    if (down && e === 0) continue;
    ctx.fillStyle = css(shade(stone, 1.05));
    ctx.fill(quad([[x + (e - 1.5) * s, y - s * height], [x + (e - 0.8) * s, y - s * 1.7], [x + (e - 0.45) * s, y - s * 1.7], [x + (e - 0.9) * s, y - s * height]]));
    ctx.fillStyle = css(shade(stone, 0.5));
    ctx.fill(quad([[x + (e + 1.5) * s, y - s * height], [x + (e + 0.8) * s, y - s * 1.7], [x + (e + 0.45) * s, y - s * 1.7], [x + (e + 0.9) * s, y - s * height]]));
  }
  // The coping along the top, catching the sun, chipped where a ball struck.
  ctx.fillStyle = css(mix(stone, [255, 250, 236], t.night ? 0.05 : 0.3));
  for (const [a, b] of [
    [-14.6, -9.5],
    [-6.5, -1.5],
    [1.5, 6.5],
    [9.5, 14.6],
  ] as const) {
    if (down && a > -7 && a < 2) continue;
    ctx.fillRect(x + a * s, y - s * height, (b - a) * s, s * 0.45);
  }
  if (look.state === "damaged") {
    ctx.fillStyle = css(shade(stone, 0.45));
    ctx.beginPath();
    ctx.moveTo(x + s * 10, y - s * height);
    ctx.lineTo(x + s * 11, y - s * 3.2);
    ctx.lineTo(x + s * 12.6, y - s * 3.6);
    ctx.lineTo(x + s * 13.2, y - s * height);
    ctx.fill();
    rubble(ctx, x + s * 11.5, y + s * 0.2, s * 4, s * 0.7, stone, "battery-chip");
  }
  if (down) {
    rubble(ctx, x, y + s * 0.4, s * 12, s, stone, "battery-breach");
    // A gun thrown off its carriage, lying askew in the breach.
    rounded(ctx, x - s * 2.6, y - s * 1.1, x + s * 2.4, y - s * 2.2, s * 0.62, s * 0.45, shade([40, 40, 42], light.k));
    rounded(ctx, x - s * 4, y - s * 4.2, x + s * 9, y - s * 1, s * 0.16, s * 0.1, shade([60, 46, 32], light.k));
  }
}

/**
 * The powder magazine: a squat stone house with buttresses against a
 * blast, a heavy slate roof and a studded door, barrels at the gate and the
 * red powder flag. Once it goes up, only blackened walls are left.
 */
function magazine(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  const r = createRng(`${ERA_ID}/magazine`).float;
  const { pal } = t;
  const light = lightOf(t);
  const down = look.state === "destroyed";
  const stone = scorched(pal.stone, look);
  if (down) dab(ctx, x, y, s * 16, [18, 16, 14], 0.7, 0.2);
  const slate = mix(pal.roof, [90, 96, 104], 0.65);
  building(ctx, s, { x: x - s * 6, y, width: 12, height: 4.6, depth: 7, ridge: 3.4, wall: stone, roof: slate, gutted: down, seed: "magazine" }, light);
  if (!down) {
    // The door: heavy boards strapped with iron under a round stone arch, and a vent high up either side.
    const door = new Path2D();
    door.moveTo(x - s * 1.3, y);
    door.lineTo(x - s * 1.3, y - s * 2.2);
    door.arc(x - s * 0.4, y - s * 2.2, s * 0.9, Math.PI, 0);
    door.lineTo(x + s * 0.5, y);
    door.closePath();
    ctx.strokeStyle = css(mix(shade(stone, light.k), [255, 250, 236], t.night ? 0.05 : 0.3));
    ctx.lineWidth = s * 0.5;
    ctx.stroke(door);
    surface(ctx, door, "boards", shade([78, 56, 38], light.k), s * 0.7, x, y);
    ctx.fillStyle = css(shade([30, 30, 32], light.k));
    for (const v of [0.7, 1.9]) ctx.fillRect(x - s * 1.3, y - s * v, s * 1.8, s * 0.16);
    for (const vx of [-4.4, 3.4]) {
      ctx.fillStyle = "rgb(10 8 8)";
      ctx.fillRect(x + vx * s, y - s * 3.6, s * 0.3, s * 1.1);
    }
  }
  // The buttresses, against a blast: lit on the left, shaded on the right, each capped with a sloping weathering.
  for (const bx of [-6.2, -3, 1.8, 5.2]) {
    const top = y - s * (down ? 2 + r() * 1.5 : 3.9);
    const front = quad([[x + bx * s, y], [x + bx * s, top], [x + (bx + 0.9) * s, top], [x + (bx + 0.9) * s, y]]);
    surface(ctx, front, "ashlar", shade(stone, light.k * 1.02), s * STONE, x, y);
    weather(ctx, front, top, y);
    ctx.fillStyle = css(shade(stone, light.k * 0.55));
    ctx.fill(quad([[x + (bx + 0.9) * s, y], [x + (bx + 0.9) * s, top], [x + (bx + 1.3) * s, top - s * 0.25], [x + (bx + 1.3) * s, y - s * 0.25]]));
    if (down) continue;
    ctx.fillStyle = css(mix(shade(stone, light.k), [255, 250, 236], t.night ? 0.05 : 0.32));
    ctx.fill(quad([[x + (bx - 0.1) * s, top], [x + (bx + 0.5) * s, top - s * 0.7], [x + (bx + 1.3) * s, top - s * 0.95], [x + (bx + 1) * s, top]]));
  }
  if (look.state === "damaged") {
    // A hole stove in the roof, its battens showing.
    ctx.fillStyle = "rgb(14 12 10)";
    ctx.beginPath();
    ctx.ellipse(x + s * 1.5, y - s * 6, s * 1.6, s * 0.7, -0.1, 0, Math.PI * 2);
    ctx.fill();
    rubble(ctx, x - s * 9, y + s * 0.3, s * 3, s * 0.6, shade(slate, light.k), "magazine-slates");
  }
  if (down) {
    rubble(ctx, x + s * 2, y + s * 0.5, s * 14, s * 0.9, shade(stone, light.k * 0.5), "magazine");
    for (let k = 0; k < 14; k++) {
      ctx.save();
      ctx.translate(x + (r() - 0.5) * s * 24, y + s * 0.4 - r() * s * 0.6);
      ctx.rotate(r() * Math.PI);
      ctx.fillStyle = css(shade([70, 50, 32], light.k * 0.6));
      ctx.fillRect(-s * 0.8, -s * 0.15, s * 1.6, s * 0.3);
      ctx.restore();
    }
    return;
  }
  // Barrels by the gate, two rows, the back row standing on the front.
  for (let k = 0; k < 5; k++) barrel(ctx, x - s * (10.2 - (k % 3) * 0.9 - (k >= 3 ? 0.45 : 0)), y + s * 0.4 - (k >= 3 ? s * 1.15 : 0), s * 1.2, light);
  flag(ctx, x + s * 8, y - s * 10, s * 0.75, 13, light, shade([110, 86, 56], light.k));
}

/**
 * The stone bridge: three arches over a stream, each ringed with its
 * wedge-shaped voussoirs, cutwaters at the piers, a parapet with its coping,
 * the road between the parapets. Its middle arch falls when it goes.
 */
function stoneBridge(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  const { pal } = t;
  const light = lightOf(t);
  const stone = scorched(shade(pal.stone, light.k * 0.94), look);
  const span = s * 9;
  const deck = y - s * 6;
  const rise = s * 4.2;
  const down = look.state === "destroyed";
  const water = estuary(ctx, x, y - s * 1.6, y + s * 1.6, s, t);
  // How far back the far parapet stands, on screen.
  const back = { x: s * 3 * DEPTH_X, y: s * 3 * DEPTH_Y };
  // The arches' reflection, dark in the stream.
  ctx.save();
  ctx.clip(water);
  const mirror = ctx.createLinearGradient(0, y, 0, y + s * 1.8);
  mirror.addColorStop(0, css(shade(stone, 0.5), 0.5));
  mirror.addColorStop(1, css(shade(stone, 0.5), 0));
  ctx.fillStyle = mirror;
  for (let k = -1; k <= 1; k++) {
    if (down && k === 0) continue;
    ctx.fillRect(x + k * span - span / 2, y, span, s * 1.8);
  }
  ctx.restore();
  // The road comes up to the bridge on an embankment at each end.
  for (const dir of [-1, 1]) {
    const end = x + dir * span * 1.5;
    const reach = s * 16;
    const ramp = new Path2D();
    ramp.moveTo(end, deck - s * 1.3);
    ramp.bezierCurveTo(end + dir * reach * 0.35, deck - s * 1.3, end + dir * reach * 0.55, y - s * 1.2, end + dir * reach, y - s * 1.4);
    ramp.lineTo(end + dir * reach, y + s * 0.6);
    ramp.lineTo(end, y + s * 0.6);
    ramp.closePath();
    const grass = shade(mix(pal.grass, pal.earth, 0.2), light.k);
    const fade = ctx.createLinearGradient(end, 0, end + dir * reach, 0);
    fade.addColorStop(0, css(shade(grass, dir < 0 ? 1.08 : 0.85)));
    fade.addColorStop(0.6, css(grass, 0.8));
    fade.addColorStop(1, css(grass, 0));
    ctx.fillStyle = fade;
    ctx.fill(ramp);
    const wing = quad([[end, deck - s * 1.3], [end + dir * s * 2.4, deck - s * 0.6], [end + dir * s * 3.4, y + s * 0.4], [end, y + s * 0.4]]);
    surface(ctx, wing, "ashlar", shade(stone, dir < 0 ? 1 : 0.8), s * STONE, x, y);
    weather(ctx, wing, deck, y);
  }

  // The road and the far parapet, seen over the near one from the tower.
  for (const k of [-1, 0, 1]) {
    if (down && k === 0) continue;
    const left = x + k * span - span / 2;
    ctx.fillStyle = css(shade(mix(pal.earth, pal.stone, 0.5), light.k));
    ctx.fill(quad([[left, deck], [left + span, deck], [left + span + back.x, deck + back.y], [left + back.x, deck + back.y]]));
    ctx.fillStyle = css(shade(stone, 0.8));
    ctx.fillRect(left + back.x, deck + back.y - s * 1.2, span, s * 1.2);
  }

  const openings = new Path2D();
  for (let k = -1; k <= 1; k++) {
    if (down && k === 0) continue;
    const left = x + k * span - span / 2;
    openings.moveTo(left + span * 0.12, y);
    openings.ellipse(left + span / 2, y, span * 0.38, rise, 0, Math.PI, 0);
    openings.closePath();
  }
  // Under each arch: the shadow of the vault, the water beyond.
  ctx.save();
  ctx.clip(openings);
  const dark = ctx.createLinearGradient(0, y - rise, 0, y);
  dark.addColorStop(0, "rgb(10 10 12)");
  dark.addColorStop(1, css(shade(pal.sea, light.k * 0.6)));
  ctx.fillStyle = dark;
  ctx.fillRect(x - span * 2, y - rise, span * 4, rise);
  ctx.restore();
  const spandrels = new Path2D();
  for (let k = -1; k <= 1; k++) {
    if (down && k === 0) continue;
    const left = x + k * span - span / 2;
    spandrels.moveTo(left, deck - s * 1.3);
    spandrels.lineTo(left + span, deck - s * 1.3);
    spandrels.lineTo(left + span, y);
    spandrels.lineTo(left + span * 0.88, y);
    spandrels.ellipse(left + span / 2, y, span * 0.38, rise, 0, 0, Math.PI, true);
    spandrels.lineTo(left, y);
    spandrels.closePath();
  }
  surface(ctx, spandrels, "ashlar", stone, s * STONE, x, y);
  weather(ctx, spandrels, deck, y);
  // The voussoirs: a ring of wedge-shaped stones round each arch, pale, with dark joints.
  for (let k = -1; k <= 1; k++) {
    if (down && k === 0) continue;
    const cx = x + k * span;
    ctx.strokeStyle = css(mix(stone, [255, 250, 236], t.night ? 0.04 : 0.2));
    ctx.lineWidth = s * 0.9;
    ctx.beginPath();
    ctx.ellipse(cx, y, span * 0.38 + s * 0.45, rise + s * 0.45, 0, Math.PI, 0);
    ctx.stroke();
    ctx.strokeStyle = "rgb(0 0 0 / 0.35)";
    ctx.lineWidth = Math.max(0.4, s * 0.07);
    ctx.beginPath();
    for (let v = 1; v < 13; v++) {
      const a = Math.PI + (v / 13) * Math.PI;
      ctx.moveTo(cx + Math.cos(a) * span * 0.38, y + Math.sin(a) * rise);
      ctx.lineTo(cx + Math.cos(a) * (span * 0.38 + s * 0.9), y + Math.sin(a) * (rise + s * 0.9));
    }
    ctx.stroke();
  }
  // Cutwaters at the piers: pointed upstream, a lit facet and a shaded one.
  for (const k of [-0.5, 0.5]) {
    const px = x + k * span;
    if (down) continue;
    ctx.fillStyle = css(shade(stone, 1.06));
    ctx.fill(quad([[px - s * 0.9, y + s * 0.4], [px - s * 0.9, y - s * 2.4], [px, y - s * 3.2], [px, y + s * 0.6]]));
    ctx.fillStyle = css(shade(stone, 0.55));
    ctx.fill(quad([[px, y + s * 0.6], [px, y - s * 3.2], [px + s * 0.9, y - s * 2.4], [px + s * 0.9, y + s * 0.4]]));
  }
  // The parapet's coping, broken where the first hit landed.
  const coping = mix(stone, [255, 250, 236], t.night ? 0.05 : 0.28);
  const gap = look.state === "damaged" ? [x - s * 2, x + s * 3] : null;
  ctx.fillStyle = css(coping);
  for (let k = -1; k <= 1; k++) {
    if (down && k === 0) continue;
    const left = x + k * span - span / 2;
    if (gap && k === 0) {
      ctx.fillRect(left, deck - s * 1.6, gap[0] - left, s * 0.4);
      ctx.fillRect(gap[1], deck - s * 1.6, left + span - gap[1], s * 0.4);
      ctx.fillStyle = css(shade(stone, 0.4));
      ctx.fillRect(gap[0], deck - s * 1.3, gap[1] - gap[0], s * 1.3);
      ctx.fillStyle = css(coping);
      continue;
    }
    ctx.fillRect(left, deck - s * 1.6, span, s * 0.4);
  }
  if (gap) rubble(ctx, x + s * 0.5, y + s * 0.8, s * 4, s * 0.6, stone, "bridge-parapet");
  if (down) {
    // The broken ends of the deck either side of the gap, and the fallen arch heaped in the stream.
    ctx.fillStyle = css(shade(stone, 0.5));
    for (const side of [-1, 1]) {
      const edge = x + side * span * 0.5;
      ctx.beginPath();
      ctx.moveTo(edge, deck - s * 1.3);
      ctx.lineTo(edge - side * s * 1.4, deck + s * 0.6);
      ctx.lineTo(edge - side * s * 0.6, deck + s * 2.2);
      ctx.lineTo(edge, y - s * 2.6);
      ctx.closePath();
      ctx.fill();
    }
    rubble(ctx, x, y + s * 0.9, span * 0.9, s, stone, "bridge-arch");
    dab(ctx, x, y + s * 0.6, span * 0.7, [235, 240, 240], 0.35, 0.12);
  }
}

/**
 * The harbour quay: a stone wharf with timber fenders and steps, two tall
 * warehouses with loft doors and hoists, a timber crane, barrels and
 * crates, and a sloop moored alongside. Burnt out once it falls.
 */
function quay(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  const { pal } = t;
  const light = lightOf(t);
  const down = look.state === "destroyed";
  const water = estuary(ctx, x, y + s * 0.4, y + s * 8, s * 1.4, t);
  const sloopAt = { x: x + s * 20, y: y + s * 3.2 };
  reflect(ctx, water, sloopAt.x, sloopAt.y, s, () => drawShip(ctx, sloopAt.x, sloopAt.y, s * 0.55, shipPaint(t), "sloop", 0, true), t);

  // The top of the wharf, running back, and its stone face down to the water.
  const wharf = scorched(shade(pal.stoneDark, light.k), look);
  const top = y - s * 1.6;
  ctx.fillStyle = css(shade(mix(pal.stone, pal.earth, 0.35), light.k));
  ctx.fill(quad([[x - s * 26, top], [x + s * 14, top], [x + s * 14 + s * 6 * DEPTH_X, top + s * 6 * DEPTH_Y], [x - s * 26 + s * 6 * DEPTH_X, top + s * 6 * DEPTH_Y]]));
  const brick = scorched(mix(pal.stone, [196, 140, 100], 0.45), look);
  const store = scorched(mix(pal.stone, [210, 196, 170], 0.3), look);
  building(ctx, s, { x: x - s * 22, y: top - s * 0.6, width: 8, height: 10, depth: 7, ridge: 3.4, wall: brick, roof: pal.roof, rows: 3, columns: 3, hoist: true, gutted: down, seed: "warehouse-1" }, light);
  building(ctx, s, { x: x - s * 11, y: top + s * 0.4, width: 9, height: 12, depth: 7, ridge: 3.8, wall: store, roof: pal.roof, rows: 4, columns: 3, hoist: true, chimney: true, gutted: down, seed: "warehouse-2" }, light);
  const face = new Path2D();
  face.rect(x - s * 26, top, s * 40, y - top + s * 0.6);
  surface(ctx, face, "ashlar", wharf, s * STONE, x, y);
  weather(ctx, face, top, y + s * 0.6);
  // Steps down to the water, and the fenders: tarred posts against the face.
  ctx.fillStyle = css(shade(wharf, 1.15));
  for (let k = 0; k < 4; k++) ctx.fillRect(x + s * (6 + k * 0.7), top + k * s * 0.5, s * (3 - k * 0.7), s * 0.5);
  for (let fx = -25; fx < 14; fx += 3.2) rounded(ctx, x + fx * s, y + s * 0.6, x + fx * s, top - s * 0.3, s * 0.28, s * 0.28, shade([50, 42, 34], light.k));
  ctx.fillStyle = css(mix(wharf, [255, 250, 236], t.night ? 0.04 : 0.25));
  ctx.fillRect(x - s * 26, top - s * 0.25, s * 40, s * 0.35);

  // The crane: post, braces and jib in timber, rope and a hanging bale; down, it lies across the quay.
  const timber = scorched(shade([104, 80, 52], light.k), look);
  if (down) {
    rounded(ctx, x + s * 2, top - s * 0.2, x + s * 15, top - s * 1.6, s * 0.38, s * 0.3, timber);
  } else {
    rounded(ctx, x + s * 4, top, x + s * 4, top - s * 12, s * 0.42, s * 0.36, timber);
    rounded(ctx, x + s * 4, top - s * 11.4, x + s * 11, top - s * 14, s * 0.3, s * 0.24, timber);
    rounded(ctx, x + s * 4, top - s * 6, x + s * 8.5, top - s * 12.6, s * 0.22, s * 0.2, timber);
    ctx.strokeStyle = css(shade([60, 52, 40], light.k));
    ctx.lineWidth = Math.max(0.4, s * 0.07);
    ctx.beginPath();
    ctx.moveTo(x + s * 10.8, top - s * 13.8);
    ctx.lineTo(x + s * 10.8, top - s * 6.2);
    ctx.stroke();
    ctx.fillStyle = css(shade([180, 160, 120], light.k));
    ctx.beginPath();
    ctx.roundRect(x + s * 10, top - s * 6.2, s * 1.6, s * 1.3, s * 0.3);
    ctx.fill();
  }
  // Barrels and crates along the quay.
  for (let k = 0; k < 5; k++) barrel(ctx, x + s * (-2 + k * 1.1), top + s * 0.1, s * 1.3, light, down);
  for (let k = 0; k < 2; k++) {
    const cx = x + s * (-6 + k * 1.9);
    const crate = new Path2D();
    crate.rect(cx, top - s * 1.6, s * 1.7, s * 1.6);
    surface(ctx, crate, "boards", scorched(shade([150, 118, 76], light.k), look), s * 0.6, cx, top);
    weather(ctx, crate, top - s * 1.6, top, 0.05);
  }
  drawShip(ctx, sloopAt.x, sloopAt.y, s * 0.55, shipPaint(t), "sloop", 0, false);
  if (down) dab(ctx, x - s * 8, top, s * 16, [20, 18, 16], 0.45, 0.25);
}

/**
 * The brig by night: lanterns hung along her rail as well as the riding
 * lights, each warming the canvas above it and lying in a long broken
 * streak down the water.
 */
function lanternLight(ctx: Ctx, x: number, y: number, s: number, t: Tone) {
  const lanterns = [
    { at: 18.5, deck: false },
    { at: 9, deck: true },
    { at: 0.5, deck: true },
    { at: -8, deck: true },
    { at: -15.4, deck: false },
  ];
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (const lantern of lanterns) {
    const lx = x + lantern.at * s;
    if (lantern.deck) {
      // The light climbing the sails from the deck.
      dab(ctx, lx, y - s * 7, s * 9, t.pal.torch, 0.16, 1.5);
      dab(ctx, lx, y - s * 5.6, s * 0.9, t.pal.torch, 0.9);
      dab(ctx, lx, y - s * 5.6, s * 0.35, [255, 246, 220], 1);
    }
    for (let k = 0; k < 7; k++) dab(ctx, lx + Math.sin(k * 2.3 + lantern.at) * s * 0.6, y + s * (0.8 + k * 0.45), s * (0.9 - k * 0.09), t.pal.torch, (lantern.deck ? 0.3 : 0.45) - k * 0.04, 0.3);
  }
  ctx.restore();
}

/**
 * The brig at anchor in the creek: two masts, sails loosed to dry, her
 * reflection broken in the ripples. Hit, the mainmast goes: it leans,
 * hangs a moment on its rigging, then comes crashing down over the stern,
 * and the hull takes a list.
 */
function brig(ctx: Ctx, x: number, y: number, s: number, t: Tone, look: TargetLook) {
  const fall = mastFall(look);
  const water = estuary(ctx, x, y - s * 4.5, y + s * 3.4, s, t);
  const paint = shipPaint(t);
  reflect(ctx, water, x, y, s, () => drawShip(ctx, x, y, s, paint, "brig", fall, true), t);
  drawShip(ctx, x, y, s, paint, "brig", fall);
  // A line of foam where she meets the water.
  ctx.strokeStyle = css(shade(t.pal.seaLight, paint.k * 1.1), 0.6);
  ctx.lineWidth = Math.max(0.5, s * 0.14);
  ctx.beginPath();
  for (let k = -12; k <= 14; k += 2) {
    ctx.moveTo(x + k * s, y + s * 0.15);
    ctx.lineTo(x + (k + 1.3) * s, y + s * 0.15);
  }
  ctx.stroke();
  if (fall > 0.92) {
    // Where the mast struck the water: a long welt of foam.
    dab(ctx, x - s * 26, y + s * 0.4, s * 8, [240, 244, 246], 0.6 * (1 - smoothstep(HOLDS_IN_TELESCOPE + MAST_FALL_SECONDS, HOLDS_IN_TELESCOPE + MAST_FALL_SECONDS + 3, look.since)), 0.25);
  }
  if (t.night) lanternLight(ctx, x, y, s, t);
}

/** A mirror image in still water: drawn upside down about `waterline`, kept to the water, softened and broken by ripples. */
function reflect(ctx: Ctx, water: Path2D, x: number, waterline: number, s: number, draw: () => void, t: Tone) {
  ctx.save();
  ctx.clip(water);
  ctx.save();
  ctx.globalAlpha = t.night ? 0.4 : 0.32;
  ctx.translate(0, waterline * 2);
  ctx.scale(1, -1);
  draw();
  ctx.restore();
  // Ripples: bands of plain water laid across the image, closer together further down.
  ctx.fillStyle = css(shade(t.pal.sea, t.tone * t.lit), 0.55);
  const step = Math.max(2, s * 0.4);
  for (let k = 0, ry = waterline + step; ry < waterline + s * 40; k++, ry += step * (1 + k * 0.04)) {
    ctx.fillRect(x - s * 40 + Math.sin(k * 1.9) * s, ry, s * 80, Math.max(1, step * 0.4));
  }
  ctx.restore();
}

/**
 * A band of water across the whole view, `far` to `near` on screen, a strip
 * of mud and sand along each bank, ripples and the sky in it. `s` is pixels
 * per metre there. Returns the water's outline, for reflections.
 */
function estuary(ctx: Ctx, x: number, far: number, near: number, s: number, t: Tone) {
  const { pal, tone, lit } = t;
  const reach = s * 900;
  const sand = shade(mix(pal.earth, [214, 196, 160], 0.45), tone * lit);
  const edge = (k: number, base: number, wobble: number) => base + Math.sin(k * 1.7) * s * wobble + Math.sin(k * 0.6) * s * wobble * 0.8;
  // Mud and sand along each bank, fading into the grass.
  for (const [line, dir] of [
    [far, -1],
    [near, 1],
  ] as const) {
    const g = ctx.createLinearGradient(0, line, 0, line + dir * s * 1.6);
    g.addColorStop(0, css(sand, 0.9));
    g.addColorStop(1, css(sand, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - reach, Math.min(line, line + dir * s * 1.6), reach * 2, s * 1.6);
  }
  const water = new Path2D();
  water.moveTo(x - reach, far);
  for (let k = -24; k <= 24; k++) water.lineTo(x + (k / 24) * reach, edge(k, far, 0.3));
  for (let k = 24; k >= -24; k--) water.lineTo(x + (k / 24) * reach, edge(k + 5, near, 0.4));
  water.closePath();
  const g = ctx.createLinearGradient(0, far, 0, near);
  g.addColorStop(0, css(shade(mix(pal.sea, pal.seaLight, 0.5), tone * lit)));
  g.addColorStop(1, css(shade(pal.sea, tone * lit)));
  ctx.fillStyle = g;
  ctx.fill(water);
  ctx.strokeStyle = css(shade(pal.seaLight, tone * lit), 0.45);
  ctx.lineWidth = Math.max(0.4, s * 0.08);
  for (let k = 0; k < 26; k++) {
    const rx = x + ((((k * 37) % 29) / 29) - 0.5) * s * 110;
    const ry = far + s * 0.6 + (((k * 13) % 11) / 11) * (near - far - s * 1.2);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + s * (2 + (k % 3) * 1.6), ry);
    ctx.stroke();
  }
  return water;
}

/* The wagon train: covered wagons on a road running away from the observer. */

/** Metres between the wagons of the train. */
export const WAGON_SPACING = 22;

/** One covered wagon seen from behind: big rear wheels, a hooped canvas tilt; wrecked, it lies tipped and torn. */
export function drawWagon(ctx: Ctx, x: number, y: number, s: number, appearance: Appearance, lighting: Lighting, wrecked: boolean) {
  const { pal, tone, lit } = toneOf(appearance, lighting);
  const wood: Rgb = wrecked ? [40, 34, 30] : shade([118, 86, 56], tone * lit);
  const tilt: Rgb = wrecked ? [70, 64, 58] : shade(mix([236, 226, 200], pal.haze, 0.1), tone * lit);
  ctx.save();
  ctx.translate(x, y);
  if (wrecked) ctx.rotate(0.35);
  ctx.strokeStyle = css(shade(wood, 0.7));
  ctx.lineWidth = Math.max(0.6, s * 0.12);
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * s * 1.05, -s * 0.7, s * 0.2, s * 0.7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = css(wood);
  ctx.fillRect(-s * 1.1, -s * 1.5, s * 2.2, s * 0.6);
  const g = ctx.createLinearGradient(0, -s * 3.4, 0, -s * 1.5);
  g.addColorStop(0, css(shade(tilt, 1.1)));
  g.addColorStop(1, css(shade(tilt, 0.75)));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-s * 1.15, -s * 1.5);
  ctx.lineTo(-s * 1.25, -s * 2.6);
  ctx.quadraticCurveTo(0, -s * 3.8, s * 1.25, -s * 2.6);
  ctx.lineTo(s * 1.15, -s * 1.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = css(shade(tilt, 0.35), 0.9);
  ctx.beginPath();
  ctx.ellipse(0, -s * 2.2, s * 0.7, s * 0.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ---------- In the side view ---------- */

/** A target side-on, standing on the ground at (x, y), `size` pixels tall, drawn larger than life like a symbol on a map. */
export function drawTargetSide(ctx: Ctx, look: TargetLook, x: number, y: number, size: number, appearance: Appearance, time = 0) {
  const pal = paletteFor(appearance);
  const night = appearance === "night";
  // By night the symbols are moonlit stone and timber, paler than the dark meadow behind them.
  const ink: Rgb = look.state === "destroyed" ? (night ? [10, 12, 14] : [40, 36, 32]) : night ? [50, 62, 76] : mix(pal.nearDark, [44, 46, 40], 0.5);
  const u = size / 10;
  const down = look.state === "destroyed";
  ctx.save();
  ctx.fillStyle = css(ink);
  ctx.strokeStyle = css(ink);
  ctx.lineCap = "round";
  switch (look.kind) {
    case "battery":
      ctx.beginPath();
      ctx.moveTo(x - u * 8, y);
      ctx.lineTo(x - u * 7, y - u * 3.6);
      ctx.lineTo(x + u * 7, y - u * 3.6);
      ctx.lineTo(x + u * 8, y);
      ctx.closePath();
      ctx.fill();
      for (const e of [-4, 0, 4]) {
        if (down && e === 0) continue;
        ctx.fillRect(x + e * u - u * 0.4, y - u * 4.4, u * 2.6, u * 0.8);
      }
      if (!down) {
        ctx.lineWidth = Math.max(1, u * 0.3);
        ctx.beginPath();
        ctx.moveTo(x - u * 5, y - u * 3.6);
        ctx.lineTo(x - u * 5, y - u * 10);
        ctx.stroke();
        ctx.fillStyle = night ? "rgb(90 40 36)" : "rgb(170 50 42)";
        ctx.fillRect(x - u * 5, y - u * 10, u * 3, u * 1.8);
      }
      break;
    case "dump":
      if (down) {
        ctx.fillRect(x - u * 6, y - u * 2.2, u * 2, u * 2.2);
        ctx.fillRect(x + u * 2, y - u * 3, u * 2, u * 3);
        ctx.fillRect(x - u * 6, y - u, u * 10, u);
      } else {
        ctx.fillRect(x - u * 6, y - u * 4, u * 12, u * 4);
        ctx.beginPath();
        ctx.ellipse(x, y - u * 4, u * 6.4, u * 2.6, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = night ? "rgb(90 34 30)" : "rgb(176 40 34)";
        ctx.fillRect(x + u * 5, y - u * 9, u * 2.4, u * 1.4);
        ctx.fillStyle = css(ink);
        ctx.fillRect(x + u * 4.8, y - u * 9, u * 0.3, u * 5);
      }
      break;
    case "bridge": {
      const deck = y - u * 4;
      for (const k of down ? [0, 2] : [0, 1, 2]) {
        const left = x - u * 9 + k * u * 6;
        ctx.beginPath();
        ctx.moveTo(left, deck);
        ctx.lineTo(left + u * 6, deck);
        ctx.lineTo(left + u * 6, y);
        ctx.ellipse(left + u * 3, y, u * 2.3, u * 2.9, 0, 0, Math.PI, true);
        ctx.lineTo(left, y);
        ctx.closePath();
        ctx.fill();
      }
      break;
    }
    case "railyard":
      ctx.fillRect(x - u * 9, y - u * 1.2, u * 18, u * 1.2);
      if (!down) {
        ctx.beginPath();
        ctx.moveTo(x - u * 8, y - u);
        ctx.lineTo(x - u * 8, y - u * 6);
        ctx.lineTo(x - u * 5, y - u * 8);
        ctx.lineTo(x - u * 2, y - u * 6);
        ctx.lineTo(x - u * 2, y - u);
        ctx.fill();
        ctx.lineWidth = Math.max(1, u * 0.4);
        ctx.beginPath();
        ctx.moveTo(x + u * 1, y - u);
        ctx.lineTo(x + u * 1, y - u * 8);
        ctx.lineTo(x + u * 5, y - u * 9);
        ctx.stroke();
      } else ctx.fillRect(x - u * 8, y - u * 3, u * 6, u * 2);
      drawShip(ctx, x + u * 7.5, y, u * 0.2, shipPaint({ ...toneOf(appearance, "ambient"), tone: night ? 0.55 : 1 }), "sloop");
      break;
    case "mast":
      sideBrig(ctx, look, x, y, u, appearance);
      break;
    case "convoy":
      for (let k = 0; k < 3; k++) {
        const lx = x + (k - 1) * u * 4.4;
        const bob = down ? 0 : Math.sin(time * 6 + k) * u * 0.08;
        ctx.beginPath();
        ctx.moveTo(lx - u * 1.6, y - u * 1.2 + bob);
        ctx.lineTo(lx - u * 1.6, y - u * 2.4 + bob);
        ctx.quadraticCurveTo(lx, y - u * 3.6 + bob, lx + u * 1.6, y - u * 2.4 + bob);
        ctx.lineTo(lx + u * 1.6, y - u * 1.2 + bob);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(lx - u * 1, y - u * 0.6, u * 0.6, 0, Math.PI * 2);
        ctx.arc(lx + u * 1, y - u * 0.6, u * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
  }
  if (night && !down && look.kind !== "mast" && look.kind !== "convoy") {
    // A watch lantern, so the place can be found in the dark.
    torchGlow(ctx, x - u * 3, y - u * 2.4, u * 0.5, pal.torch, 1);
    torchGlow(ctx, x + u * 4, y - u * 1.8, u * 0.4, pal.torch, 0.8);
  }
  ctx.restore();
}

/**
 * The brig lying in the creek, small but the same ship the telescope
 * shows: its mainmast comes down here too. By night its lanterns burn and
 * lie on the water.
 */
function sideBrig(ctx: Ctx, look: TargetLook, x: number, y: number, u: number, appearance: Appearance) {
  const night = appearance === "night";
  const t = toneOf(appearance, "ambient");
  const paint = shipPaint({ ...t, tone: night ? 0.55 : 1 });
  const s = u * 0.62;
  const water = ctx.createLinearGradient(0, y - u * 0.8, 0, y + u * 1.6);
  water.addColorStop(0, css(night ? [22, 38, 52] : mix(t.pal.sea, t.pal.seaLight, 0.45)));
  water.addColorStop(1, css(night ? [10, 20, 30] : t.pal.sea));
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.ellipse(x + u, y + u * 0.3, u * 17, u * 1.5, 0, 0, Math.PI * 2);
  ctx.fill();
  drawShip(ctx, x, y, s, paint, "brig", Math.max(mastFall(look, HOLDS_FROM_AFAR), mastFall(look)));
  if (!night) return;
  for (const [dx, reach] of [
    [18.5, 1],
    [-15.4, 0.8],
  ] as const) {
    ctx.fillStyle = css(t.pal.torch, 0.35 * reach);
    ctx.fillRect(x + dx * s - s * 0.5, y + u * 0.15, s, u * 1.1 * reach);
  }
}

/** A windmill prop for the telescope's skyline, its sails turning (used by `front.ts`). */
export function turningMill(ctx: Ctx, x: number, y: number, s: number, appearance: Appearance, lighting: Lighting, time: number) {
  const { pal, tone, lit } = toneOf(appearance, lighting);
  const wall = shade(pal.stone, tone * lit);
  ctx.fillStyle = css(wall);
  ctx.beginPath();
  ctx.moveTo(x - s * 3.2, y);
  ctx.lineTo(x - s * 2, y - s * 11);
  ctx.lineTo(x + s * 2, y - s * 11);
  ctx.lineTo(x + s * 3.2, y);
  ctx.fill();
  ctx.fillStyle = css(shade(wall, 0.75));
  ctx.beginPath();
  ctx.moveTo(x + s * 0.4, y);
  ctx.lineTo(x + s * 0.3, y - s * 11);
  ctx.lineTo(x + s * 2, y - s * 11);
  ctx.lineTo(x + s * 3.2, y);
  ctx.fill();
  ctx.fillStyle = css(shade(pal.roof, tone * lit));
  ctx.beginPath();
  ctx.ellipse(x, y - s * 11, s * 2.6, s * 1.8, 0, Math.PI, 0);
  ctx.fill();
  windmillSails(ctx, x + s * 0.2, y - s * 11.4, s * 9, time * 0.6, shade([90, 70, 46], tone * lit), shade([236, 228, 206], tone * lit));
}
