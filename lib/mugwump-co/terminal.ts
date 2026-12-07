import { createRng } from "@/lib/kit/rng";
import type { Cell } from "./grid";
import { FRESH_SEED, randomBelow, readNumbers, shown, single } from "./msbasic";

/*
 * The 1970s mode: the three programs behind Mugwump & Co., each played turn
 * for turn on a terminal of its own. Every line printed here is written
 * fresh; what the programs do is theirs, quirks and all:
 *
 * Mugwump (Creative Computing's listing, Microsoft BASIC)
 * - four mugwumps placed one coordinate at a time, all four x first, so two
 *   can share a square and be found by one guess;
 * - distances cut short to one decimal, never rounded;
 * - guesses unchecked: fractions, negatives and squares off the grid all
 *   get distances;
 * - no RANDOMIZE, so a freshly loaded program always hides its first four in
 *   the same places;
 * - ten turns, then the hiding places of the ones not found, then a new hunt
 *   at once, for ever.
 *
 * Hurkle (Creative Computing's listing, Microsoft BASIC)
 * - five guesses, a direction after each: north or south first, then east
 *   or west, run together into one word;
 * - unchecked guesses, no RANDOMIZE, and a new hurkle straight after each
 *   hunt, for ever.
 *
 * Snark (People's Computer Company, 1977, for a cassette BASIC)
 * - the rules question and the "more" pauses take one key and wait ten
 *   seconds; a question left unanswered clears the screen and asks again;
 * - a point must be whole numbers (but any whole numbers), a radius a whole
 *   number of 0 or more;
 * - inside, outside or on, compared in squares; a radius of 0 on the right
 *   point finds it, anywhere else it is "outside";
 * - no limit on guesses, and the count includes the one that finds it;
 * - where the snark hides in the original could not be verified (NOTES.md),
 *   so here it hides somewhere new every game.
 *
 * Nothing in the programs lets the player out of a hunt; Esc does, here.
 *
 * The engine is a pure state machine: `bootTerminal` loads a program,
 * `typeLine` answers its prompt, `timeOut` lets a timed question run out.
 */

export type TerminalProgram = "mugwump" | "hurkle" | "snark";

export type TerminalEvent =
  | { kind: "hidden"; at: Cell[] }
  | { kind: "distance"; mugwump: number; value: number }
  | { kind: "found"; who: number; turn: number; fresh: boolean }
  | { kind: "all"; turns: number }
  | { kind: "reveal"; who: number; at: Cell }
  | { kind: "direction"; ns: "N" | "S" | ""; ew: "E" | "W" | "" }
  | { kind: "missed"; at: Cell }
  | { kind: "redo" }
  | { kind: "not-whole" }
  | { kind: "bad-radius" }
  | { kind: "answer"; answer: "inside" | "outside" | "on" }
  | { kind: "nag" }
  | { kind: "ended" };

export type Waiting = {
  prompt: string;
  /** "key": one character answers; "line": a line ending in Enter. */
  input: "key" | "line";
  /** Seconds before the question answers itself with nothing, if it is timed. */
  timeout?: number;
};

type SnarkPhase = "rules" | "more" | "more-again" | "point" | "radius" | "again" | "ended";

export type TerminalState = {
  program: TerminalProgram;
  /** Microsoft BASIC's generator, for Mugwump and Hurkle. */
  seed: number;
  /** Where each one is hiding; a found mugwump's x is set to -1, as the program does. */
  hidden: Cell[];
  /** Turns (or guesses) used in this hunt. */
  turn: number;
  /** Hunts begun since the program was loaded: the first is the "fresh" one. */
  hunt: number;
  waiting: Waiting;
  /** The snark's place in its listing. */
  phase?: SnarkPhase;
  point?: Cell;
  /** A string seed for the snark's new hiding place each game. */
  snarkSeed?: string;
};

export type TerminalStep = { state: TerminalState; lines: string[]; events: TerminalEvent[]; clear?: boolean };

/* ---------- The words, written fresh for each terminal ---------- */

const MUGWUMP_INTRO = [
  "            M U G W U M P",
  "",
  "FOUR MUGWUMPS ARE HIDING ON A 10 BY 10 GRID.",
  "SQUARE 0,0 IS THE BOTTOM LEFT CORNER. TYPE A GUESS",
  "AS TWO NUMBERS, ACROSS AND THEN UP, WITH A COMMA",
  "BETWEEN THEM.",
  "",
  "YOU HAVE 10 TURNS. AFTER EACH ONE I WILL SAY HOW",
  "FAR AWAY EVERY MUGWUMP STILL HIDING IS.",
];

const HURKLE_INTRO = [
  "              H U R K L E",
  "",
  "A HURKLE HAS DUG IN SOMEWHERE ON A 10 BY 10 GRID.",
  "0,0 IS THE SOUTH-WEST CORNER. GUESS A SQUARE AS",
  "ACROSS,UP. YOU GET 5 GUESSES, AND AFTER EACH ONE",
  "I WILL POINT YOU THE WAY TO GO.",
];

const SNARK_BANNER = ["", "         >>>>>>>>   S N A R K   <<<<<<<<", ""];

const SNARK_RULES_A = [
  "SOMEWHERE ON THIS 10 BY 10 FIELD OF POINTS",
  "A SNARK IS LYING LOW:",
  "",
  ...Array.from({ length: 10 }, (_, k) => `   ${9 - k}  ${". ".repeat(10).trimEnd()}`),
  `      ${Array.from({ length: 10 }, (_, k) => k).join(" ")}`,
];

const SNARK_RULES_B = [
  "",
  "TYPE THE TWO NUMBERS OF A POINT, THEN A RADIUS.",
  "I DRAW THAT CIRCLE ROUND THE POINT AND TELL YOU",
  "IF THE SNARK IS INSIDE IT, OUTSIDE IT, OR RIGHT",
  "ON THE LINE.",
];

const SNARK_RULES_C = ["", "SURE OF THE SPOT? GIVE IT A RADIUS OF 0.", "HAPPY HUNTING."];

const SNARK_PROMPTS = {
  rules: "SHALL I EXPLAIN (Y/N)? ",
  more: "PRESS A KEY FOR MORE ",
  point: "POINT? ",
  radius: "RADIUS? ",
  again: "ANOTHER SNARK (Y/N)? ",
  ended: "",
};

/** Seconds the snark's one-key questions wait before answering themselves. */
export const SNARK_WAIT = 10;

/* ---------- Loading ---------- */

/** Loads a program fresh, as if typed RUN on a machine just switched on. */
export function bootTerminal(program: TerminalProgram, snarkSeed = "1977"): TerminalStep {
  if (program === "mugwump") {
    const base: TerminalState = { program, seed: FRESH_SEED, hidden: [], turn: 0, hunt: -1, waiting: { prompt: "", input: "line" } };
    const hidden = hideMugwumps(base);
    return { state: hidden.state, lines: [...MUGWUMP_INTRO, "", ...hidden.lines], events: hidden.events };
  }
  if (program === "hurkle") {
    const base: TerminalState = { program, seed: FRESH_SEED, hidden: [], turn: 0, hunt: -1, waiting: { prompt: "", input: "line" } };
    const hidden = hideHurkle(base);
    return { state: hidden.state, lines: [...HURKLE_INTRO, "", ...hidden.lines], events: hidden.events };
  }
  const state: TerminalState = { program, seed: 0, hidden: [], turn: 0, hunt: -1, phase: "rules", snarkSeed, waiting: { prompt: SNARK_PROMPTS.rules, input: "key", timeout: SNARK_WAIT } };
  return { state, lines: SNARK_BANNER, events: [] };
}

/** One line typed at the prompt (or one key, for the snark's one-key questions). */
export function typeLine(state: TerminalState, typed: string): TerminalStep {
  if (state.program === "mugwump") return mugwumpGuess(state, typed);
  if (state.program === "hurkle") return hurkleGuess(state, typed);
  return snarkAnswer(state, typed);
}

/** A timed question left unanswered: it takes nothing for an answer. */
export function timeOut(state: TerminalState): TerminalStep {
  return state.waiting.timeout ? typeLine(state, "") : { state, lines: [], events: [] };
}

/* ---------- Mugwump ---------- */

const mugwumpPrompt = (turn: number): Waiting => ({ prompt: `TURN ${turn} - YOUR GUESS? `, input: "line" });

/** Hides four mugwumps the program's way: four x values first, then four y values. */
function hideMugwumps(state: TerminalState): TerminalStep {
  let seed = state.seed;
  const xs: number[] = [];
  const ys: number[] = [];
  for (const list of [xs, ys]) {
    for (let i = 0; i < 4; i++) {
      const r = randomBelow(10, seed);
      list.push(r.value);
      seed = r.seed;
    }
  }
  const hidden = xs.map((x, i) => ({ x, y: ys[i] }));
  return { state: { ...state, seed, hidden, turn: 1, hunt: state.hunt + 1, waiting: mugwumpPrompt(1) }, lines: [], events: [{ kind: "hidden", at: hidden }] };
}

function mugwumpGuess(state: TerminalState, typed: string): TerminalStep {
  const guess = readNumbers(typed, 2);
  if (!guess) return { state, lines: ["(TWO NUMBERS WITH A COMMA, PLEASE. ONCE MORE.)"], events: [{ kind: "redo" }] };
  const [m, n] = guess;
  const lines: string[] = [];
  const events: TerminalEvent[] = [];
  const hidden = state.hidden.map((c) => ({ ...c }));
  hidden.forEach((spot, i) => {
    if (spot.x === -1) return;
    if (spot.x === m && spot.y === n) {
      spot.x = -1;
      lines.push(`THERE'S MUGWUMP ${i + 1}! FOUND.`);
      events.push({ kind: "found", who: i + 1, turn: state.turn, fresh: state.hunt === 0 });
      return;
    }
    const d = single(Math.sqrt(single(single((spot.x - m) ** 2) + single((spot.y - n) ** 2))));
    const cut = single(Math.floor(single(d * 10)) / 10);
    lines.push(`MUGWUMP ${i + 1} IS ${shown(cut)} AWAY.`);
    events.push({ kind: "distance", mugwump: i + 1, value: Number(shown(cut)) });
  });
  if (hidden.every((c) => c.x === -1)) {
    lines.push("", `ALL FOUR FOUND IN ${state.turn} TURNS!`);
    events.push({ kind: "all", turns: state.turn });
    return againMugwump({ ...state, hidden }, lines, events);
  }
  if (state.turn < 10) return { state: { ...state, hidden, turn: state.turn + 1, waiting: mugwumpPrompt(state.turn + 1) }, lines: [...lines, ""], events };
  lines.push("", "THAT'S YOUR 10 TURNS. THE ONES STILL HIDING WERE:");
  hidden.forEach((spot, i) => {
    if (spot.x === -1) return;
    lines.push(`  MUGWUMP ${i + 1} AT ${spot.x},${spot.y}`);
    events.push({ kind: "reveal", who: i + 1, at: { ...spot } });
  });
  return againMugwump({ ...state, hidden }, lines, events);
}

function againMugwump(state: TerminalState, lines: string[], events: TerminalEvent[]): TerminalStep {
  const next = hideMugwumps(state);
  return { state: next.state, lines: [...lines, "", "WHAT FUN. FOUR MORE MUGWUMPS HAVE JUST HIDDEN.", ""], events: [...events, ...next.events] };
}

/* ---------- Hurkle ---------- */

const hurklePrompt = (turn: number): Waiting => ({ prompt: `GUESS ${turn}? `, input: "line" });

function hideHurkle(state: TerminalState): TerminalStep {
  const x = randomBelow(10, state.seed);
  const y = randomBelow(10, x.seed);
  const at = { x: x.value, y: y.value };
  return { state: { ...state, seed: y.seed, hidden: [at], turn: 1, hunt: state.hunt + 1, waiting: hurklePrompt(1) }, lines: [], events: [{ kind: "hidden", at: [at] }] };
}

function hurkleGuess(state: TerminalState, typed: string): TerminalStep {
  const guess = readNumbers(typed, 2);
  if (!guess) return { state, lines: ["(TWO NUMBERS WITH A COMMA, PLEASE. ONCE MORE.)"], events: [{ kind: "redo" }] };
  const [x, y] = guess;
  const at = state.hidden[0];
  if (Math.abs(x - at.x) + Math.abs(y - at.y) === 0) {
    return againHurkle(state, ["", `YOU FOUND THE HURKLE WITH GUESS ${state.turn}!`], [{ kind: "found", who: 1, turn: state.turn, fresh: state.hunt === 0 }]);
  }
  const ns = y === at.y ? "" : y < at.y ? "N" : "S";
  const ew = x === at.x ? "" : x < at.x ? "E" : "W";
  const word = `${ns === "N" ? "NORTH" : ns === "S" ? "SOUTH" : ""}${ew === "E" ? "EAST" : ew === "W" ? "WEST" : ""}`;
  const lines = [`TRY ${word}.`, ""];
  const events: TerminalEvent[] = [{ kind: "direction", ns, ew }];
  if (state.turn < 5) return { state: { ...state, turn: state.turn + 1, waiting: hurklePrompt(state.turn + 1) }, lines, events };
  return againHurkle(state, [...lines, "THAT WAS YOUR FIFTH GUESS.", `THE HURKLE WAS AT ${at.x},${at.y}.`], [...events, { kind: "missed", at }]);
}

function againHurkle(state: TerminalState, lines: string[], events: TerminalEvent[]): TerminalStep {
  const next = hideHurkle(state);
  return { state: next.state, lines: [...lines, "", "ANOTHER HURKLE HAS DUG IN SOMEWHERE.", ""], events: [...events, ...next.events] };
}

/* ---------- Snark ---------- */

const snarkWaiting = (phase: SnarkPhase): Waiting => {
  if (phase === "rules" || phase === "more" || phase === "more-again") return { prompt: phase === "rules" ? SNARK_PROMPTS.rules : SNARK_PROMPTS.more, input: "key", timeout: SNARK_WAIT };
  if (phase === "again") return { prompt: SNARK_PROMPTS.again, input: "key" };
  if (phase === "ended") return { prompt: SNARK_PROMPTS.ended, input: "line" };
  return { prompt: SNARK_PROMPTS[phase], input: "line" };
};

const at = (state: TerminalState, phase: SnarkPhase, more: Partial<TerminalState> = {}): TerminalState => ({ ...state, ...more, phase, waiting: snarkWaiting(phase) });

/** A new hiding place for each game (the original's could not be verified). */
function hideSnark(state: TerminalState): TerminalStep {
  const hunt = state.hunt + 1;
  const rng = createRng(`${state.snarkSeed}/${hunt}`);
  const spot = { x: rng.int(0, 9), y: rng.int(0, 9) };
  return { state: at(state, "point", { hidden: [spot], hunt, turn: 1 }), lines: ["", "THE SNARK HAS GONE TO GROUND. START LOOKING."], events: [{ kind: "hidden", at: [spot] }] };
}

/** A one-key answer: only its first character counts, and capitals only, as the original compared them. */
const keyOf = (typed: string) => typed.slice(0, 1);

function snarkAnswer(state: TerminalState, typed: string): TerminalStep {
  switch (state.phase) {
    case "rules": {
      const key = keyOf(typed);
      if (key === "N") return hideSnark(state);
      // Anything but N clears the screen first; anything but Y then asks again.
      if (key === "Y") return { state: at(state, "more"), lines: SNARK_RULES_A, events: [], clear: true };
      return { state: at(state, "rules"), lines: ["Y OR N, PLEASE."], events: [{ kind: "nag" }], clear: true };
    }
    case "more":
      return { state: at(state, "more-again"), lines: SNARK_RULES_B, events: [] };
    case "more-again": {
      const hidden = hideSnark(state);
      return { ...hidden, lines: [...SNARK_RULES_C, ...hidden.lines] };
    }
    case "point": {
      const point = readNumbers(typed, 2);
      if (!point) return { state, lines: ["(TWO NUMBERS WITH A COMMA, PLEASE.)"], events: [{ kind: "redo" }] };
      if (!point.every(Number.isInteger)) return { state, lines: ["NOT SO FAST: A POINT IS TWO WHOLE NUMBERS.", ""], events: [{ kind: "not-whole" }] };
      return { state: at(state, "radius", { point: { x: point[0], y: point[1] } }), lines: [], events: [] };
    }
    case "radius":
      return snarkRadius(state, typed);
    case "again": {
      const key = keyOf(typed);
      if (key === "Y") return hideSnark(state);
      if (key === "N") return { state: at(state, "ended"), lines: ["", "(THE PROGRAM HAS ENDED. PRESS ENTER TO RUN IT AGAIN, OR ESC TO LEAVE.)"], events: [{ kind: "ended" }] };
      return { state, lines: ["Y OR N, PLEASE."], events: [{ kind: "nag" }] };
    }
    case "ended":
    default: {
      const fresh = bootTerminal("snark", `${state.snarkSeed}/run${state.hunt + 1}`);
      return { ...fresh, state: { ...fresh.state, hunt: state.hunt }, clear: true };
    }
  }
}

function snarkRadius(state: TerminalState, typed: string): TerminalStep {
  const value = readNumbers(typed, 1);
  if (!value) return { state, lines: ["(A NUMBER, PLEASE.)"], events: [{ kind: "redo" }] };
  const r = value[0];
  if (!Number.isInteger(r) || r < 0) return { state, lines: ["A RADIUS IS A WHOLE NUMBER, 0 OR MORE.", ""], events: [{ kind: "bad-radius" }] };
  const spot = state.hidden[0];
  const point = state.point!;
  const d2 = (spot.x - point.x) ** 2 + (spot.y - point.y) ** 2;
  if (r === 0 && d2 === 0) {
    return {
      state: at(state, "again"),
      lines: ["", `THERE IT IS! FOUND IN ${state.turn} GUESSES.`, "WELL DONE."],
      events: [{ kind: "found", who: 1, turn: state.turn, fresh: state.hunt === 0 }],
    };
  }
  const answer = d2 < r * r ? "inside" : d2 > r * r ? "outside" : "on";
  const said = answer === "on" ? "THE SNARK IS RIGHT ON YOUR CIRCLE." : `THE SNARK IS ${answer.toUpperCase()} YOUR CIRCLE.`;
  return { state: at(state, "point", { turn: state.turn + 1 }), lines: [said, ""], events: [{ kind: "answer", answer }] };
}
