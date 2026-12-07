import { rgba } from "./ink";
import { fbm2, scatter } from "./noise";
import type { FieldPalette } from "./palette";

/*
 * The sheet everything is drawn on: a base tone, a soft mottle from noise
 * painted small and stretched, fibres and specks, foxing towards the edges
 * and a vignette where the page curls away from the light.
 */

export function paintPaper(ctx: CanvasRenderingContext2D, width: number, height: number, palette: FieldPalette, seed = 3): void {
  ctx.save();
  ctx.fillStyle = palette.paper;
  ctx.fillRect(0, 0, width, height);
  paintMottle(ctx, width, height, palette, seed);
  paintFibres(ctx, width, height, palette, seed);
  paintVignette(ctx, width, height, palette);
  ctx.restore();
}

function paintMottle(ctx: CanvasRenderingContext2D, width: number, height: number, palette: FieldPalette, seed: number) {
  const cols = Math.ceil(width / 6);
  const rows = Math.ceil(height / 6);
  const small = document.createElement("canvas");
  small.width = cols;
  small.height = rows;
  const sctx = small.getContext("2d")!;
  const image = sctx.createImageData(cols, rows);
  const shade = hexToRgb(palette.paperShade);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const n = fbm2(x / 28, y / 28, seed, 4);
      const i = (y * cols + x) * 4;
      image.data[i] = shade[0];
      image.data[i + 1] = shade[1];
      image.data[i + 2] = shade[2];
      image.data[i + 3] = Math.max(0, Math.min(255, (n * 0.5 + 0.35) * (palette.night ? 120 : 95)));
    }
  }
  sctx.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(small, 0, 0, width, height);
}

function paintFibres(ctx: CanvasRenderingContext2D, width: number, height: number, palette: FieldPalette, seed: number) {
  const rand = scatter(seed + 11);
  const count = Math.round((width * height) / 900);
  ctx.fillStyle = palette.grain;
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = 0.05 + rand() * (palette.night ? 0.22 : 0.12);
    const r = 0.4 + rand() * 0.9;
    ctx.fillRect(rand() * width, rand() * height, r, r);
  }
  ctx.strokeStyle = palette.grain;
  ctx.lineWidth = 0.6;
  for (let i = 0; i < count / 40; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const a = rand() * Math.PI;
    const l = 4 + rand() * 14;
    ctx.globalAlpha = 0.08 + rand() * 0.1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + rand() * 3, y + Math.sin(a) * l * 0.5 + rand() * 3, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  // Foxing: small rusty blooms, mostly near the edges of the page.
  if (!palette.night) {
    for (let i = 0; i < 26; i++) {
      const edge = rand() < 0.5;
      const x = edge ? (rand() < 0.5 ? rand() * width * 0.12 : width - rand() * width * 0.12) : rand() * width;
      const y = edge ? rand() * height : rand() < 0.5 ? rand() * height * 0.12 : height - rand() * height * 0.12;
      const r = 2 + rand() * 9;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, rgba("#a8743c", 0.16));
      g.addColorStop(1, rgba("#a8743c", 0));
      ctx.globalAlpha = 1;
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  ctx.globalAlpha = 1;
}

function paintVignette(ctx: CanvasRenderingContext2D, width: number, height: number, palette: FieldPalette) {
  const g = ctx.createRadialGradient(width / 2, height * 0.46, Math.min(width, height) * 0.35, width / 2, height / 2, Math.hypot(width, height) * 0.62);
  g.addColorStop(0, rgba(palette.paperShade, 0));
  g.addColorStop(1, rgba(palette.paperShade, palette.night ? 0.85 : 0.55));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
