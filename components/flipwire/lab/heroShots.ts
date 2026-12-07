/*
 * The hero frames, each a real board played to a moment: on a Classic
 * board, two wires proven and a third melting through the frost, the ghost
 * switch caught and flickering into view, the panel solved and glowing; on
 * Hidden Circuits boards, the echo wiring revealed and a web lit on its solve.
 */

import { botMove } from "@/lib/flipwire/bot";
import { campaignBoardById } from "@/lib/flipwire/campaign";
import { type Circuit, isSolved, startLamps } from "@/lib/flipwire/circuit";
import { type Machine, press, startMachine } from "@/lib/flipwire/machine";
import { solve } from "@/lib/flipwire/solver";
import { CLASSIC_STANDARD, classicCircuit } from "@/lib/flipwire/wiring";
import { sceneOf } from "../play/scene";
import type { BoardScene } from "../styles/style";

export type HeroShot = {
  /** The scene, and the moment (ms) the shot is about; `?t=` adds to it. */
  build(): { scene: BoardScene; moment: number; machine: Machine; times: number[] };
};

const BOARD = classicCircuit("hero-5");
/** Presses are this far apart; the last lands at the shot's moment. */
const GAP = 1600;

function played(switches: number[], pencil: { from: number; to: number }[] = [], board: Circuit = BOARD, subtitle = "CLASSIC WIRING  ·  BOARD No. 4127", target = CLASSIC_STANDARD, targetLabel = "STANDARD") {
  let m = startMachine(board);
  const times: number[] = [];
  switches.forEach((s, k) => {
    m = press(m, s);
    times.push(k * GAP);
  });
  const moment = (switches.length - 1) * GAP;
  const scene = sceneOf(m, times, {
    title: "FLIPWIRE",
    subtitle,
    target,
    targetLabel,
    pencil,
    autoMark: "proven",
  });
  return { scene, moment, machine: m, times };
}

/** Switch numbers as the player sees them (1..10) to indices. */
const n = (...labels: number[]) => labels.map((l) => l - 1);

/** A Hidden Circuits board by id, and the labels to press on it. */
function circuitShot(id: string, labels: string[], subtitle: string) {
  const board = campaignBoardById(id)!;
  const index = labels.map((l) => board.switches.findIndex((s) => s.label === l));
  return played(index, [], board, subtitle, board.par, "PAR");
}

/** A Hidden Circuits board played to its solve along the solver's own plan. */
function solvedCircuit(id: string, subtitle: string) {
  const board = campaignBoardById(id)!;
  const plan = solve(board, startLamps(board))!;
  return played(plan.presses, [], board, subtitle, board.par, "PAR");
}

export const HERO_SHOTS: Record<string, HeroShot> = {
  // Chapter three: lever 1 pressed, then pressed again, and the green echo wire melts through.
  echo: { build: () => circuitShot("echo-2", ["3", "6", "1", "1"], "HIDDEN CIRCUITS  ·  3. ECHO  ·  SECOND THOUGHTS") },
  web: { build: () => solvedCircuit("webs-2", "HIDDEN CIRCUITS  ·  5. WEBS  ·  SPIDER'S PARLOUR") },
  reveal: { build: () => played(n(2, 8, 4), [{ from: 4, to: 3 }, { from: 1, to: 4 }]) },
  ghost: { build: () => played(n(3, 9, 6), [{ from: 0, to: 3 }]) },
  solved: {
    build: () => {
      let m = startMachine(BOARD);
      const order: number[] = [];
      while (!isSolved(BOARD, m.lamps) && order.length < 40) {
        const move = botMove(m)!;
        order.push(move);
        m = press(m, move);
      }
      return played(order);
    },
  },
};
