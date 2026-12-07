import type { ToolId } from "@/lib/mugwump-co/creature";
import { glow, rgba, type Pt } from "../fieldGuide/ink";
import type { PondPalette } from "./palette";
import { drawStone } from "./pebble";

/*
 * The pond's tools as small pictures for the card: a pebble, the vane on its
 * post, the lantern on a lily pad, the wading stick and a pair of wet prints.
 * `size` is about the height of the picture.
 */

export function drawPondIcon(ctx: CanvasRenderingContext2D, pal: PondPalette, tool: ToolId, at: Pt, size: number, time = 0) {
  const k = size / 40;
  switch (tool) {
    case "pebble":
      drawStone(ctx, pal, at, k * 1.4);
      return;
    case "vane":
      return vaneIcon(ctx, pal, at, k);
    case "lantern":
      return lanternIcon(ctx, pal, at, k, time);
    case "thermometer":
      return stickIcon(ctx, pal, at, k);
    case "steps":
      return printsIcon(ctx, pal, at, k);
  }
}

function vaneIcon(ctx: CanvasRenderingContext2D, pal: PondPalette, at: Pt, k: number) {
  ctx.save();
  ctx.fillStyle = pal.wood;
  ctx.fillRect(at.x - 2.5 * k, at.y - 6 * k, 5 * k, 24 * k);
  ctx.fillStyle = pal.woodLit;
  ctx.fillRect(at.x - 2.5 * k, at.y - 6 * k, 1.6 * k, 24 * k);
  ctx.strokeStyle = pal.night ? "#ffd98a" : "#7a4a1c";
  ctx.lineWidth = 2.2 * k;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(at.x - 15 * k, at.y - 10 * k);
  ctx.lineTo(at.x + 14 * k, at.y - 10 * k);
  ctx.stroke();
  ctx.fillStyle = pal.night ? "#ffd98a" : "#c27a2c";
  ctx.beginPath();
  ctx.moveTo(at.x + 18 * k, at.y - 10 * k);
  ctx.lineTo(at.x + 11 * k, at.y - 15 * k);
  ctx.lineTo(at.x + 11 * k, at.y - 5 * k);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = pal.accent;
  ctx.beginPath();
  ctx.moveTo(at.x - 15 * k, at.y - 10 * k);
  ctx.lineTo(at.x - 18 * k, at.y - 17 * k);
  ctx.lineTo(at.x - 9 * k, at.y - 14 * k);
  ctx.lineTo(at.x - 8 * k, at.y - 10 * k);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function lanternIcon(ctx: CanvasRenderingContext2D, pal: PondPalette, at: Pt, k: number, time: number) {
  ctx.save();
  ctx.fillStyle = pal.pad;
  ctx.beginPath();
  ctx.ellipse(at.x, at.y + 12 * k, 17 * k, 5.5 * k, 0, 0.25, Math.PI * 2 - 0.05);
  ctx.lineTo(at.x, at.y + 12 * k);
  ctx.fill();
  const flicker = 0.85 + 0.15 * Math.sin(time * 9);
  glow(ctx, at.x, at.y - 2 * k, 20 * k, "#ffcf6a", 0.7 * flicker);
  ctx.fillStyle = "#3a2a22";
  ctx.fillRect(at.x - 6 * k, at.y - 12 * k, 12 * k, 3 * k);
  ctx.fillRect(at.x - 6 * k, at.y + 7 * k, 12 * k, 3 * k);
  ctx.fillStyle = rgba("#ffe7a8", 0.95);
  ctx.fillRect(at.x - 5 * k, at.y - 9 * k, 10 * k, 16 * k);
  ctx.strokeStyle = "#3a2a22";
  ctx.lineWidth = 1.6 * k;
  ctx.beginPath();
  ctx.arc(at.x, at.y - 14 * k, 4 * k, Math.PI, 0);
  ctx.stroke();
  ctx.restore();
}

function stickIcon(ctx: CanvasRenderingContext2D, pal: PondPalette, at: Pt, k: number) {
  ctx.save();
  ctx.fillStyle = pal.night ? "#d8e2f6" : "#f3e7d2";
  ctx.fillRect(at.x - 3 * k, at.y - 18 * k, 6 * k, 34 * k);
  ctx.fillStyle = pal.night ? "#ff8a6a" : "#d0452b";
  ctx.fillRect(at.x - 1.4 * k, at.y - 4 * k, 2.8 * k, 20 * k);
  ctx.beginPath();
  ctx.arc(at.x, at.y + 16 * k, 4.2 * k, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = rgba(pal.text, 0.6);
  for (let i = 0; i < 5; i++) ctx.fillRect(at.x + 3 * k, at.y - 15 * k + i * 6 * k, 3.5 * k, 1.2 * k);
  ctx.restore();
}

function printsIcon(ctx: CanvasRenderingContext2D, pal: PondPalette, at: Pt, k: number) {
  ctx.save();
  const colour = pal.night ? "#9fc0ff" : "#5b3b2c";
  for (const [dx, dy] of [
    [-5, 8],
    [5, -8],
  ]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(at.x + dx * k, at.y + dy * k, 4.5 * k, 8 * k, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = rgba(pal.crest, 0.9);
    ctx.beginPath();
    ctx.ellipse(at.x + dx * k - 1.4 * k, at.y + dy * k - 3 * k, 1.4 * k, 3 * k, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
