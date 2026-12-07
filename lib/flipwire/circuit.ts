/*
 * A Flipwire board: switches somewhere on a panel, each with a lamp, and the
 * wires that decide what else a press flips.
 *
 * Three layers stay apart so later boards and styles plug in without
 * touching the engine:
 * - the board: where the switches sit, and which are ghosts (off the panel);
 * - the rule: the links. A "main" link flips its lamp on every press; an
 *   "echo" link only when the same switch is pressed twice in a row, in place
 *   of the main ones. A shown link is drawn from the start (Light Boards); a
 *   hidden one waits behind the glass until the player proves it;
 * - the style, in components/flipwire/styles, which only draws.
 *
 * Lamps are indexed like switches. The goal is every lamp on the panel lit;
 * ghost lamps can be in any state.
 */

export type Shape = "row" | "ring" | "grid" | "hex" | "free";

export type SwitchSpec = {
  /** Position in board units; styles scale the board to fit. */
  x: number;
  y: number;
  /** Engraved on the switch: "1".."10", or "A1"-style for grids. */
  label: string;
  /** Off the panel: its lamp never shows until the player catches it, and it has no lever. */
  ghost?: boolean;
};

export type Layer = "main" | "echo";

export type Link = { from: number; to: number; layer: Layer; shown: boolean };

export type Circuit = {
  id: string;
  name: string;
  shape: Shape;
  switches: SwitchSpec[];
  links: Link[];
  /** Lamps lit when the board starts. */
  start: number[];
};

export const switchCount = (c: Circuit) => c.switches.length;

export const panelSwitches = (c: Circuit) => c.switches.flatMap((s, i) => (s.ghost ? [] : [i]));

export const ghostSwitches = (c: Circuit) => c.switches.flatMap((s, i) => (s.ghost ? [i] : []));

export const hasEcho = (c: Circuit, from?: number) => c.links.some((l) => l.layer === "echo" && (from === undefined || l.from === from));

export const linksFrom = (c: Circuit, from: number, layer: Layer) => c.links.filter((l) => l.from === from && l.layer === layer);

/** Which wiring a press uses: the echo when the same switch was pressed just before and it has one. */
export const layerFor = (c: Circuit, pressed: number, last: number | null): Layer => (last === pressed && hasEcho(c, pressed) ? "echo" : "main");

/** The lamps one press flips: its own and the far end of each link of the layer in use. */
export function flipsOf(c: Circuit, pressed: number, layer: Layer): number[] {
  const flips = new Set<number>([pressed]);
  for (const link of linksFrom(c, pressed, layer)) {
    // Two links to one lamp flip it twice: it stays as it was.
    if (flips.has(link.to) && link.to !== pressed) flips.delete(link.to);
    else flips.add(link.to);
  }
  return [...flips].sort((a, b) => a - b);
}

export function startLamps(c: Circuit): boolean[] {
  const lamps = c.switches.map(() => false);
  for (const i of c.start) lamps[i] = true;
  return lamps;
}

export const isSolved = (c: Circuit, lamps: readonly boolean[]) => c.switches.every((s, i) => s.ghost || lamps[i]);

/** Checks the shape of a hand-made board; returns what is wrong, or nothing. */
export function problemsWith(c: Circuit): string[] {
  const problems: string[] = [];
  const n = c.switches.length;
  const ok = (i: number) => Number.isInteger(i) && i >= 0 && i < n;
  c.links.forEach((l, k) => {
    if (!ok(l.from) || !ok(l.to)) problems.push(`${c.id}: link ${k} points off the board`);
    else if (l.from === l.to) problems.push(`${c.id}: link ${k} wires switch ${l.from} to itself`);
    else if (c.switches[l.from].ghost) problems.push(`${c.id}: link ${k} starts at a ghost, which cannot be pressed`);
  });
  c.start.forEach((i) => ok(i) || problems.push(`${c.id}: start lamp ${i} is off the board`));
  if (new Set(c.switches.map((s) => s.label)).size !== n) problems.push(`${c.id}: two switches share a label`);
  return problems;
}
