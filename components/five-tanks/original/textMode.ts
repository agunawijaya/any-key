import { FONT_8x8 } from "@/components/hold-the-hill/scene/cgaFont";

/*
 * A CGA text screen, 80 columns by 25 rows of 8-by-8 characters (or 40
 * columns, each character twice as wide), painted into a 640 by 200 canvas
 * that the page stretches to the monitor's 4:3. The letters come from the
 * dot-matrix face drawn for Hold the Hill; the few characters this program
 * needs beyond it are drawn here: the two tanks Θ and Φ, the shots * and °,
 * the flash ◘, the solid block of the border and the light shade.
 */

export const TEXT_W = 640;
export const TEXT_H = 200;

/** The sixteen text colours this screen uses, by their BASIC numbers. */
export const CGA_COLOURS: Record<number, string> = { 0: "#000000", 1: "#0000aa", 3: "#00aaaa", 7: "#aaaaaa", 15: "#ffffff" };

const EXTRA: Record<string, string> = {
  "\u0398": ".###./#...#/#...#/#####/#...#/#...#/.###.",
  "\u03a6": "..#../.###./#.#.#/#.#.#/#.#.#/.###./..#..",
  "*": "...../..#../#.#.#/.###./#.#.#/..#../.....",
  "\u00b0": ".##../#..#./#..#./.##../...../...../.....",
  "!": "..#../..#../..#../..#../..#../...../..#..",
  "'": "..#../..#../.#.../...../...../...../.....",
};

const extraBits: Record<number, number[]> = Object.fromEntries(
  Object.entries(EXTRA).map(([char, rows]) => {
    const bits = rows.split("/").map((row) => [...row].reduce((acc, dot, i) => (dot === "#" ? acc | (0x40 >> i) : acc), 0));
    while (bits.length < 8) bits.push(0);
    return [char.charCodeAt(0), bits];
  }),
);

export const BLOCK = "\u2588";
export const SHADE = "\u2591";
export const FLASH = "\u25d8";

export type Cell = { ch: string; fg: number; bg: number; blink?: boolean };

export class TextScreen {
  readonly columns: 40 | 80;
  private cells: Cell[];

  constructor(columns: 40 | 80) {
    this.columns = columns;
    this.cells = Array.from({ length: columns * 25 }, () => ({ ch: " ", fg: 7, bg: 0 }));
  }

  /** PRINT at a BASIC row and column, both counted from 1. */
  print(row: number, column: number, text: string, fg = 7, bg = 0, blink = false) {
    for (let i = 0; i < text.length; i++) {
      const col = column - 1 + i;
      if (col < 0 || col >= this.columns || row < 1 || row > 25) continue;
      this.cells[(row - 1) * this.columns + col] = { ch: text[i], fg, bg, blink };
    }
  }

  /** A line of text centred on a row. */
  centre(row: number, text: string, fg = 7, bg = 0, blink = false) {
    this.print(row, Math.floor((this.columns - text.length) / 2) + 1, text, fg, bg, blink);
  }

  paint(ctx: CanvasRenderingContext2D, blinkOn: boolean) {
    const cellW = TEXT_W / this.columns;
    ctx.fillStyle = CGA_COLOURS[0];
    ctx.fillRect(0, 0, TEXT_W, TEXT_H);
    this.cells.forEach((cell, index) => {
      const x = (index % this.columns) * cellW;
      const y = Math.floor(index / this.columns) * 8;
      if (cell.bg) {
        ctx.fillStyle = CGA_COLOURS[cell.bg] ?? CGA_COLOURS[7];
        ctx.fillRect(x, y, cellW, 8);
      }
      if (cell.blink && !blinkOn) return;
      ctx.fillStyle = CGA_COLOURS[cell.fg] ?? CGA_COLOURS[7];
      if (cell.ch === BLOCK) {
        ctx.fillRect(x, y, cellW, 8);
        return;
      }
      if (cell.ch === SHADE) {
        for (let r = 0; r < 8; r++) for (let c = r % 2; c < 8; c += 4) ctx.fillRect(x + (c * cellW) / 8, y + r, cellW / 8, 1);
        return;
      }
      if (cell.ch === FLASH) {
        // The PC's inverse bullet: a solid cell with a round hole in it.
        ctx.fillRect(x, y, cellW, 8);
        ctx.fillStyle = CGA_COLOURS[cell.bg] ?? "#000";
        ctx.beginPath();
        ctx.arc(x + cellW / 2, y + 4, cellW / 4, 0, Math.PI * 2);
        ctx.fill();
        return;
      }
      if (cell.ch === " ") return;
      const glyph = extraBits[cell.ch.charCodeAt(0)] ?? FONT_8x8[cell.ch.charCodeAt(0)] ?? FONT_8x8[63];
      const dot = cellW / 8;
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (glyph[r] & (0x80 >> c)) ctx.fillRect(x + c * dot, y + r, dot, 1);
    });
  }
}
