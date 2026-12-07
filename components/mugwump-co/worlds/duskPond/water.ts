import { glow, rgba, type Pt } from "../fieldGuide/ink";
import { scatter } from "../fieldGuide/noise";
import { depthAtY, scaleAt } from "./camera";
import { laySoft } from "../shared/soft";
import { sheetLike, type Brush, type Star } from "./sky";

/*
 * The water. Painted once: the sky's colours mirrored and darkening towards
 * us, the far shore's reflection broken by small waves, horizontal brush
 * strokes, and the orb's path laid down the pond as a column of glints. The
 * path is also kept on a sheet of its own, the glitter mask, so ripples can
 * pick their gold out of it. Every frame some of those glints twinkle.
 */

export type Glint = { at: Pt; length: number; thick: number; bright: number; phase: number; speed: number };

/** The mask covers only the box round the orb's path (CSS pixels), so working with it stays cheap without a graphics card. */
export type Water = { mask: CanvasRenderingContext2D; box: { x: number; y: number; w: number; h: number }; glints: Glint[] };

/** Half the width of the orb's path on the water at a screen height. */
export function pathHalfWidth(b: Pick<Brush, "cam" | "pal">, y: number): number {
  const side = b.cam.layout.mapSide;
  const t = Math.max(0, y - b.cam.shoreY) / Math.max(1, b.cam.nearY - b.cam.shoreY);
  return side * (b.pal.night ? 0.03 : 0.045) + side * (b.pal.night ? 0.1 : 0.15) * Math.pow(t, 1.1);
}

export function paintWater(b: Brush, shore: CanvasRenderingContext2D, stars: Star[]): Water {
  const { ctx, cam, pal, u, width, height } = b;
  const top = cam.shoreY;
  const g = ctx.createLinearGradient(0, top, 0, height);
  g.addColorStop(0, pal.waterFar);
  g.addColorStop(0.28, pal.waterMid);
  g.addColorStop(1, pal.waterNear);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, width, height - top);

  // The sky's glow, mirrored as a tall soft column under the orb.
  ctx.save();
  ctx.translate(cam.orb.x, top);
  ctx.scale(1, 3.2);
  ctx.globalCompositeOperation = "screen";
  glow(ctx, 0, 6 * u, cam.layout.mapSide * 0.42, pal.orbGlow, pal.night ? 0.28 : 0.55);
  ctx.restore();

  mirrorShore(b, shore);
  if (pal.night) mirrorStars(b, stars);
  streaks(b);
  const widest = pathHalfWidth(b, height) * 1.2;
  const box = { x: Math.floor(cam.orb.x - widest), y: Math.floor(cam.shoreY), w: Math.ceil(widest * 2), h: Math.ceil(height - cam.shoreY) };
  const dpr = ctx.getTransform().a || 1;
  const sheet = document.createElement("canvas");
  sheet.width = Math.max(1, Math.ceil(box.w * dpr));
  sheet.height = Math.max(1, Math.ceil(box.h * dpr));
  const mask = sheet.getContext("2d")!;
  mask.setTransform(dpr, 0, 0, dpr, -box.x * dpr, -box.y * dpr);
  const glints = orbPath(b, mask);
  return { mask, box, glints };
}

/** The far shore upside down in the water: softened, darkened and cut by small waves. */
function mirrorShore(b: Brush, shore: CanvasRenderingContext2D) {
  const { ctx, cam, pal, u, width } = b;
  const flipped = sheetLike(b);
  flipped.save();
  flipped.translate(0, cam.shoreY);
  flipped.scale(1, -0.8);
  flipped.translate(0, -cam.shoreY);
  flipped.drawImage(shore.canvas, 0, 0, width, b.height);
  flipped.restore();
  // Waves break the reflection into slivers.
  const rand = scatter(4701);
  flipped.save();
  flipped.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 70; i++) {
    const y = cam.shoreY + Math.pow(rand(), 1.3) * cam.layout.mapSide * 0.16;
    flipped.fillStyle = `rgba(0,0,0,${0.35 + rand() * 0.5})`;
    flipped.fillRect(rand() * width - 60 * u, y, (80 + rand() * 260) * u, (0.8 + rand() * 1.6) * u);
  }
  flipped.restore();
  laySoft(ctx, flipped, Math.max(2, 2 * u), pal.night ? 0.75 : 0.5);
}

/** Stars mirrored a little lower and longer, as on still water. */
function mirrorStars(b: Brush, stars: Star[]) {
  const { ctx, cam, height } = b;
  ctx.save();
  stars.forEach((s) => {
    const y = cam.shoreY + (cam.shoreY - s.at.y) * 0.8;
    if (y > height) return;
    ctx.fillStyle = rgba("#dce8ff", 0.18 + 0.45 * s.bright);
    ctx.fillRect(s.at.x - s.r * 2.2, y - s.r * 0.35, s.r * 4.4, Math.max(0.6, s.r * 0.7));
  });
  ctx.restore();
}

/** Hundreds of short horizontal strokes, lighter and darker: the brushwork of the water. */
function streaks(b: Brush) {
  const { ctx, cam, pal, u, width, height } = b;
  const rand = scatter(pal.night ? 4801 : 4802);
  const count = Math.round((width * (height - cam.shoreY)) / (900 * u * u));
  ctx.save();
  ctx.lineCap = "round";
  for (let i = 0; i < count; i++) {
    const y = cam.shoreY + 3 * u + Math.pow(rand(), 0.9) * (height - cam.shoreY);
    const s = scaleAt(cam, depthAtY(cam, y)) / cam.across;
    const length = (14 + rand() * 70) * u * s;
    const x = rand() * (width + length) - length;
    const light = rand() < 0.58;
    ctx.strokeStyle = rgba(light ? pal.crest : pal.trough, (light ? 0.05 : 0.07) + rand() * (light ? 0.13 : 0.16));
    ctx.lineWidth = (0.7 + rand() * 1.6) * u * s;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + length, y + (rand() - 0.5) * 0.6 * u);
    ctx.stroke();
  }
  ctx.restore();
}

/** The orb's path: a soft column with glints on the water, and the column alone, at full strength, on the mask. Returns the glints that twinkle. */
function orbPath(b: Brush, mask: CanvasRenderingContext2D): Glint[] {
  const { ctx, cam, pal, u, height } = b;
  const x0 = cam.orb.x;
  const top = cam.shoreY + 1 * u;
  // The soft column.
  for (const target of [ctx, mask]) {
    target.save();
    target.globalCompositeOperation = target === ctx ? "screen" : "source-over";
    for (let y = top; y < height; y += 3 * u) {
      const hw = pathHalfWidth(b, y);
      const g = target.createLinearGradient(x0 - hw, 0, x0 + hw, 0);
      const a = target === ctx ? (pal.night ? 0.18 : 0.36) * (1 - 0.35 * ((y - top) / (height - top))) : 1;
      g.addColorStop(0, rgba(pal.glitter, 0));
      g.addColorStop(0.5, rgba(pal.glitter, a));
      g.addColorStop(1, rgba(pal.glitter, 0));
      target.fillStyle = g;
      target.fillRect(x0 - hw, y, hw * 2, 3 * u + 0.5);
    }
    target.restore();
  }
  // Glints: thin horizontal flashes, crowded near the far shore and spreading out towards us.
  const rand = scatter(pal.night ? 4901 : 4902);
  const glints: Glint[] = [];
  const count = pal.night ? 1100 : 2000;
  for (let i = 0; i < count; i++) {
    const y = top + Math.pow(rand(), 1.7) * (height - top);
    const hw = pathHalfWidth(b, y);
    const spread = (rand() + rand() + rand() - 1.5) / 1.5;
    const x = x0 + spread * hw;
    const s = scaleAt(cam, depthAtY(cam, y)) / cam.across;
    const bright = Math.exp(-spread * spread * 2.4) * (0.45 + rand() * 0.55);
    glints.push({ at: { x, y }, length: (4 + rand() * 16) * u * s, thick: (0.8 + rand() * 1.6) * u * s, bright, phase: rand() * Math.PI * 2, speed: 1.2 + rand() * 2.6 });
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  glints.forEach((gl) => {
    ctx.strokeStyle = rgba(gl.bright > 0.7 ? pal.glitterCore : pal.glitter, gl.bright * (pal.night ? 0.55 : 0.7));
    ctx.lineWidth = gl.thick;
    ctx.beginPath();
    ctx.moveTo(gl.at.x - gl.length / 2, gl.at.y);
    ctx.lineTo(gl.at.x + gl.length / 2, gl.at.y);
    ctx.stroke();
  });
  ctx.restore();
  // Only the brightest twinkle live; the rest stay painted.
  return glints.filter((gl) => gl.bright > 0.55).slice(0, pal.night ? 140 : 220);
}

/** The live sparkle on the orb's path: some glints flare and fade. */
export function twinkle(ctx: CanvasRenderingContext2D, water: Water, colour: string, core: string, now: number, calm: boolean) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = "round";
  water.glints.forEach((gl) => {
    const wave = calm ? 0.5 : Math.pow(0.5 + 0.5 * Math.sin(now * gl.speed + gl.phase), 6);
    if (wave < 0.05) return;
    ctx.strokeStyle = rgba(wave > 0.6 ? core : colour, gl.bright * wave * 0.9);
    ctx.lineWidth = gl.thick * 1.3;
    ctx.beginPath();
    ctx.moveTo(gl.at.x - gl.length * 0.7, gl.at.y);
    ctx.lineTo(gl.at.x + gl.length * 0.7, gl.at.y);
    ctx.stroke();
  });
  ctx.restore();
}
