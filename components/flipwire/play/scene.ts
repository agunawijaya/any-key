/*
 * From a machine (lib/flipwire/machine.ts) and the moments its log entries
 * happened, the BoardScene a style draws: when each lamp last changed, which
 * wires are proven and since when, which ghosts have been caught.
 */

import { type Circuit, isSolved } from "@/lib/flipwire/circuit";
import type { Machine } from "@/lib/flipwire/machine";
import type { BoardScene, PencilMark, ProvenWire } from "../styles/style";

export type AutoMark = "off" | "proven" | "suggest";

export type SceneExtras = {
  title: string;
  subtitle: string;
  target: number;
  targetLabel: string;
  pencil?: { from: number; to: number }[];
  autoMark: AutoMark;
  cursor?: number;
  solvedAt?: number;
  drafting?: BoardScene["drafting"];
  /** Wires proven on an earlier visit: drawn from the start, already revealed. */
  known?: { from: number; to: number; layer: "main" | "echo" }[];
  /** A hint: the switch to press next. Shown instead of the notebook's suggestions. */
  hint?: number;
};

const NEVER = -1e12;

/** Each main and echo wire a press has shown, once, at the moment it was first shown. */
export function provenWires(m: Machine, times: readonly number[]): ProvenWire[] {
  const seen = new Map<string, ProvenWire>();
  m.log.forEach((entry, k) => {
    if (entry.kind !== "press") return;
    for (const to of entry.flipped) {
      if (to === entry.switch) continue;
      const key = `${entry.layer}:${entry.switch}>${to}`;
      if (!seen.has(key)) seen.set(key, { from: entry.switch, to, layer: entry.layer, at: times[k] ?? 0 });
    }
  });
  return [...seen.values()];
}

/** The switches whose wiring of a layer is fully known: pressed at least once that way. */
export function knownWiring(m: Machine): Map<string, number[]> {
  const known = new Map<string, number[]>();
  for (const entry of m.log) if (entry.kind === "press") known.set(`${entry.layer}:${entry.switch}`, entry.flipped.filter((l) => l !== entry.switch));
  return known;
}

export function judgePencil(m: Machine, marks: readonly { from: number; to: number }[]): PencilMark[] {
  const known = knownWiring(m);
  return marks.map(({ from, to }) => {
    const main = known.get(`main:${from}`);
    return { from, to, verdict: main && !main.includes(to) ? "wrong" : "open" };
  });
}

export function ghostsCaught(c: Circuit, m: Machine, times: readonly number[]): Map<number, number> {
  const found = new Map<number, number>();
  m.log.forEach((entry, k) => {
    if (entry.kind !== "press") return;
    for (const lamp of entry.flipped) if (c.switches[lamp].ghost && !found.has(lamp)) found.set(lamp, times[k] ?? 0);
  });
  return found;
}

export function sceneOf(m: Machine, times: readonly number[], extras: SceneExtras): BoardScene {
  const c = m.circuit;
  const changedAt = c.switches.map(() => NEVER);
  m.log.forEach((entry, k) => {
    const at = times[k] ?? 0;
    if (entry.kind === "press") {
      if (!entry.undone) for (const lamp of entry.flipped) changedAt[lamp] = at;
    } else {
      entry.before.forEach((lit, lamp) => lit !== m.lamps[lamp] && (changedAt[lamp] = at));
    }
  });
  // Shown wiring is drawn from the start; hidden wiring once a press proves it (unless the player draws their own).
  const shown: ProvenWire[] = [
    ...c.links.filter((l) => l.shown).map((l) => ({ from: l.from, to: l.to, layer: l.layer, at: NEVER, shown: true })),
    ...(extras.known ?? []).map((l) => ({ from: l.from, to: l.to, layer: l.layer, at: NEVER })),
  ];
  const proven = [...shown, ...(extras.autoMark === "off" ? [] : provenWires(m, times).filter((w) => !shown.some((s) => s.from === w.from && s.to === w.to && s.layer === w.layer)))];
  // A pencil mark that has been proven right becomes a wire, so stop drawing it.
  const pencil = judgePencil(m, extras.pencil ?? []).filter((mark) => !proven.some((w) => w.layer === "main" && w.from === mark.from && w.to === mark.to));
  const lastIndex = m.log.findLastIndex((e) => e.kind === "press");
  const last = lastIndex >= 0 ? m.log[lastIndex] : undefined;
  const known = knownWiring(m);
  const ghostsFound = ghostsCaught(c, m, times);
  // A ghost caught on an earlier visit is already on the panel.
  for (const w of extras.known ?? []) if (c.switches[w.to].ghost && !ghostsFound.has(w.to)) ghostsFound.set(w.to, NEVER);
  return {
    circuit: c,
    lamps: m.lamps,
    changedAt,
    proven,
    pencil,
    drafting: extras.drafting,
    ghostsFound,
    lastPress: last && last.kind === "press" ? { switch: last.switch, layer: last.layer, at: times[lastIndex] ?? 0 } : undefined,
    solvedAt: extras.solvedAt ?? (isSolved(c, m.lamps) ? (times[m.log.length - 1] ?? 0) : undefined),
    cursor: extras.cursor,
    suggested:
      extras.hint !== undefined
        ? [extras.hint]
        : extras.autoMark === "suggest" && c.links.some((l) => !l.shown)
          ? c.switches.flatMap((s, i) => (!s.ghost && !known.has(`main:${i}`) ? [i] : []))
          : undefined,
    presses: m.presses,
    target: extras.target,
    targetLabel: extras.targetLabel,
    title: extras.title,
    subtitle: extras.subtitle,
  };
}
