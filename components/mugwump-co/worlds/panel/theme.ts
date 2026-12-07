import type { CreatureId, ToolId } from "@/lib/mugwump-co/creature";
import type { WorldFonts } from "../../fonts";
import { rgba, type Pt } from "../fieldGuide/ink";
import { readable } from "../shared/tag";
import type { ProbeMark, Scene } from "../world";

/*
 * The notes panel that the newer worlds hang beside the map: the same
 * information as the Field Guide's margin, set on a card in the world's own
 * type and colours. A world describes its card with a `PanelTheme`; the
 * panel module does the rest.
 */

export type PanelTheme = {
  night: boolean;
  fonts: WorldFonts;
  /** The card's colour under the lettering, so coloured words can be kept readable on it. */
  paper: string;
  text: string;
  soft: string;
  accent: string;
  /** Hairlines between rows. */
  rule: string;
  /** A halo behind the lettering, or null for none. */
  halo: string | null;
  /** One colour per mugwump, as its ripple or pulse is drawn on the map. */
  rings: string[];
  /** A creature's colour on a safari's shared map. */
  inkOf(creature: CreatureId): string;
  /** A tool, about `size` tall, centred on `at`. */
  icon(ctx: CanvasRenderingContext2D, tool: ToolId, at: Pt, size: number, time: number): void;
  /** A creature standing (or surfacing) on `at`, about 100 × `scale` tall. */
  portrait(ctx: CanvasRenderingContext2D, creature: CreatureId, at: Pt, scale: number, time: number, lit: number): void;
  /** One try in the pouch: full, or spent. */
  token(ctx: CanvasRenderingContext2D, at: Pt, size: number, spent: boolean, index: number): void;
  /** How long each tool's effect plays, so the notes wait for it before they speak. */
  settle(tool: ToolId): number;
  /** While the vane still turns: "spinning…", "settling…", or null once it has a heading. */
  vaneWhile(scene: Scene, probe: ProbeMark): string | null;
};

export type Writing = {
  font?: "title" | "body";
  size: number;
  weight?: number;
  italic?: boolean;
  colour?: string;
  align?: CanvasTextAlign;
  /** Wrap to this width. */
  width?: number;
  lineHeight?: number;
  /** Letter spacing in em, for small capitals. */
  tracking?: number;
  caps?: boolean;
  alpha?: number;
};

/** Writes text on the card; returns the y under the last line. `u` is the page unit. */
export function say(ctx: CanvasRenderingContext2D, theme: PanelTheme, u: number, text: string, x: number, y: number, w: Writing): number {
  const size = w.size * u;
  const family = w.font === "title" ? theme.fonts.title : theme.fonts.body;
  ctx.save();
  ctx.font = `${w.italic ? "italic " : ""}${w.weight ?? 500} ${Math.round(size)}px ${family}`;
  ctx.fillStyle = w.colour ? readable(w.colour, theme.paper) : theme.text;
  ctx.textAlign = w.align ?? "left";
  ctx.textBaseline = "alphabetic";
  if (w.alpha !== undefined) ctx.globalAlpha *= w.alpha;
  if (w.tracking) ctx.letterSpacing = `${(w.tracking * size).toFixed(1)}px`;
  // A halo by night, on the big lettering only: blurred shadows cost dearly without a graphics card.
  if (theme.halo && w.size >= 40) {
    ctx.shadowColor = rgba(theme.halo, 0.6);
    ctx.shadowBlur = 8 * u;
  }
  const shown = w.caps ? text.toUpperCase() : text;
  const lineHeight = size * (w.lineHeight ?? 1.25);
  const lines = w.width ? wrapLines(ctx, shown, w.width) : [shown];
  lines.forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  ctx.restore();
  return y + lines.length * lineHeight;
}

/** How many lines text takes at a width, in the given writing. */
export function lineCount(ctx: CanvasRenderingContext2D, theme: PanelTheme, u: number, text: string, w: Writing & { width: number }): number {
  ctx.save();
  ctx.font = `${w.italic ? "italic " : ""}${w.weight ?? 500} ${Math.round(w.size * u)}px ${w.font === "title" ? theme.fonts.title : theme.fonts.body}`;
  const n = wrapLines(ctx, text, w.width).length;
  ctx.restore();
  return n;
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  for (const paragraph of text.split("\n")) {
    let line = "";
    for (const word of paragraph.split(" ")) {
      const next = line ? `${line} ${word}` : word;
      if (ctx.measureText(next).width > width && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    lines.push(line);
  }
  return lines;
}

/** A hairline across the card. */
export function hairline(ctx: CanvasRenderingContext2D, theme: PanelTheme, x: number, y: number, width: number, u: number, alpha = 1) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = theme.rule;
  ctx.fillRect(x, y, width, Math.max(1, 1.2 * u));
  ctx.restore();
}

/** A rounded rectangle path. */
export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

/** A dot of a mugwump's colour: its key in the notes. */
export function keyDot(ctx: CanvasRenderingContext2D, theme: PanelTheme, at: Pt, colour: string, u: number) {
  ctx.save();
  if (theme.night) {
    ctx.shadowColor = rgba(colour, 0.9);
    ctx.shadowBlur = 10 * u;
  }
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3.2 * u;
  ctx.beginPath();
  ctx.arc(at.x, at.y, 9.5 * u, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = rgba(colour, 0.35);
  ctx.fill();
  ctx.restore();
}

/** A tick, drawn with a round cap. */
export function tickMark(ctx: CanvasRenderingContext2D, at: Pt, colour: string, u: number) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 3.4 * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(at.x - 9 * u, at.y);
  ctx.lineTo(at.x - 2 * u, at.y + 7 * u);
  ctx.lineTo(at.x + 12 * u, at.y - 10 * u);
  ctx.stroke();
  ctx.restore();
}
