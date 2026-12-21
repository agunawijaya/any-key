import { css, mix, shade, type Rgb } from "../../scene/color";
import { dab, type Ctx } from "../../scene/paint";
import { rounded, type Light } from "./build";

/*
 * A ship side-on in the telescope, bows to the right: a brig of two masts,
 * or the sloop that lies at the quay. Drawn in units of `s` pixels from the
 * waterline amidships. The hull is built the way the yards built them: a
 * sheer that rises to bow and stern, black sides with a band of ochre where
 * the gunports are, wales and planking following the sheer, copper showing
 * at the waterline, hammocks stowed in the nettings along the rail. Each
 * mast is lower mast, topmast and topgallant, with its tops, yards and
 * shrouds, the ratlines across them; the sails are loosed to dry and hang
 * from their yards in soft bellies, lit from the left.
 */

export type Rig = "brig" | "sloop";

/** The ship's light, with the colours of its sails and the water it lies in. */
export type ShipPaint = Light & { canvas: Rgb; sea: Rgb };

type Mast = { at: number; height: number };

const BRIG_MASTS: readonly Mast[] = [
  { at: 6.5, height: 24 },
  { at: -4, height: 27 },
];
const SLOOP_MAST: Mast = { at: 1, height: 22 };

/** The height of the rail above the water at `u` units along the hull: low amidships, rising to bow and stern, the quarterdeck stepped up aft. */
const sheer = (u: number) => -4.2 - 1.1 * ((u - 1) / 16) ** 2 - (u < -8 ? Math.min(1, (-8 - u) / 3) * 0.6 : 0);

const wood = (light: Light): Rgb => shade([92, 70, 46], light.k);

function hullPath(s: number) {
  const p = new Path2D();
  p.moveTo(-15.5 * s, (sheer(-15) - 0.1) * s);
  for (let u = -15; u <= 17; u++) p.lineTo(u * s, sheer(u) * s);
  p.quadraticCurveTo(18.4 * s, -1.6 * s, 14 * s, 0.15 * s);
  p.quadraticCurveTo(0, 0.7 * s, -12.4 * s, 0.15 * s);
  p.quadraticCurveTo(-13.4 * s, -1 * s, -14.4 * s, -2.6 * s);
  p.closePath();
  return p;
}

/** A line following the sheer `v` units below the rail, from stern to bow. */
function alongSheer(ctx: Ctx, s: number, v: number, from = -16, to = 18) {
  ctx.beginPath();
  ctx.moveTo(from * s, (sheer(from) + v) * s);
  for (let u = from + 1; u <= to; u++) ctx.lineTo(u * s, (sheer(u) + v) * s);
}

function hull(ctx: Ctx, s: number, paint: ShipPaint, rig: Rig, reflection: boolean) {
  const path = hullPath(s);
  const black = shade([30, 28, 27], paint.k);
  const side = ctx.createLinearGradient(0, -6 * s, 0, 0.3 * s);
  side.addColorStop(0, css(shade(black, 2.3)));
  side.addColorStop(0.22, css(shade(black, 1.35)));
  side.addColorStop(0.6, css(black));
  side.addColorStop(0.9, css(shade(black, 0.7)));
  side.addColorStop(1, css(mix(black, paint.sea, 0.45)));
  ctx.fillStyle = side;
  ctx.fill(path);
  if (reflection) return;
  const ochre = shade([206, 166, 78], paint.k);
  const thin = Math.max(0.35, s * 0.05);

  ctx.save();
  ctx.clip(path);
  if (rig === "brig") {
    // The band along the gun deck, its ports shut, their black lids making the chequer.
    alongSheer(ctx, s, 1.0);
    for (let u = 18; u >= -16; u--) ctx.lineTo(u * s, (sheer(u) + 2.1) * s);
    ctx.closePath();
    const band = ctx.createLinearGradient(0, -5 * s, 0, -2 * s);
    band.addColorStop(0, css(shade(ochre, 1.12)));
    band.addColorStop(1, css(shade(ochre, 0.8)));
    ctx.fillStyle = band;
    ctx.fill();
    for (let k = 0; k < 9; k++) {
      const u = -10.5 + k * 2.9;
      if (u > 13.5) break;
      const top = sheer(u) + 1.13;
      ctx.fillStyle = css(shade(black, 0.8));
      ctx.fillRect((u - 0.45) * s, top * s, 0.9 * s, 0.86 * s);
      ctx.fillStyle = `rgb(255 240 210 / ${paint.night ? 0.06 : 0.22})`;
      ctx.fillRect((u - 0.45) * s, top * s, 0.9 * s, Math.max(0.5, 0.09 * s));
    }
  }
  // Planking: seams following the sheer, each with a faint lit edge.
  for (const v of [0.5, 2.6, 3.0, 3.4, 3.8]) {
    ctx.strokeStyle = "rgb(0 0 0 / 0.3)";
    ctx.lineWidth = thin;
    alongSheer(ctx, s, v);
    ctx.stroke();
    ctx.strokeStyle = `rgb(255 245 230 / ${paint.night ? 0.03 : 0.07})`;
    alongSheer(ctx, s, v + 0.07);
    ctx.stroke();
  }
  // The wales: thick strakes standing proud of the side.
  for (const v of rig === "brig" ? [2.3, 2.9] : [1.4]) {
    ctx.strokeStyle = css(shade(black, 0.6));
    ctx.lineWidth = Math.max(0.6, s * 0.24);
    alongSheer(ctx, s, v);
    ctx.stroke();
    ctx.strokeStyle = `rgb(255 245 230 / ${paint.night ? 0.05 : 0.16})`;
    ctx.lineWidth = thin;
    alongSheer(ctx, s, v - 0.1);
    ctx.stroke();
  }
  // Copper sheathing showing at the waterline, green where it has weathered.
  const copper = ctx.createLinearGradient(-15 * s, 0, 17 * s, 0);
  copper.addColorStop(0, css(shade([150, 120, 84], paint.k)));
  copper.addColorStop(0.4, css(shade([188, 118, 70], paint.k)));
  copper.addColorStop(1, css(shade([120, 140, 104], paint.k)));
  ctx.fillStyle = copper;
  ctx.fillRect(-16 * s, -0.45 * s, 34 * s, 0.8 * s);
  ctx.fillStyle = `rgb(255 230 190 / ${paint.night ? 0.05 : 0.2})`;
  ctx.fillRect(-16 * s, -0.45 * s, 34 * s, Math.max(0.5, 0.08 * s));
  ctx.restore();

  // The rail's capping.
  ctx.strokeStyle = css(shade(ochre, 0.85));
  ctx.lineWidth = Math.max(0.5, s * 0.16);
  alongSheer(ctx, s, 0, -15.4, 17);
  ctx.stroke();
  if (rig === "brig") {
    nettings(ctx, s, paint);
    quarterGallery(ctx, s, paint, ochre);
    channels(ctx, s, black);
  }
  head(ctx, s, paint, ochre, rig);
}

/** Hammocks stowed along the rail in their nettings: a pale, lumpy roll with the stanchions through it. */
function nettings(ctx: Ctx, s: number, paint: ShipPaint) {
  const cloth = mix(paint.canvas, [120, 118, 110], 0.35);
  ctx.beginPath();
  ctx.moveTo(-7 * s, sheer(-7) * s);
  for (let u = -7; u <= 12; u += 0.5) ctx.lineTo(u * s, (sheer(u) - 0.5 - Math.abs(Math.sin(u * 2.1)) * 0.08) * s);
  for (let u = 12; u >= -7; u--) ctx.lineTo(u * s, sheer(u) * s);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, (sheer(2) - 0.6) * s, 0, sheer(2) * s);
  g.addColorStop(0, css(shade(cloth, 1.12)));
  g.addColorStop(1, css(shade(cloth, 0.72)));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = "rgb(0 0 0 / 0.3)";
  ctx.lineWidth = Math.max(0.3, s * 0.05);
  ctx.beginPath();
  for (let u = -6; u <= 12; u += 1.3) {
    ctx.moveTo(u * s, (sheer(u) - 0.55) * s);
    ctx.lineTo(u * s, sheer(u) * s);
  }
  ctx.stroke();
  // The quarterdeck's open rail aft.
  ctx.strokeStyle = css(shade([70, 54, 38], paint.k));
  ctx.beginPath();
  ctx.moveTo(-15.2 * s, (sheer(-15) - 0.7) * s);
  ctx.lineTo(-7.5 * s, (sheer(-7.5) - 0.7) * s);
  for (let u = -15; u <= -8; u += 1) {
    ctx.moveTo(u * s, (sheer(u) - 0.7) * s);
    ctx.lineTo(u * s, sheer(u) * s);
  }
  ctx.stroke();
}

/** The quarter gallery: a little glazed balcony on the ship's side by the stern, ochre and carved. */
function quarterGallery(ctx: Ctx, s: number, paint: ShipPaint, ochre: Rgb) {
  const top = sheer(-13) + 0.35;
  ctx.fillStyle = css(shade(ochre, 0.9));
  ctx.beginPath();
  ctx.moveTo(-14.3 * s, top * s);
  ctx.lineTo(-11.2 * s, top * s);
  ctx.lineTo(-11.4 * s, (top + 1.6) * s);
  ctx.quadraticCurveTo(-12.6 * s, (top + 2.6) * s, -13.8 * s, (top + 1.6) * s);
  ctx.closePath();
  ctx.fill();
  for (let k = 0; k < 3; k++) {
    const wx = -14 + k * 0.95;
    ctx.fillStyle = paint.night ? css(paint.glow) : css(mix(paint.sky, [20, 24, 30], 0.5));
    ctx.fillRect(wx * s, (top + 0.35) * s, 0.6 * s, 0.85 * s);
  }
  if (paint.night) dab(ctx, -12.8 * s, (top + 0.8) * s, s * 2.2, paint.glow, 0.35);
}

/** The channels: ledges on the side where the shrouds come down, with their chain plates. */
function channels(ctx: Ctx, s: number, black: Rgb) {
  for (const m of BRIG_MASTS) {
    const from = m.at - 3.4;
    ctx.fillStyle = css(shade(black, 0.6));
    ctx.fillRect(from * s, (sheer(m.at) + 0.55) * s, 4 * s, 0.3 * s);
    ctx.strokeStyle = css(shade(black, 0.5));
    ctx.lineWidth = Math.max(0.3, s * 0.06);
    ctx.beginPath();
    for (let k = 0; k < 4; k++) {
      const u = from + 0.3 + k;
      ctx.moveTo(u * s, (sheer(m.at) + 0.8) * s);
      ctx.lineTo((u + 0.2) * s, (sheer(m.at) + 1.9) * s);
    }
    ctx.stroke();
  }
}

/** The bow: head rails sweeping up to a pale figurehead, the anchor hanging at the cathead, its cable running down into the water. */
function head(ctx: Ctx, s: number, paint: ShipPaint, ochre: Rgb, rig: Rig) {
  ctx.strokeStyle = css(shade(ochre, 0.8));
  ctx.lineWidth = Math.max(0.4, s * 0.12);
  ctx.beginPath();
  ctx.moveTo(15.4 * s, -4.4 * s);
  ctx.quadraticCurveTo(17.4 * s, -4.6 * s, 18.3 * s, -5.6 * s);
  ctx.moveTo(15.2 * s, -3.6 * s);
  ctx.quadraticCurveTo(17.3 * s, -3.8 * s, 18.2 * s, -5.2 * s);
  ctx.stroke();
  if (rig === "brig") {
    ctx.fillStyle = css(shade([226, 218, 200], paint.k));
    ctx.beginPath();
    ctx.ellipse(18.25 * s, -5.6 * s, 0.32 * s, 0.6 * s, -0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // The anchor, catted and hanging: stock across the top, shank down, flukes curling up.
  const iron = shade([34, 32, 30], paint.k);
  const ax = 15.1;
  ctx.strokeStyle = css(iron);
  ctx.lineWidth = Math.max(0.5, s * 0.16);
  ctx.beginPath();
  ctx.moveTo(ax * s, -4.3 * s);
  ctx.lineTo(ax * s, -1.6 * s);
  ctx.moveTo((ax - 0.9) * s, -1.9 * s);
  ctx.quadraticCurveTo(ax * s, -1.1 * s, (ax + 0.9) * s, -1.9 * s);
  ctx.stroke();
  ctx.fillStyle = css(shade([96, 74, 50], paint.k));
  ctx.fillRect((ax - 1.1) * s, -4.4 * s, 2.2 * s, 0.28 * s);
  // The cable from the hawse, sagging down into the water ahead.
  ctx.strokeStyle = css(shade([58, 48, 36], paint.k));
  ctx.lineWidth = Math.max(0.5, s * 0.14);
  ctx.beginPath();
  ctx.moveTo(16.4 * s, -3.4 * s);
  ctx.quadraticCurveTo(18.2 * s, -1.6 * s, 20.5 * s, 0);
  ctx.stroke();
}

/* ---------- Masts, yards and sails ---------- */

/** One square sail hanging from its yard, the head `headHalf` either side, the foot wider and curving up a little; lit from the left and bellied. */
function squareSail(ctx: Ctx, s: number, top: number, headHalf: number, foot: number, footHalf: number, paint: ShipPaint, reefs: number) {
  const path = new Path2D();
  path.moveTo(-headHalf, top);
  path.lineTo(headHalf, top);
  path.quadraticCurveTo(footHalf * 1.07, (top + foot) / 2, footHalf, foot);
  path.quadraticCurveTo(0, foot - (foot - top) * 0.14, -footHalf, foot);
  path.quadraticCurveTo(-footHalf * 1.03, (top + foot) / 2, -headHalf, top);
  const depth = foot - top;
  const across = ctx.createLinearGradient(-footHalf, 0, footHalf, 0);
  across.addColorStop(0, css(shade(paint.canvas, 1.06)));
  across.addColorStop(0.4, css(paint.canvas));
  across.addColorStop(1, css(shade(paint.canvas, 0.68)));
  ctx.fillStyle = across;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  // The belly catching the light, the yard's shadow along the head, the foot curling away.
  dab(ctx, -footHalf * 0.3, top + depth * 0.55, depth * 0.85, [255, 252, 244], paint.night ? 0.05 : 0.28, 0.8);
  const shadows = ctx.createLinearGradient(0, top, 0, foot);
  shadows.addColorStop(0, "rgb(30 26 20 / 0.32)");
  shadows.addColorStop(0.18, "rgb(30 26 20 / 0)");
  shadows.addColorStop(0.82, "rgb(30 26 20 / 0)");
  shadows.addColorStop(1, "rgb(30 26 20 / 0.2)");
  ctx.fillStyle = shadows;
  ctx.fill(path);
  // The cloths it is sewn from, running down.
  ctx.strokeStyle = "rgb(60 50 36 / 0.12)";
  ctx.lineWidth = Math.max(0.3, s * 0.04);
  const cloths = Math.max(3, Math.round((footHalf * 2) / (s * 0.9)));
  ctx.beginPath();
  for (let k = 1; k < cloths; k++) {
    const t = k / cloths - 0.5;
    ctx.moveTo(t * headHalf * 2, top);
    ctx.lineTo(t * footHalf * 2, foot);
  }
  ctx.stroke();
  // Reef bands with their points.
  for (let k = 1; k <= reefs; k++) {
    const y = top + depth * 0.14 * k;
    ctx.fillStyle = `rgb(255 252 244 / ${paint.night ? 0.06 : 0.3})`;
    ctx.fillRect(-footHalf, y, footHalf * 2, Math.max(0.5, s * 0.12));
    ctx.fillStyle = "rgb(40 34 26 / 0.35)";
    for (let px = -headHalf; px < headHalf; px += s * 0.55) ctx.fillRect(px, y + s * 0.1, Math.max(0.5, s * 0.05), s * 0.25);
  }
  ctx.restore();
  ctx.strokeStyle = "rgb(50 42 30 / 0.3)";
  ctx.lineWidth = Math.max(0.3, s * 0.05);
  ctx.stroke(path);
}

/** A fore-and-aft sail between gaff and boom, abaft the mast: throat and tack at the mast, peak and clew out over the stern. */
function gaffSail(ctx: Ctx, s: number, throat: number, tack: number, peak: [number, number], clew: [number, number], paint: ShipPaint) {
  const path = new Path2D();
  path.moveTo(-0.3 * s, throat);
  path.lineTo(peak[0], peak[1]);
  path.quadraticCurveTo(Math.min(peak[0], clew[0]) - s * 0.8, (peak[1] + clew[1]) / 2, clew[0], clew[1]);
  path.quadraticCurveTo((clew[0] - 0.3 * s) / 2, tack + s * 0.2, -0.3 * s, tack);
  path.closePath();
  const g = ctx.createLinearGradient(clew[0], 0, 0, 0);
  g.addColorStop(0, css(shade(paint.canvas, 0.78)));
  g.addColorStop(0.6, css(paint.canvas));
  g.addColorStop(1, css(shade(paint.canvas, 0.9)));
  ctx.fillStyle = g;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  dab(ctx, clew[0] * 0.4, (throat + tack) / 2, Math.abs(clew[0]) * 0.45, [255, 252, 244], paint.night ? 0.04 : 0.22, 1);
  ctx.strokeStyle = "rgb(60 50 36 / 0.12)";
  ctx.lineWidth = Math.max(0.3, s * 0.04);
  ctx.beginPath();
  for (let k = 1; k < 8; k++) {
    const t = k / 8;
    ctx.moveTo(peak[0] * t - 0.3 * s * (1 - t), throat + (peak[1] - throat) * t);
    ctx.lineTo(clew[0] * t - 0.3 * s * (1 - t), tack + (clew[1] - tack) * t);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = "rgb(50 42 30 / 0.3)";
  ctx.lineWidth = Math.max(0.3, s * 0.05);
  ctx.stroke(path);
  // Gaff and boom.
  const spar = wood(paint);
  rounded(ctx, 0, throat, peak[0], peak[1], s * 0.2, s * 0.14, spar);
  rounded(ctx, 0, tack, clew[0] - s * 0.4, clew[1], s * 0.22, s * 0.16, spar);
}

/**
 * A square-rigged mast standing at the origin (on deck), in units of s:
 * lower mast, its top, topmast and crosstrees, topgallant and truck, three
 * yards with their sails. `furled` takes the sails in to rolls on the yards.
 */
function squareMast(ctx: Ctx, s: number, mast: Mast, paint: ShipPaint, furled: boolean, spanker: boolean) {
  const H = mast.height * s;
  const spar = wood(paint);
  const black = shade([30, 28, 26], paint.k);
  const yards = [
    { y: -0.42 * H, half: 0.23 * H, foot: -0.16 * H, footHalf: 0.25 * H, reefs: 0 },
    { y: -0.66 * H, half: 0.18 * H, foot: -0.445 * H, footHalf: 0.225 * H, reefs: 2 },
    { y: -0.88 * H, half: 0.125 * H, foot: -0.68 * H, footHalf: 0.17 * H, reefs: 0 },
  ];
  if (spanker) gaffSail(ctx, s, -0.42 * H, -1.5 * s, [-8.6 * s, -0.55 * H], [-11.6 * s, -1.1 * s], paint);
  // The topmast shrouds, from the crosstrees down to the edge of the top.
  ctx.strokeStyle = css(shade(black, 1.2), 0.75);
  ctx.lineWidth = Math.max(0.3, s * 0.05);
  ctx.beginPath();
  for (const side of [-1.3, -0.6, 0.6, 1.3]) {
    ctx.moveTo(0.2 * s, -0.77 * H);
    ctx.lineTo(side * s, -0.47 * H);
  }
  ctx.stroke();
  rounded(ctx, 0, 0, 0, -0.49 * H, s * 0.42, s * 0.36, spar);
  rounded(ctx, 0.2 * s, -0.44 * H, 0.2 * s, -0.79 * H, s * 0.28, s * 0.22, spar);
  rounded(ctx, 0.35 * s, -0.76 * H, 0.35 * s, -H, s * 0.17, s * 0.1, spar);
  // The mastheads are tarred black, and the top is a platform across them.
  ctx.fillStyle = css(black);
  ctx.fillRect(-0.4 * s, -0.53 * H, 0.8 * s, 0.05 * H);
  ctx.fillRect(-1.8 * s, -0.48 * H, 3.6 * s, 0.42 * s);
  ctx.fillRect(-1 * s, -0.775 * H, 2.4 * s, 0.26 * s);
  ctx.beginPath();
  ctx.arc(0.35 * s, -H, s * 0.22, 0, Math.PI * 2);
  ctx.fill();
  for (const [k, yard] of yards.entries()) {
    if (furled) {
      rounded(ctx, -yard.half, yard.y + s * 0.32, yard.half, yard.y + s * 0.32, s * 0.32, s * 0.28, shade(paint.canvas, 0.85));
    } else squareSail(ctx, s, yard.y, yard.half, yard.foot, yard.footHalf, paint, yard.reefs);
    rounded(ctx, -yard.half - s * 0.4, yard.y, yard.half + s * 0.4, yard.y, s * (0.2 - k * 0.04), s * (0.2 - k * 0.04), spar);
  }
  // The pennant at the truck.
  ctx.fillStyle = css(shade([176, 50, 42], paint.k));
  ctx.beginPath();
  ctx.moveTo(0.35 * s, -H - 0.2 * s);
  ctx.quadraticCurveTo(0.07 * H, -H - 0.35 * s, 0.14 * H, -H + 0.15 * s);
  ctx.lineTo(0.35 * s, -H + 0.35 * s);
  ctx.closePath();
  ctx.fill();
}

/** The sloop's single mast: a tall pole with a great gaff mainsail. */
function sloopMast(ctx: Ctx, s: number, mast: Mast, paint: ShipPaint) {
  const H = mast.height * s;
  gaffSail(ctx, s, -0.72 * H, -1.4 * s, [-9.6 * s, -0.95 * H], [-12.8 * s, -1 * s], paint);
  rounded(ctx, 0, 0, 0, -H, s * 0.36, s * 0.16, wood(paint));
}

/** A triangle of a headsail set on a stay, from `head` down to `tack`, its clew out at `clew`. */
function headsail(ctx: Ctx, head: [number, number], tack: [number, number], clew: [number, number], paint: ShipPaint) {
  const path = new Path2D();
  path.moveTo(...head);
  path.lineTo(...tack);
  path.quadraticCurveTo((tack[0] + clew[0]) / 2, (tack[1] + clew[1]) / 2 + Math.abs(tack[0] - clew[0]) * 0.06, ...clew);
  path.quadraticCurveTo((head[0] + clew[0]) / 2 - Math.abs(head[1] - clew[1]) * 0.08, (head[1] + clew[1]) / 2, ...head);
  const g = ctx.createLinearGradient(clew[0], 0, tack[0], 0);
  g.addColorStop(0, css(shade(paint.canvas, 1.04)));
  g.addColorStop(1, css(shade(paint.canvas, 0.74)));
  ctx.fillStyle = g;
  ctx.fill(path);
  ctx.strokeStyle = "rgb(50 42 30 / 0.3)";
  ctx.lineWidth = 0.8;
  ctx.stroke(path);
}

/* ---------- The whole ship ---------- */

type Pt = [number, number];

/** A point given in a mast's own frame (standing at `foot`, leaning `lean`), in the ship's frame. */
const leaned = (foot: Pt, lean: number, [px, py]: Pt): Pt => [foot[0] + px * Math.cos(lean) - py * Math.sin(lean), foot[1] + px * Math.sin(lean) + py * Math.cos(lean)];

/**
 * The ship at (x, y) on the water. `fall` (0 to 1) brings the brig's
 * mainmast down over the stern and gives the hull a list. With
 * `reflection` only the broad shapes are drawn, for the mirror image.
 */
export function drawShip(ctx: Ctx, x: number, y: number, s: number, paint: ShipPaint, rig: Rig, fall = 0, reflection = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(fall * 0.045);
  const masts = rig === "brig" ? BRIG_MASTS : [SLOOP_MAST];
  const foot = (m: Mast): Pt => [m.at * s, (sheer(m.at) + 0.3) * s];
  const lean = (k: number) => (rig === "brig" && k === 1 ? -fall * 1.45 : 0);
  if (!reflection) rigging(ctx, s, paint, rig, masts, foot, lean, fall);
  // Headsails on the stays out to the bowsprit and jib boom.
  const bowsprit: Pt = [26 * s, -8.6 * s];
  const jibBoom: Pt = [31 * s, -10.4 * s];
  const fore = masts[0];
  const foreHead = leaned(foot(fore), 0, [0.2 * s, -(rig === "brig" ? 0.77 : 0.82) * fore.height * s]);
  headsail(ctx, [foreHead[0] + (jibBoom[0] - foreHead[0]) * 0.3, foreHead[1] + (jibBoom[1] - foreHead[1]) * 0.3], [jibBoom[0] - s * 0.4, jibBoom[1] + s * 0.2], [21 * s, -6.4 * s], paint);
  if (rig === "brig") {
    const foreTop = leaned(foot(fore), 0, [0, -0.47 * fore.height * s]);
    headsail(ctx, [foreTop[0] + (bowsprit[0] - foreTop[0]) * 0.22, foreTop[1] + (bowsprit[1] - foreTop[1]) * 0.22], [18 * s, -5.8 * s], [12.6 * s, -6.2 * s], paint);
  }
  rounded(ctx, 16 * s, -5 * s, bowsprit[0], bowsprit[1], s * 0.45, s * 0.3, wood(paint));
  rounded(ctx, bowsprit[0] - s, bowsprit[1] + s * 0.3, jibBoom[0], jibBoom[1], s * 0.24, s * 0.14, wood(paint));
  masts.forEach((m, k) => {
    ctx.save();
    ctx.translate(...foot(m));
    ctx.rotate(lean(k));
    if (rig === "sloop") sloopMast(ctx, s, m, paint);
    else squareMast(ctx, s, m, paint, k === 1 && fall > 0.85, k === 1);
    ctx.restore();
  });
  hull(ctx, s, paint, rig, reflection);
  if (!reflection && fall > 0.85) wreckage(ctx, s, paint, foot(masts[1]));
  if (paint.night && !reflection) {
    // The riding light forward and the lantern on the taffrail.
    dab(ctx, 18.5 * s, -9 * s, s * 1.6, paint.glow, 0.9);
    dab(ctx, -15.4 * s, (sheer(-15) - 1.4) * s, s * 1.4, paint.glow, 0.8);
  }
  ctx.restore();
}

/** Shrouds with their ratlines, backstays and stays: rope from the mastheads to the hull, slack and trailing once the mainmast has gone. */
function rigging(ctx: Ctx, s: number, paint: ShipPaint, rig: Rig, masts: readonly Mast[], foot: (m: Mast) => Pt, lean: (k: number) => number, fall: number) {
  const rope = shade([36, 32, 28], paint.k);
  ctx.strokeStyle = css(rope, 0.85);
  ctx.lineWidth = Math.max(0.35, s * 0.06);
  masts.forEach((m, k) => {
    const H = m.height * s;
    const base = foot(m);
    const top = leaned(base, lean(k), [0, -(rig === "brig" ? 0.47 : 0.8) * H]);
    const head = leaned(base, lean(k), [0.2 * s, -0.77 * H]);
    const chains: Pt[] = [-3.2, -2.2, -1.2, -0.2].map((d) => [(m.at + d) * s, (sheer(m.at) + 0.6) * s]);
    const parted = lean(k) !== 0 && fall > 0.12;
    ctx.beginPath();
    for (const c of chains) {
      ctx.moveTo(...top);
      if (parted) ctx.quadraticCurveTo((top[0] + c[0]) / 2, Math.max(top[1], c[1]) + s * 3, c[0], c[1]);
      else ctx.lineTo(...c);
    }
    // The backstay, from the topmast head well aft to the side.
    if (rig === "brig" && !parted) {
      ctx.moveTo(...head);
      ctx.lineTo((m.at - 6) * s, (sheer(m.at - 6) + 0.6) * s);
    }
    ctx.stroke();
    if (parted) return;
    // Ratlines: the rungs the topmen climb, tied across the shrouds.
    ctx.save();
    ctx.lineWidth = Math.max(0.25, s * 0.035);
    ctx.strokeStyle = css(rope, 0.55);
    ctx.beginPath();
    const rungs = Math.floor(Math.hypot(top[0] - chains[0][0], top[1] - chains[0][1]) / (s * 0.55));
    for (let r = 1; r < rungs; r++) {
      const t = r / rungs;
      chains.forEach((c, i) => {
        const px = c[0] + (top[0] - c[0]) * t;
        const py = c[1] + (top[1] - c[1]) * t;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
    }
    ctx.stroke();
    ctx.restore();
  });
  // Stays: forward from each masthead, to the bowsprit and jib boom, or to the next mast.
  ctx.beginPath();
  const fore = masts[0];
  const foreTop = leaned(foot(fore), 0, [0, -(rig === "brig" ? 0.47 : 0.8) * fore.height * s]);
  const foreHead = leaned(foot(fore), 0, [0.2 * s, -(rig === "brig" ? 0.77 : 0.82) * fore.height * s]);
  ctx.moveTo(...foreTop);
  ctx.lineTo(18 * s, -5.8 * s);
  ctx.moveTo(...foreHead);
  ctx.lineTo(30 * s, -10.2 * s);
  if (rig === "brig") {
    const main = masts[1];
    const mainTop = leaned(foot(main), lean(1), [0, -0.47 * main.height * s]);
    const mainHead = leaned(foot(main), lean(1), [0.2 * s, -0.77 * main.height * s]);
    const sag = fall * s * 6;
    ctx.moveTo(...mainTop);
    ctx.quadraticCurveTo((mainTop[0] + foot(fore)[0]) / 2, (mainTop[1] + foot(fore)[1]) / 2 + sag, foot(fore)[0] - s * 0.5, foot(fore)[1] - s);
    ctx.moveTo(...mainHead);
    ctx.quadraticCurveTo((mainHead[0] + foreTop[0]) / 2, (mainHead[1] + foreTop[1]) / 2 + sag, ...foreTop);
  }
  ctx.stroke();
}

/** The mainmast down: its sails trailing off the spars over the stern into the water, rigging in a tangle. */
function wreckage(ctx: Ctx, s: number, paint: ShipPaint, foot: Pt) {
  const heap = shade(paint.canvas, 0.92);
  const path = new Path2D();
  path.moveTo(foot[0] - 2 * s, foot[1]);
  path.quadraticCurveTo(foot[0] - 10 * s, foot[1] - 3 * s, foot[0] - 20 * s, foot[1] - 1.5 * s);
  path.quadraticCurveTo(foot[0] - 24 * s, foot[1] + 2 * s, foot[0] - 19 * s, 0.5 * s);
  path.quadraticCurveTo(foot[0] - 10 * s, foot[1] + 2.6 * s, foot[0] - 2 * s, foot[1] + 1.6 * s);
  path.closePath();
  const g = ctx.createLinearGradient(0, foot[1] - 3 * s, 0, 0.5 * s);
  g.addColorStop(0, css(shade(heap, 1.05)));
  g.addColorStop(1, css(mix(shade(heap, 0.6), paint.sea, 0.35)));
  ctx.fillStyle = g;
  ctx.fill(path);
  ctx.save();
  ctx.clip(path);
  ctx.strokeStyle = "rgb(40 34 26 / 0.28)";
  ctx.lineWidth = Math.max(0.4, s * 0.1);
  for (let k = 0; k < 6; k++) {
    const fx = foot[0] - (4 + k * 3) * s;
    ctx.beginPath();
    ctx.moveTo(fx, foot[1] - 2.6 * s);
    ctx.bezierCurveTo(fx - 1.5 * s, foot[1] - s, fx + s, foot[1] + s, fx - 0.5 * s, 0.5 * s);
    ctx.stroke();
  }
  ctx.restore();
}
