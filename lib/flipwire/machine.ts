/*
 * One board in play: its lamps, the switch pressed last (the echo wiring
 * depends on it), the press count, an undo stack and the notebook's log.
 *
 * Every function returns a new machine; nothing is changed in place, so the
 * screens can keep the old one for animations and undo is a pop.
 */

import { type Circuit, flipsOf, type Layer, layerFor, startLamps } from "./circuit";

export type Press = {
  kind: "press";
  /** Counted from 1 in the order they happened, undone ones included. */
  number: number;
  switch: number;
  layer: Layer;
  /** Every lamp the press flipped, the pressed switch's own included. */
  flipped: number[];
  /** Lamps lit after the press, for the notebook's before-and-after row. */
  after: boolean[];
  before: boolean[];
  undone?: boolean;
};

export type Reset = { kind: "reset"; before: boolean[] };

type Step = { lamps: boolean[]; last: number | null; presses: number; logIndex: number };

export type Machine = {
  circuit: Circuit;
  lamps: boolean[];
  last: number | null;
  presses: number;
  /** What the notebook shows: every press and reset, in order. */
  log: (Press | Reset)[];
  undo: Step[];
};

export type ResetPolicy = {
  /** Classic keeps the count across a reset, as the 1970s program did; Light Boards start the count again. */
  keepCount: boolean;
};

export type UndoPolicy = {
  /** Hidden wiring: undo puts the lamps back but the press still counts (you learned from it). */
  refundPress: boolean;
};

export function startMachine(circuit: Circuit): Machine {
  return { circuit, lamps: startLamps(circuit), last: null, presses: 0, log: [], undo: [] };
}

export function press(m: Machine, pressed: number): Machine {
  const spec = m.circuit.switches[pressed];
  if (!spec || spec.ghost) return m;
  const layer = layerFor(m.circuit, pressed, m.last);
  const flipped = flipsOf(m.circuit, pressed, layer);
  const lamps = [...m.lamps];
  for (const lamp of flipped) lamps[lamp] = !lamps[lamp];
  const number = m.log.filter((e) => e.kind === "press").length + 1;
  const entry: Press = { kind: "press", number, switch: pressed, layer, flipped, before: m.lamps, after: lamps };
  return {
    ...m,
    lamps,
    last: pressed,
    presses: m.presses + 1,
    log: [...m.log, entry],
    undo: [...m.undo, { lamps: m.lamps, last: m.last, presses: m.presses, logIndex: m.log.length }],
  };
}

/** All lamps back to the start. The echo memory is cleared too: a fresh start is a fresh start. */
export function reset(m: Machine, policy: ResetPolicy): Machine {
  return {
    ...m,
    lamps: startLamps(m.circuit),
    last: null,
    presses: policy.keepCount ? m.presses : 0,
    log: [...m.log, { kind: "reset", before: m.lamps }],
    undo: [],
  };
}

export function undo(m: Machine, policy: UndoPolicy): Machine {
  const step = m.undo.at(-1);
  if (!step) return m;
  const log = m.log.map((e, i) => (i === step.logIndex && e.kind === "press" ? { ...e, undone: true } : e));
  return { ...m, lamps: step.lamps, last: step.last, presses: policy.refundPress ? step.presses : m.presses, log, undo: m.undo.slice(0, -1) };
}

export const canUndo = (m: Machine) => m.undo.length > 0;

export const pressesOf = (m: Machine) => m.log.filter((e): e is Press => e.kind === "press");
