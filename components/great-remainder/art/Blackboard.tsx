import { memo, type ReactNode } from "react";
import { FONT_STACKS } from "../fonts";
import type { Inks } from "./inks";

/*
 * Always 1089's Reveal is done in chalk: a big blackboard on a stand, where
 * numbers are written in columns (hundreds, tens, ones) so the reason for
 * the trick can be seen column by column. Chalk comes in four colours here:
 * white for working, gold for what matters, red for a slip, and a faint
 * white for the zeros a number keeps in front.
 */

export const BOARD = { w: 820, h: 540 };

export type ChalkTone = "chalk" | "gold" | "red" | "faint";

const toneInk = (inks: Inks, tone: ChalkTone) => (tone === "gold" ? inks.goldLight : tone === "red" ? inks.chalkRed : inks.chalk);

/** The board and its stand, centred on the board. Whatever is written goes in `children`, in the board's own units. */
export function Blackboard({ inks, x, y, scale = 1, children }: { inks: Inks; x: number; y: number; scale?: number; children?: ReactNode }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <BoardFrame inks={inks} />
      {children}
    </g>
  );
}

const BoardFrame = memo(function BoardFrame({ inks }: { inks: Inks }) {
  const { w, h } = BOARD;
  return (
    <g>
      {/* The stand's legs, behind the board. */}
      <path d={`M${-w / 2 + 90} ${h / 2 - 20}L${-w / 2 + 50} ${h / 2 + 170}M${w / 2 - 90} ${h / 2 - 20}L${w / 2 - 50} ${h / 2 + 170}`} stroke={inks.ink} strokeWidth={16} strokeLinecap="round" />
      <path d={`M${-w / 2 + 90} ${h / 2 - 20}L${-w / 2 + 50} ${h / 2 + 170}M${w / 2 - 90} ${h / 2 - 20}L${w / 2 - 50} ${h / 2 + 170}`} stroke={inks.floorLight} strokeWidth={8} strokeLinecap="round" />
      <rect x={-w / 2 + 12} y={-h / 2 + 14} width={w} height={h} rx={14} fill="#000000" opacity={0.28} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={14} fill={inks.floor} stroke={inks.ink} strokeWidth={6} />
      <rect x={-w / 2 + 10} y={-h / 2 + 10} width={w - 20} height={h - 20} rx={8} fill="none" stroke={inks.floorLight} strokeWidth={3} opacity={0.8} />
      <rect x={-w / 2 + 20} y={-h / 2 + 20} width={w - 40} height={h - 40} rx={6} fill={inks.slate} />
      {/* Old chalk, rubbed out but never quite gone. */}
      <path d={`M${-w / 2 + 60} ${-h / 2 + 90}q120 -30 240 6t220 -10M${-w / 2 + 110} ${h / 2 - 90}q140 24 300 -8t200 14`} stroke={inks.chalk} strokeWidth={26} strokeLinecap="round" fill="none" opacity={0.05} />
      {/* The chalk tray, with a stick of chalk and a gold one. */}
      <rect x={-w / 2 + 30} y={h / 2 - 8} width={w - 60} height={18} rx={4} fill={inks.floorLight} stroke={inks.ink} strokeWidth={4} />
      <rect x={-w / 2 + 120} y={h / 2 - 16} width={54} height={11} rx={5} fill={inks.chalk} stroke={inks.ink} strokeWidth={2.4} />
      <rect x={w / 2 - 200} y={h / 2 - 16} width={46} height={11} rx={5} fill={inks.goldLight} stroke={inks.ink} strokeWidth={2.4} />
    </g>
  );
});

/* ---------- Writing in columns ---------- */

export type BoardRow = {
  /** One character per column, right-aligned to the last column; null leaves a column empty. */
  cells: (string | null)[];
  sign?: "−" | "+" | "=" | "×";
  tone?: ChalkTone;
  /** Tones for single columns, by column index from the left, over the row's own. */
  cellTones?: Partial<Record<number, ChalkTone>>;
  /** A rule under the row. */
  rule?: boolean;
  /** Words or a sum to the right of the row. */
  note?: string;
  noteTone?: ChalkTone;
  /** Struck through, as a sum that went wrong. */
  struck?: boolean;
};

export type ColumnsProps = {
  inks: Inks;
  /** The left edge of the first column and the top row's middle, in the board's units. */
  x: number;
  y: number;
  columns: number;
  rows: BoardRow[];
  /** Headings over the columns ("H", "T", "O"). */
  headings?: string[];
  /** Small carried digits written above a row, by column: `{ row, column, text }`. */
  carries?: { row: number; column: number; text: string }[];
  /** Columns lit by a band of coloured chalk, top to bottom. */
  bands?: { column: number; tone: ChalkTone }[];
  cell?: number;
  rowHeight?: number;
  size?: number;
};

/** Rows of digits in columns, with signs, rules, carries and coloured bands. */
export function ChalkColumns({ inks, x, y, columns, rows, headings, carries = [], bands = [], cell = 76, rowHeight = 74, size = 60 }: ColumnsProps) {
  const left = x;
  const colX = (c: number) => left + (c + 0.5) * cell;
  const rowY = (r: number) => y + r * rowHeight;
  const bottom = rowY(rows.length - 1) + rowHeight * 0.5;
  const top = y - rowHeight * 0.55 - (headings ? 34 : 0);
  return (
    <g fontFamily={FONT_STACKS.banner}>
      {bands.map((b) => (
        <rect
          key={`band${b.column}`}
          x={colX(b.column) - cell * 0.44}
          y={top}
          width={cell * 0.88}
          height={bottom - top + 10}
          rx={12}
          fill={toneInk(inks, b.tone)}
          opacity={b.tone === "faint" ? 0.06 : 0.14}
          stroke={toneInk(inks, b.tone)}
          strokeWidth={2.4}
          strokeOpacity={0.55}
          strokeDasharray="6 6"
        />
      ))}
      {headings?.map((h, c) => (
        <text key={`h${c}`} x={colX(c)} y={y - rowHeight * 0.55 - 8} textAnchor="middle" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={24} fill={inks.chalk} opacity={0.7}>
          {h}
        </text>
      ))}
      {rows.map((row, r) => {
        const offset = columns - row.cells.length;
        const y0 = rowY(r);
        return (
          <g key={r}>
            {row.sign && (
              <text x={left - 26} y={y0} textAnchor="middle" dominantBaseline="central" fontSize={size * 0.8} fill={inks.chalk}>
                {row.sign}
              </text>
            )}
            {row.cells.map((text, i) =>
              text === null ? null : (
                <text
                  key={i}
                  x={colX(i + offset)}
                  y={y0}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={size}
                  fill={toneInk(inks, row.cellTones?.[i + offset] ?? row.tone ?? "chalk")}
                  opacity={(row.cellTones?.[i + offset] ?? row.tone) === "faint" ? 0.38 : 1}
                >
                  {text}
                </text>
              ),
            )}
            {row.struck && <path d={`M${colX(offset) - cell * 0.45} ${y0 + 6}L${colX(columns - 1) + cell * 0.45} ${y0 - 8}`} stroke={inks.chalkRed} strokeWidth={5} strokeLinecap="round" />}
            {row.rule && <path d={`M${left - 46} ${y0 + rowHeight * 0.5}H${colX(columns - 1) + cell * 0.5}`} stroke={inks.chalk} strokeWidth={4} strokeLinecap="round" opacity={0.9} />}
            {row.note && (
              <text x={colX(columns - 1) + cell * 0.5 + 30} y={y0} dominantBaseline="central" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={size * 0.62} fill={toneInk(inks, row.noteTone ?? "chalk")}>
                {row.note}
              </text>
            )}
          </g>
        );
      })}
      {carries.map((c) => (
        <text key={`c${c.row}${c.column}`} x={colX(c.column) - cell * 0.28} y={rowY(c.row) - rowHeight * 0.52} textAnchor="middle" dominantBaseline="central" fontSize={size * 0.42} fill={inks.goldLight}>
          {c.text}
        </text>
      ))}
    </g>
  );
}

/**
 * Every difference the trick can make, one column per gap between the end
 * digits (1 to 9): its hundreds, tens and ones top to bottom. The middle row
 * is all nines; each column's top and bottom add up to nine. `gap` picks out
 * the player's own column.
 */
export function NineTable({ inks, x, y, gap, show }: { inks: Inks; x: number; y: number; gap: number | null; show: { middle: number; pairs: number } }) {
  const cell = 70;
  const rowHeight = 66;
  const colX = (g: number) => x + (g - 0.5) * cell;
  return (
    <g fontFamily={FONT_STACKS.banner}>
      <text x={x - 20} y={y} textAnchor="end" dominantBaseline="central" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={24} fill={inks.chalk} opacity={0.75}>
        gap
      </text>
      {Array.from({ length: 9 }, (_, i) => {
        const g = i + 1;
        const mine = g === gap;
        const digits = [g - 1, 9, 10 - g];
        return (
          <g key={g}>
            {mine && <rect x={colX(g) - cell * 0.44} y={y - 30} width={cell * 0.88} height={rowHeight * 4 + 10} rx={12} fill={inks.goldLight} opacity={0.16} stroke={inks.goldLight} strokeWidth={3} />}
            <text x={colX(g)} y={y} textAnchor="middle" dominantBaseline="central" fontSize={28} fill={mine ? inks.goldLight : inks.chalk} opacity={mine ? 1 : 0.75}>
              {g}
            </text>
            {digits.map((d, row) => (
              <text
                key={row}
                x={colX(g)}
                y={y + (row + 1) * rowHeight}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={50}
                fill={row === 1 && show.middle > 0 ? inks.goldLight : inks.chalk}
                opacity={row === 0 && d === 0 ? 0.38 : 1}
              >
                {d}
              </text>
            ))}
            {show.pairs > 0 && (
              <g opacity={show.pairs}>
                <path d={`M${colX(g) + 24} ${y + rowHeight - 14}q16 ${rowHeight} 0 ${rowHeight * 2 + 28}`} stroke={inks.chalkRed} strokeWidth={3} fill="none" strokeLinecap="round" />
              </g>
            )}
          </g>
        );
      })}
      <path d={`M${x - 10} ${y + rowHeight * 0.5}H${colX(9) + cell * 0.5}`} stroke={inks.chalk} strokeWidth={3} opacity={0.6} />
      {show.middle > 0 && (
        <rect x={x - 8} y={y + rowHeight * 2 - 32} width={cell * 9 + 16} height={64} rx={14} fill="none" stroke={inks.goldLight} strokeWidth={4} opacity={show.middle} />
      )}
    </g>
  );
}

/** A line of chalk words on the board, centred on `x`. */
export function ChalkLine({ inks, x, y, text, size = 38, tone = "chalk", anchor = "middle" }: { inks: Inks; x: number; y: number; text: string; size?: number; tone?: ChalkTone; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} dominantBaseline="central" fontFamily={FONT_STACKS.print} fontStyle="italic" fontSize={size} fill={toneInk(inks, tone)} opacity={tone === "faint" ? 0.45 : 1}>
      {text}
    </text>
  );
}
