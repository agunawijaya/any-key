import type { ToolId } from "@/lib/mugwump-co/creature";
import { glow, rgba, type Pt } from "../fieldGuide/ink";
import type { ForestPalette } from "./palette";

/*
 * The forest's tools as small pictures for the card: a light seed (the
 * pebble), the seed pod on its stalk (the vane), a knot of fireflies (the
 * lantern), a glowing toadstool (the thermometer) and two lit prints on a
 * root (the footsteps). `size` is about the height of the picture.
 */

export function drawForestIcon(ctx: CanvasRenderingContext2D, pal: ForestPalette, tool: ToolId, at: Pt, size: number, time = 0) {
  const k = size / 40;
  ctx.save();
  switch (tool) {
    case "pebble": {
      glow(ctx, at.x, at.y, 18 * k, pal.mossGlow, pal.night ? 0.8 : 0.6);
      const g = ctx.createRadialGradient(at.x - 3 * k, at.y - 3 * k, 0, at.x, at.y, 9 * k);
      g.addColorStop(0, "#ffffff");
      g.addColorStop(1, pal.night ? pal.mossGlow : "#7fbf5a");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(at.x, at.y, 9 * k, 7 * k, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "vane": {
      ctx.strokeStyle = pal.night ? pal.fernLit : "#4f7a3a";
      ctx.lineWidth = 2.2 * k;
      ctx.beginPath();
      ctx.moveTo(at.x, at.y + 18 * k);
      ctx.quadraticCurveTo(at.x - 3 * k, at.y, at.x, at.y - 6 * k);
      ctx.stroke();
      glow(ctx, at.x + 6 * k, at.y - 8 * k, 16 * k, pal.capGlow[0], pal.night ? 0.8 : 0.4);
      ctx.fillStyle = pal.night ? pal.capGlow[0] : "#d9a35a";
      ctx.beginPath();
      ctx.ellipse(at.x + 7 * k, at.y - 8 * k, 11 * k, 4.5 * k, 0, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case "lantern":
      for (let i = 0; i < 6; i++) {
        const a = time * 2 + i * 1.05;
        glow(ctx, at.x + Math.cos(a) * 9 * k, at.y + Math.sin(a * 1.2) * 7 * k, 7 * k, pal.firefly, 0.95);
      }
      glow(ctx, at.x, at.y, 20 * k, pal.firefly, 0.45);
      break;
    case "thermometer": {
      ctx.fillStyle = pal.night ? "#2a4a40" : "#efe2c4";
      ctx.fillRect(at.x - 3 * k, at.y - 2 * k, 6 * k, 18 * k);
      glow(ctx, at.x, at.y - 6 * k, 20 * k, pal.capGlow[2], pal.night ? 0.85 : 0.5);
      ctx.fillStyle = pal.night ? pal.capGlow[2] : pal.caps[2];
      ctx.beginPath();
      ctx.ellipse(at.x, at.y - 4 * k, 14 * k, 9 * k, 0, Math.PI, 0);
      ctx.fill();
      break;
    }
    case "steps": {
      ctx.strokeStyle = pal.night ? "#2a4a46" : pal.bark;
      ctx.lineWidth = 6 * k;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(at.x - 16 * k, at.y + 12 * k);
      ctx.quadraticCurveTo(at.x, at.y + 2 * k, at.x + 16 * k, at.y - 12 * k);
      ctx.stroke();
      for (const [dx, dy] of [
        [-6, 5],
        [6, -5],
      ]) {
        glow(ctx, at.x + dx * k, at.y + dy * k, 10 * k, pal.night ? (pal.vein ?? pal.mossGlow) : "#ffffff", 0.9);
        ctx.fillStyle = rgba(pal.night ? "#bfe2ff" : "#ffffff", 0.95);
        ctx.beginPath();
        ctx.ellipse(at.x + dx * k, at.y + dy * k, 3 * k, 5 * k, 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
  }
  ctx.restore();
}
