/*
 * Hidden wiring for the modern modes: Classic Wiring and the Daily.
 *
 * Ten switches in a row and one ghost at the end. Each switch has one secret
 * partner (main wiring) and a second one used when it is pressed twice in a
 * row (echo wiring). Unlike the 1970s formula, nobody is wired to itself, the
 * tenth switch can be a partner like any other, and every board is checked
 * solvable with its par worked out before it is shown.
 */

import { createRng, type Rng } from "@/lib/kit/rng";
import type { Circuit, Link, SwitchSpec } from "./circuit";
import { par } from "./solver";

export const CLASSIC_SWITCHES = 10;
export const GHOST = CLASSIC_SWITCHES;
/** The 1970s standard: twelve presses or fewer earned the praise. */
export const CLASSIC_STANDARD = 12;

export type WiringTuning = {
  /** How many switches lead to the ghost on the main wiring. */
  ghostLinks: [number, number];
  /** Shortest solutions allowed, both ends included. */
  par: [number, number];
};

export const CLASSIC_TUNING: WiringTuning = { ghostLinks: [1, 2], par: [4, 7] };

export function classicRow(): SwitchSpec[] {
  const row: SwitchSpec[] = Array.from({ length: CLASSIC_SWITCHES }, (_, i) => ({ x: i, y: 0, label: String(i + 1) }));
  row.push({ x: CLASSIC_SWITCHES, y: 0, label: "11", ghost: true });
  return row;
}

function drawWiring(rng: Rng, tuning: WiringTuning): Link[] {
  const ghostCount = rng.int(tuning.ghostLinks[0], tuning.ghostLinks[1]);
  const toGhost = new Set(rng.shuffle([...Array(CLASSIC_SWITCHES).keys()]).slice(0, ghostCount));
  const links: Link[] = [];
  for (let from = 0; from < CLASSIC_SWITCHES; from++) {
    const others = [...Array(CLASSIC_SWITCHES).keys()].filter((to) => to !== from);
    const main = toGhost.has(from) ? GHOST : rng.pick(others);
    // The echo partner is never the main one, so a repeat press always shows something new.
    const echo = rng.pick([...others, GHOST].filter((to) => to !== main));
    links.push({ from, to: main, layer: "main", shown: false }, { from, to: echo, layer: "echo", shown: false });
  }
  return links;
}

/** A solvable board for `seed`, its par inside the tuning. Draws again (on the same stream) until one fits. */
export function classicCircuit(seed: string, tuning: WiringTuning = CLASSIC_TUNING): Circuit & { par: number } {
  const rng = createRng(`flipwire/classic/${seed}`);
  for (let attempt = 0; ; attempt++) {
    const circuit: Circuit = { id: `classic-${seed}`, name: "Classic Wiring", shape: "row", switches: classicRow(), links: drawWiring(rng, tuning), start: [] };
    const best = par(circuit);
    // The echo is a secret shortcut, never a requirement: the board must also be solvable without it.
    const withoutEcho = par({ ...circuit, links: circuit.links.filter((l) => l.layer === "main") });
    if (best !== null && withoutEcho !== null && best >= tuning.par[0] && best <= tuning.par[1]) return { ...circuit, par: best };
    if (attempt > 500) throw new Error(`no board fits the tuning for seed ${seed}`);
  }
}
