import { digitsOf, endGap, FOUR_DIGIT_TOTALS, leadingZeros, trickSteps, written, type Always1089Given, type FourDigitKind } from "@/lib/great-remainder/always-1089";
import { ChalkColumns, ChalkLine, NineTable, type BoardRow } from "../../art/Blackboard";
import type { Inks } from "../../art/inks";
import { FONT_STACKS } from "../../fonts";

/*
 * What Always 1089 writes on the blackboard, step by step: the subtraction
 * with its middle column cancelling, the nine possible differences, the
 * addition with its carries, the 099 trap, the matching ends, the four-digit
 * rule, and an apprentice's working. Everything is in the board's own units,
 * centred on the board.
 */

export const BOARD_AT = { x: 850, y: 580, scale: 0.88 };

/** A number as one chalk cell per digit, its leading zeros faint. */
function digitRow(n: number, width: number, extra: Partial<BoardRow> = {}): BoardRow {
  const zeros = leadingZeros(n, width);
  const cellTones = Object.fromEntries(Array.from({ length: zeros }, (_, i) => [i, "faint" as const]));
  return { cells: written(n, width).split(""), cellTones: { ...cellTones, ...extra.cellTones }, ...extra };
}

/** The subtraction, column by column: the tens cancel, the hundreds give the gap, the ones take it back. */
export function SubtractionBoard({ inks, start }: { inks: Inks; start: number }) {
  const steps = trickSteps(start, 3);
  const [h1, , o1] = digitsOf(steps.larger, 3);
  const gap = h1 - o1;
  return (
    <g>
      <ChalkColumns
        inks={inks}
        x={-300}
        y={-120}
        columns={3}
        headings={["hundreds", "tens", "ones"]}
        cell={116}
        size={66}
        bands={[{ column: 1, tone: "faint" }]}
        rows={[
          digitRow(steps.larger, 3),
          digitRow(steps.smaller, 3, { sign: "−", rule: true }),
          { cells: [`+${gap}`, "0", `−${gap}`], cellTones: { 0: "gold", 1: "faint", 2: "red" }, note: `${gap} hundreds take ${gap}` },
          digitRow(steps.difference, 3, { tone: "gold", note: `= ${gap} × 99` }),
        ]}
      />
    </g>
  );
}

/** The nine differences there can be, with the player's own picked out. */
export function NineBoard({ inks, start, show }: { inks: Inks; start: number; show: { middle: number; pairs: number } }) {
  return (
    <g>
      <NineTable inks={inks} x={-300} y={-195} gap={endGap(start) || null} show={show} />
      <ChalkLine inks={inks} x={0} y={160} text="9 in the middle, every time" tone="gold" />
      <ChalkLine inks={inks} x={0} y={210} text="top and bottom always add up to 9" tone="red" size={34} />
    </g>
  );
}

/** The difference added to its reverse: 9 in the ones, 18 in the tens, 10 in the hundreds. */
export function AdditionBoard({ inks, start }: { inks: Inks; start: number }) {
  const steps = trickSteps(start, 3);
  const [h, , o] = digitsOf(steps.difference, 3);
  return (
    <g>
      <ChalkColumns
        inks={inks}
        x={-360}
        y={-110}
        columns={4}
        cell={92}
        bands={[
          { column: 1, tone: "gold" },
          { column: 3, tone: "gold" },
          { column: 2, tone: "red" },
        ]}
        carries={[
          { row: 0, column: 1, text: "1" },
          { row: 0, column: 0, text: "1" },
        ]}
        rows={[digitRow(steps.difference, 3), digitRow(steps.differenceMirror, 3, { sign: "+", rule: true }), { cells: String(steps.total).split(""), tone: "gold" }]}
      />
      <ChalkLine inks={inks} x={20} y={-130} anchor="start" text={`ones: ${o} + ${h} = 9`} />
      <ChalkLine inks={inks} x={20} y={-70} anchor="start" text="tens: 9 + 9 = 18" tone="red" />
      <ChalkLine inks={inks} x={20} y={-10} anchor="start" text={`hundreds: ${h} + ${o} + 1 = 10`} />
      <ChalkLine inks={inks} x={0} y={190} text="the same for every difference" tone="gold" />
    </g>
  );
}

/** The 99 case done two ways: with its zero kept, and with it dropped. */
export function ZeroBoard({ inks }: { inks: Inks }) {
  return (
    <g>
      <ChalkLine inks={inks} x={-205} y={-200} text="keep the zero" tone="gold" />
      <ChalkColumns inks={inks} x={-380} y={-120} columns={4} cell={76} size={54} rows={[digitRow(99, 4, { cellTones: { 0: "faint" } }), digitRow(990, 4, { sign: "+", rule: true, cellTones: { 0: "faint" } }), { cells: ["1", "0", "8", "9"], tone: "gold" }]} />
      <ChalkLine inks={inks} x={205} y={-200} text="drop it" tone="red" />
      <ChalkColumns inks={inks} x={50} y={-120} columns={4} cell={76} size={54} rows={[{ cells: ["9", "9"] }, { cells: ["9", "9"], sign: "+", rule: true }, { cells: ["1", "9", "8"], tone: "red", struck: true }]} />
      <ChalkLine inks={inks} x={0} y={170} text="099 backwards is 990, not 99" />
    </g>
  );
}

/** A number whose ends match: the subtraction leaves nothing. */
export function MatchBoard({ inks, start = 353 }: { inks: Inks; start?: number }) {
  return (
    <g>
      <ChalkColumns inks={inks} x={-200} y={-110} columns={3} cell={100} rows={[digitRow(start, 3), digitRow(start, 3, { sign: "−", rule: true }), { cells: ["0", "0", "0"], tone: "faint" }]} />
      <ChalkLine inks={inks} x={0} y={140} text="the same both ways round" />
      <ChalkLine inks={inks} x={0} y={185} text="so nothing is left to reverse" tone="red" />
    </g>
  );
}

/** The four-digit rule: compare the outer pair, then the inner pair. */
export const FOUR_DIGIT_RULES: { kind: FourDigitKind; words: string; short: string }[] = [
  { kind: "same-way", words: "both pairs lean the same way", short: "same way" },
  { kind: "inner-equal", words: "the inner pair is equal", short: "inner equal" },
  { kind: "other-way", words: "the pairs lean opposite ways", short: "opposite ways" },
  { kind: "outer-equal", words: "the outer pair is equal", short: "outer equal" },
  { kind: "mirror", words: "both pairs are equal", short: "both equal" },
];

export function FourBoard({ inks }: { inks: Inks }) {
  return (
    <g>
      <ChalkLine inks={inks} x={0} y={-200} text="outer pair, then inner pair" tone="gold" />
      {FOUR_DIGIT_RULES.map((rule, i) => (
        <g key={rule.kind}>
          <ChalkLine inks={inks} x={-340} y={-120 + i * 68} anchor="start" text={rule.words} size={34} />
          <text x={330} y={-120 + i * 68} textAnchor="end" dominantBaseline="central" fontFamily={FONT_STACKS.banner} fontSize={44} fill={inks.goldLight}>
            {FOUR_DIGIT_TOTALS[rule.kind]}
          </text>
        </g>
      ))}
    </g>
  );
}

/* ---------- The apprentice's board ---------- */

/** The rule for a question, in words: what the apprentice is allowed to peek at. `short` for the board. */
export function ruleLines(given: Always1089Given, short = false): string[] {
  if (given.ask === "difference") return short ? ["end gap × 99"] : ["the gap between the end digits", "times 99"];
  if (given.width === 2) return short ? ["same digits → 0", "otherwise → 99"] : ["digits the same: 0", "otherwise: 99"];
  if (given.width === 3) return short ? ["ends match → 0", "otherwise → 1089"] : ["first and last the same: 0", "otherwise: 1089, zeros kept"];
  return FOUR_DIGIT_RULES.map((r) => (short ? `${r.short} → ${FOUR_DIGIT_TOTALS[r.kind]}` : `${r.words}: ${FOUR_DIGIT_TOTALS[r.kind]}`));
}

/**
 * The audience's number, and once answered the whole working beneath it;
 * with a hint, the rule written to the side.
 */
export function WorkingBoard({ inks, given, solved, hint }: { inks: Inks; given: Always1089Given; solved: boolean; hint: boolean }) {
  const steps = trickSteps(given.start, given.width);
  const columns = given.width + 1;
  // With the hint on, a four-digit number shows its outer pair in gold and its inner pair in red.
  const pairs = hint && given.width === 4 ? { 1: "gold" as const, 2: "red" as const, 3: "red" as const, 4: "gold" as const } : {};
  const rows: BoardRow[] = solved
    ? [
        digitRow(steps.larger, given.width),
        digitRow(steps.smaller, given.width, { sign: "−", rule: true }),
        digitRow(steps.difference, given.width, { tone: given.ask === "difference" ? "gold" : "chalk" }),
        ...(given.ask === "total" ? [digitRow(steps.differenceMirror, given.width, { sign: "+", rule: true }), { cells: String(steps.total).split(""), tone: "gold" as const }] : []),
      ]
    : [digitRow(given.start, given.width, { tone: hint && given.width === 4 ? "chalk" : "gold", cellTones: pairs })];
  const left = hint && !solved ? -370 : -170 - columns * 30;
  const lines = ruleLines(given, true);
  return (
    <g>
      <ChalkColumns inks={inks} x={left} y={solved ? -170 : -60} columns={columns} cell={given.width === 4 ? 72 : 82} rowHeight={solved ? 70 : 74} size={solved ? 52 : 76} rows={rows} />
      {!solved && <ChalkLine inks={inks} x={left + (columns * (given.width === 4 ? 72 : 82)) / 2} y={70} text={given.ask === "difference" ? "the difference?" : "where does it end?"} size={30} />}
      {hint && !solved && lines.map((line, i) => <ChalkLine key={line} inks={inks} x={40} y={(lines.length > 2 ? -190 : -90) + i * (lines.length > 2 ? 76 : 90)} anchor="start" text={line} size={lines.length > 2 ? 34 : 40} tone={i === 0 ? "gold" : "chalk"} />)}
    </g>
  );
}
