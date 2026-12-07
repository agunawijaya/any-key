import type { ToolId } from "@/lib/mugwump-co/creature";
import { drawBootPrint, soilInks } from "./footsteps";
import { arc, blob, inkLine, wash, type Pt } from "./ink";
import { drawLantern } from "./lantern";
import type { FieldPalette } from "./palette";
import { drawThermometer } from "./thermometer";

/*
 * Each tool as a small drawing for the tool tray, the action log and the
 * margin: the pebble, the weathervane, the lantern, the thermometer and the
 * rootle's footsteps. `size` is about the height of the drawing.
 */

export function drawToolIcon(ctx: CanvasRenderingContext2D, tool: ToolId, at: Pt, size: number, palette: FieldPalette, u: number, time = 0) {
  switch (tool) {
    case "pebble": {
      const shape = blob(at.x, at.y, size * 0.36, size * 0.26, 851, 0.14, 20);
      wash(ctx, shape, palette.stone, { alpha: 0.95, bleed: 0.5 * u, seed: 852, coats: 2, rim: 0.4 });
      inkLine(ctx, shape, { color: palette.ink, width: 1.5 * u, wobble: 0.3, seed: 853 });
      inkLine(ctx, arc(at.x - size * 0.1, at.y - size * 0.07, size * 0.12, size * 0.07, Math.PI * 1.1, Math.PI * 1.6, 6), { color: "#ffffff", width: 1.3 * u, wobble: 0.1, seed: 854 });
      return;
    }
    case "vane": {
      const base = { x: at.x, y: at.y + size * 0.45 };
      const top = { x: at.x, y: at.y - size * 0.25 };
      inkLine(ctx, [base, top], { color: palette.ink, width: 1.8 * u, wobble: 0.3, seed: 855 });
      const head = [{ x: top.x + size * 0.42, y: top.y }, { x: top.x + size * 0.24, y: top.y - size * 0.1 }, { x: top.x + size * 0.24, y: top.y + size * 0.1 }];
      wash(ctx, head, palette.night ? "#ffd66b" : "#b98a2c", { alpha: 0.95, bleed: 0.3 * u, seed: 856, coats: 1, rim: 0.4 });
      inkLine(ctx, [{ x: top.x - size * 0.4, y: top.y }, { x: top.x + size * 0.3, y: top.y }], { color: palette.ink, width: 2.2 * u, wobble: 0.3, seed: 857 });
      inkLine(ctx, [...head, head[0]], { color: palette.ink, width: 1.4 * u, wobble: 0.2, seed: 858 });
      const fin = [{ x: top.x - size * 0.4, y: top.y }, { x: top.x - size * 0.46, y: top.y - size * 0.18 }, { x: top.x - size * 0.24, y: top.y - size * 0.12 }, { x: top.x - size * 0.2, y: top.y }];
      wash(ctx, fin, palette.accent, { alpha: 0.8, bleed: 0.3 * u, seed: 859, coats: 1, rim: 0.3 });
      inkLine(ctx, fin, { color: palette.ink, width: 1.3 * u, wobble: 0.2, seed: 860 });
      return;
    }
    case "lantern":
      drawLantern(ctx, { x: at.x, y: at.y + size * 0.5 }, size * 0.8, palette, u, time, 1);
      return;
    case "thermometer":
      drawThermometer(ctx, { x: at.x, y: at.y + size * 0.48 }, size * 0.55, palette, u * 0.8, 0.6);
      return;
    case "steps": {
      const colour = soilInks(palette).print;
      drawBootPrint(ctx, { x: at.x - size * 0.06, y: at.y + size * 0.18 }, -Math.PI / 2 + 0.15, size * 0.56, colour, 0.95, true);
      drawBootPrint(ctx, { x: at.x + size * 0.06, y: at.y - size * 0.2 }, -Math.PI / 2 + 0.15, size * 0.56, colour, 0.95, false);
      return;
    }
    default:
      return;
  }
}
