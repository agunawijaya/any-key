import type { Battle } from "@/lib/hold-the-hill/battle";
import { FONT_8x8 } from "./cgaFont";

/*
 * The 1982 screen: a CGA card in its 320 by 200 four-colour mode, palette
 * 1. Colour 0 is the background (black, or blue if the player asked for
 * colour at the start), 1 cyan for the hill, 2 magenta for a direct hit, 3
 * white for the guns, the shell and the text. Forty columns of 8 by 8
 * text share the screen with the picture, the way BASIC's LOCATE put them
 * there. The labels are ours; where they sit is the program's.
 */

export const CGA_WIDTH = 320;
export const CGA_HEIGHT = 200;

const CYAN = "#55ffff";
const MAGENTA = "#ff55ff";
const WHITE = "#ffffff";
const BLACK = "#000000";
const BLUE = "#0000aa";

export type CgaFrame = {
  battle: Battle;
  background: "black" | "blue";
  /** Where the shell is drawn: one dot, as the program rubbed out each step before plotting the next. */
  track: { x: number; y: number }[];
  /** Where a direct hit went up, if one has. */
  hit: { x: number; y: number } | null;
  /** What the player has typed at the prompt, and whether the cursor shows just now. */
  typing: string;
  cursor: boolean;
  /** A line of text the program is showing at the top in place of the labels, e.g. at the end of a battle. */
  banner: [string, string] | null;
  /** While a shell is in the air the program is busy drawing it, and asks nothing. */
  flying: boolean;
};

/** Before the first battle: the program's questions, as lines of text on the empty screen. */
export type CgaPrelude = { prelude: string[]; background: "black" | "blue" };

/** Paints a frame into a 320 by 200 canvas context, pixel for pixel. */
export function paintCga(ctx: CanvasRenderingContext2D, frame: CgaFrame | CgaPrelude) {
  if ("prelude" in frame) {
    const paper = frame.background === "blue" ? BLUE : BLACK;
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, CGA_WIDTH, CGA_HEIGHT);
    frame.prelude.forEach((line, i) => text(ctx, 3 + i, 3, line, paper));
    return;
  }
  const { battle } = frame;
  const heights = battle.field.heights;
  const [left, right] = battle.field.bases;
  ctx.fillStyle = frame.background === "blue" ? BLUE : BLACK;
  ctx.fillRect(0, 0, CGA_WIDTH, CGA_HEIGHT);

  // The hill, solid cyan from its outline down, column by column.
  ctx.fillStyle = CYAN;
  for (let x = 0; x < CGA_WIDTH; x++) {
    const top = 200 - heights[Math.max(1, x)];
    ctx.fillRect(x, Math.round(top), 1, CGA_HEIGHT - Math.round(top));
  }

  // The two guns: five-pixel white squares sitting on the surface.
  ctx.fillStyle = WHITE;
  for (const base of [left, right]) ctx.fillRect(base - 2, Math.round(200 - heights[base]) - 2, 5, 5);

  for (const p of frame.track) {
    const y = Math.round(200 - p.y);
    if (y >= 0 && y < CGA_HEIGHT) ctx.fillRect(Math.round(p.x), y, 1, 1);
  }

  if (frame.hit) paintHitBurst(ctx, frame.hit.x, Math.round(200 - frame.hit.y));

  const paper = frame.background === "blue" ? BLUE : BLACK;
  if (frame.banner) {
    text(ctx, 1, 1, frame.banner[0], paper);
    text(ctx, 2, 1, frame.banner[1] + (frame.cursor ? "_" : ""), paper);
    return;
  }
  paintStatus(ctx, frame, paper);
}

/** The status rows across the top: each side's last aim and strength, the wind and its arrow, and the prompt. */
function paintStatus(ctx: CanvasRenderingContext2D, frame: CgaFrame, paper: string) {
  const { battle } = frame;
  const say = (row: number, column: number, value: string) => text(ctx, row, column, value, paper);
  say(1, 2, "ELEV,VEL    MEN");
  say(1, 25, "ELEV,VEL    MEN");
  say(2, 14, pad(battle.men[0], 3));
  say(2, 37, pad(battle.men[1], 3));
  say(1, 19, "WIND");
  say(2, 18, `${pad(Math.abs(battle.wind), 2)} mph`);
  say(3, 20, battle.wind < 1 ? "\u2190" : "\u2192");
  // Each side's last aim stays where it was printed; the side about to fire shows its own (noughts before its first shot), with the prompt under it.
  const columns = [4, 27];
  for (const side of [0, 1] as const) {
    const last = battle.lastAim[side];
    if (last || side === battle.turn) say(2, columns[side], `${pad(last?.angle ?? 0, 3)},${pad(last?.speed ?? 0, 3)}`);
  }
  if (!battle.outcome && !frame.flying) say(3, columns[battle.turn] - 1, `? ${frame.typing}${frame.cursor ? "_" : ""}`);
}

/** The program's numbers in a field of `width` characters, right-aligned like PRINT USING. */
function pad(value: number, width: number) {
  const s = String(Math.trunc(value));
  return s.length >= width ? s : " ".repeat(width - s.length) + s;
}

/**
 * A direct hit: a magenta crown rising from the gun, a point at the bottom
 * where the gun stood and a saw-toothed top, the way the program drew it
 * with a few pen moves and a flood fill.
 */
function paintHitBurst(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = MAGENTA;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 15, y - 15);
  for (let tooth = 0; tooth < 8; tooth++) {
    ctx.lineTo(x - 13 + tooth * 4, y - 17);
    ctx.lineTo(x - 11 + tooth * 4, y - 15);
  }
  ctx.lineTo(x + 1, y + 1);
  ctx.closePath();
  ctx.fill();
}

/** Text at a BASIC row and column (both counted from 1): white, each character clearing its cell to the background first. */
export function text(ctx: CanvasRenderingContext2D, row: number, column: number, value: string, paper: string) {
  for (let i = 0; i < value.length; i++) {
    const glyph = FONT_8x8[value.charCodeAt(i)] ?? FONT_8x8[63];
    const px = (column - 1 + i) * 8;
    const py = (row - 1) * 8;
    if (px >= CGA_WIDTH) break;
    ctx.fillStyle = paper;
    ctx.fillRect(px, py, 8, 8);
    ctx.fillStyle = WHITE;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (glyph[r] & (0x80 >> c)) ctx.fillRect(px + c, py + r, 1, 1);
  }
}
