import type { Rng } from "@/lib/kit/rng";
import { clutchView } from "./clutch";
import { standings, type MatchState, type RivalId } from "./match";
import type { Points, ThrowStyle } from "./odds";

/*
 * The four rivals. Each has its own idea of risk and nothing else: they all
 * stop the needle with the average player's timing, so a rival is never
 * better at darts than you, only braver or more careful.
 */

export type Rival = {
  id: RivalId;
  name: string;
  /** Their colour on the rail, the sign and their sleeve. */
  colour: string;
  /** How they play, in a few words, for the setup card. */
  creed: string;
  /** One line for each kind of result; the screen picks by the points. */
  lines: Record<"bull" | "good" | "poor" | "miss" | "win", string[]>;
};

export const RIVALS: Record<RivalId, Rival> = {
  daredevil: {
    id: "daredevil",
    name: "Daredevil",
    colour: "#e0533d",
    creed: "Fast, every single time.",
    lines: {
      bull: ["Told you. Dead centre.", "That's the only ring I know."],
      good: ["Close enough to brag about.", "Next one's going in the gold."],
      poor: ["Huh. That was the safe-looking one."],
      miss: ["Worth it.", "The board flinched first.", "Wind. Definitely wind."],
      win: ["Fast all the way. Never in doubt."],
    },
  },
  steady: {
    id: "steady",
    name: "Steady",
    colour: "#3f8f6b",
    creed: "Controlled. Always on the board.",
    lines: {
      bull: ["Oh! I didn't mean to do that.", "Well, that's a nice surprise."],
      good: ["Right where I wanted it.", "Nice and tidy."],
      poor: ["Ten is still ten.", "Slow and sure."],
      miss: ["That never happens. Truly."],
      win: ["Ten at a time adds up."],
    },
  },
  wildcard: {
    id: "wildcard",
    name: "Wildcard",
    colour: "#8a5cc7",
    creed: "Loves the underarm. Loves surprises more.",
    lines: {
      bull: ["Underarm! Everyone laughed!", "Did you see that wobble?"],
      good: ["Ha! Who saw that coming?", "Grandma's technique."],
      poor: ["Still counts!", "I'll take it."],
      miss: ["It was having fun.", "The wobble wins some."],
      win: ["The lost throw, found again."],
    },
  },
  clutch: {
    id: "clutch",
    name: "Clutch",
    colour: "#d79a2b",
    creed: "Safe when ahead, risky when behind. By the numbers.",
    lines: {
      bull: ["As calculated.", "The numbers liked that one."],
      good: ["On schedule.", "Exactly the plan."],
      poor: ["Acceptable.", "Within expectations."],
      miss: ["A risk worth taking. I checked.", "The maths still stands."],
      win: ["Every throw was the right one."],
    },
  },
};

export const RIVAL_ORDER: RivalId[] = ["daredevil", "steady", "wildcard", "clutch"];

/** The throw a rival picks for the dart in front of it. */
export function rivalChoice(id: RivalId, state: MatchState, rng: Rng): ThrowStyle {
  switch (id) {
    case "daredevil":
      return "fast";
    case "steady":
      return "controlled";
    case "wildcard": {
      const roll = rng.fork("choice").float();
      return roll < 0.6 ? "underarm" : roll < 0.8 ? "fast" : "controlled";
    }
    case "clutch":
      return clutchChoice(state);
  }
}

/** Clutch reads the race against the strongest of the others, as if it were a duel. */
export function clutchChoice(state: MatchState, styles?: readonly ThrowStyle[]): ThrowStyle {
  const me = state.turn;
  const others = standings(state).filter((seat) => seat !== me);
  if (!others.length) return "controlled";
  const rival = others[0];
  return clutchView(state.scores[me], state.scores[rival], rival < me, state.target, styles).best;
}

export type LineKind = keyof Rival["lines"];

export const lineKindFor = (points: Points): LineKind => (points === 40 ? "bull" : points >= 20 ? "good" : points > 0 ? "poor" : "miss");

/** A rival's line for an outcome, picked from the dart's own stream so a replay says the same thing. */
export function rivalLine(id: RivalId, kind: LineKind, rng: Rng): string {
  return rng.fork("line").pick(RIVALS[id].lines[kind]);
}
