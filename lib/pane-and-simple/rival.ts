import { createRng } from "../kit/rng";
import type { Duel } from "./duel";
import { ahead, at, LEANS, rollOn, stepsTo, turn, type Lean, type Rolling, type Side } from "./table";

/*
 * The computer across the table. It plays with a person's limits: it needs a
 * moment to read the table each time something changes, sees the marble's way
 * only so far, sometimes settles for second best, and now and then its finger
 * comes down on the wrong key or a cell too late.
 */

export type Skill = "gentle" | "fair" | "sharp";

type Temper = {
  /** Seconds to read the table: at least, and at most. */
  reads: [number, number];
  /** How many cells ahead it can follow the marble. */
  sight: number;
  /** How often it takes the first way it sees instead of the quickest. */
  careless: number;
  /** How often the wrong key goes down. */
  slips: number;
  /** How often it notices that the marble is on its way to the other flower. */
  guards: number;
};

export const RIVALS: { [id in Skill]: { name: string; line: string } & Temper } = {
  gentle: { name: "Gentle", line: "Takes its time and rarely looks far", reads: [0.9, 1.8], sight: 9, careless: 0.45, slips: 0.16, guards: 0.2 },
  fair: { name: "Fair", line: "A good match for most people", reads: [0.45, 1], sight: 15, careless: 0.2, slips: 0.07, guards: 0.5 },
  sharp: { name: "Sharp", line: "Reads the table fast and guards its corner", reads: [0.22, 0.5], sight: 24, careless: 0.06, slips: 0.025, guards: 0.85 },
};

/** Seconds it waits for the marble to reach the cell it has in mind. */
const PATIENCE = 5;
const AT_A_LOSS = 3;

type Plan = { cell: number; lean: Lean };

export function createRival(skill: Skill, side: Side, seed: string) {
  const temper = RIVALS[skill];
  const rng = createRng(`${seed}/rival/${side}`);
  const chance = (p: number) => rng.float() < p;
  let reading = 1;
  let plan: (Plan & { patience: number }) | null = null;
  let scene = "";

  /** What the table looks like to someone following the marble; when it changes, the table has to be read again. */
  const sceneOf = (duel: Duel) => `${duel.panes.size}/${duel.marble.d}/${at(duel.flowerOf(0))}/${at(duel.flowerOf(1))}`;

  /** How many times in a row it has looked and seen nothing to do. */
  let blank = 0;

  const lookAgain = () => {
    plan = null;
    reading = temper.reads[0] + rng.float() * (temper.reads[1] - temper.reads[0]);
  };

  /** The way a pane at each cell ahead would send the marble, and how soon that lights a flower. */
  function ideas(duel: Duel, goal: { c: number; r: number }) {
    const found: (Plan & { steps: number })[] = [];
    let m: Rolling = duel.marble;
    for (let i = 1; i <= temper.sight; i++) {
      const next = ahead(m);
      if (i > 1 && !duel.panes.has(at(next)) && !duel.flowerAt(next))
        for (const lean of LEANS) {
          const rest = stepsTo({ ...next, d: turn(next.d, lean) }, duel.panes, goal, temper.sight - i);
          if (rest < Infinity) found.push({ cell: at(next), lean, steps: i + rest });
        }
      m = rollOn(m, duel.panes);
    }
    return found.sort((a, b) => a.steps - b.steps);
  }

  /** At a loss: a pane somewhere in the marble's way, just to see what happens. */
  function shakeUp(duel: Duel): Plan | null {
    let m: Rolling = duel.marble;
    for (let i = rng.int(2, 6); i > 0; i--) m = rollOn(m, duel.panes);
    const next = ahead(m);
    return duel.panes.has(at(next)) || duel.flowerAt(next) ? null : { cell: at(next), lean: rng.pick(LEANS) };
  }

  function decide(duel: Duel): Plan | null {
    const mine = duel.flowerOf(side);
    const theirs = duel.flowerOf(side === 0 ? 1 : 0);
    const alone = stepsTo(duel.marble, duel.panes, mine, temper.sight);
    const danger = stepsTo(duel.marble, duel.panes, theirs, temper.sight);
    const good = ideas(duel, mine).filter((idea) => idea.steps < alone);
    const pick = good.length ? (chance(temper.careless) ? rng.pick(good) : good[0]) : null;
    if (danger < Math.min(alone, pick?.steps ?? Infinity) && chance(temper.guards)) {
      const next = rollOn(duel.marble, duel.panes);
      const block = ahead(next);
      if (danger > 2 && !duel.panes.has(at(block)) && !duel.flowerAt(block)) return { cell: at(block), lean: rng.pick(LEANS) };
    }
    return pick;
  }

  return {
    think(duel: Duel, seconds: number) {
      if (duel.over) return;
      const now = sceneOf(duel);
      if (now !== scene) {
        scene = now;
        lookAgain();
      }
      if (reading > 0) {
        reading -= seconds;
        if (reading > 0) return;
        const idea = decide(duel) ?? (++blank > AT_A_LOSS ? shakeUp(duel) : null);
        if (idea) {
          plan = { ...idea, patience: PATIENCE };
          blank = 0;
        }
        return;
      }
      // Nothing to be done yet, or the moment has passed: read the table again.
      if (!plan || (plan.patience -= seconds) < 0) return lookAgain();
      if (duel.asked || at(ahead(duel.marble)) !== plan.cell) return;
      const lean = chance(temper.slips) ? (plan.lean === "/" ? "\\" : "/") : plan.lean;
      duel.lean(side, lean);
      lookAgain();
    },
  };
}

export type Rival = ReturnType<typeof createRival>;
