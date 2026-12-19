/*
 * The Arena play style's pass, in real time. The player holds the cape out
 * to invite the charge, moves it to choose where the bull's line will run,
 * and lets go to sweep it away as the horns arrive. Nothing here decides a
 * goring: the pass ends with a timing multiplier that the corrida's own
 * makePass uses on the very odds Classic rolls, so the two styles share one
 * set of rules and one verdict.
 *
 * Space is metres in the pass's own frame: the matador stands at the
 * origin facing +x, the bull starts out along +x, and z runs across, the
 * cape's side to side. Time runs in fixed ticks of 1/120 s.
 */

import type { MoveId } from "./rules";

export const ARENA_TICK = 1 / 120;

/** Where the cape hangs in front of the matador, and how far to each side it can be held. */
export const CAPE_X = 0.7;
export const CAPE_REACH = 1.8;
/** How far from the cape the bull commits to its line and lowers its head for good. */
const COMMIT_DISTANCE = 3.2;
/** The sweep should start just before the horns reach the cloth. */
const SWEEP_LEAD = 0.12;
/** Closer than this, the horns' line runs through the matador whatever the cape does. */
const BODY_RADIUS = 0.32;

export type ArenaMoveSpec = {
  /** How forgiving the sweep is, as a share of the pass's base window. */
  window: number;
  /** How far the cape's centre may sit from the body: an outside pass is held out at arm's length. */
  minOffset: number;
  /** The share of closeness and stillness turned into bravery. */
  nerve: number;
};

export const ARENA_MOVES: Record<MoveId, ArenaMoveSpec> = {
  veronica: { window: 1, minOffset: 0.45, nerve: 1 },
  outside: { window: 1.35, minOffset: 1.05, nerve: 0.6 },
  swirl: { window: 0.75, minOffset: 0.4, nerve: 1.35 },
};

/** One pass's difficulty: the bull's speed, the sweep window and how long it can make you wait. */
export type PassPace = { speed: number; window: number; provoke: [number, number]; tell: number };

/** Passes grow harder: a faster bull, a narrower window, a subtler tell. */
export function paceFor(pass: number, slow = false): PassPace {
  const k = Math.min(1, (pass - 1) / 8);
  const speed = 6.2 + 2.6 * k;
  return {
    speed: slow ? speed * 0.78 : speed,
    window: (0.15 - 0.09 * k) * (slow ? 1.3 : 1),
    provoke: [0.5, 1.1 + 0.6 * k],
    // How plainly the bull shows it is about to commit: from a full drop of the head to a flick.
    tell: 1 - 0.55 * k,
  };
}

export type ArenaInput = {
  /** Holding the cape out (mouse button or Space held). */
  holding: boolean;
  /** Where across the cape is held, -1 to 1 of its reach. */
  aim: number;
};

export type PassPhase = "waiting" | "provoked" | "charging" | "committed" | "passing" | "done";

export type SweepJudgement = "early" | "good" | "late" | "none";

export type PassReport = {
  move: MoveId;
  /** The horns' line across the pass, from the matador's middle, in metres. */
  line: number;
  /** Seconds the sweep came after the ideal moment; negative is early. */
  error: number;
  judgement: SweepJudgement;
  /** 0–1: how near the horns came, as the move allows. */
  closeness: number;
  /** 0–1: how still the cape was held while the bull came on. */
  stillness: number;
  /** The multiplier on the corrida's goring odds: below 1 for a fine pass, well above for a bad one. */
  timing: number;
  /** Extra bravery for nerve, on top of the move's own. */
  nerve: number;
};

export type ArenaPass = {
  move: MoveId;
  pace: PassPace;
  phase: PassPhase;
  time: number;
  /** The bull's head: x along the pass, z across it. */
  bull: { x: number; z: number; speed: number };
  /** Where the bull is aiming across the pass; locked at the commit. */
  aimZ: number;
  /** The cape's centre across the pass, and whether it is being held out or swept. */
  cape: { z: number; out: boolean; sweep: number };
  /** When the bull will charge, once provoked. */
  chargeAt: number;
  committedAt: number | null;
  /** When the horns will reach the cloth, known from the commit on. */
  arriveAt: number | null;
  sweptAt: number | null;
  /** How far the cape travelled after the commit, for stillness. */
  fidget: number;
  /** 0–1: how far the bull's head has dropped, the tell that it is about to commit. */
  headDrop: number;
  report: PassReport | null;
};

/** A pass about to begin, the bull standing at `distance` metres. */
export function newPass(move: MoveId, pace: PassPace, rand: () => number, distance = 9): ArenaPass {
  return {
    move,
    pace,
    phase: "waiting",
    time: 0,
    bull: { x: distance, z: (rand() - 0.5) * 1.2, speed: 0 },
    aimZ: 0,
    cape: { z: 0, out: false, sweep: 0 },
    chargeAt: pace.provoke[0] + rand() * (pace.provoke[1] - pace.provoke[0]),
    committedAt: null,
    arriveAt: null,
    sweptAt: null,
    fidget: 0,
    headDrop: 0,
    report: null,
  };
}

/** Where the cape's centre sits for an aim, kept at least the move's offset away from the body. */
export function capeZFor(move: MoveId, aim: number): number {
  const z = Math.max(-1, Math.min(1, aim)) * CAPE_REACH;
  const min = ARENA_MOVES[move].minOffset;
  if (Math.abs(z) >= min) return z;
  return (z < 0 ? -1 : 1) * min;
}

/** The ideal moment to sweep, once the bull has committed. */
export const idealSweep = (p: ArenaPass) => (p.arriveAt === null ? null : p.arriveAt - SWEEP_LEAD);

/** Advances the pass by one tick. */
export function stepPass(p: ArenaPass, input: ArenaInput) {
  if (p.phase === "done") return;
  p.time += ARENA_TICK;
  const capeZ = capeZFor(p.move, input.aim);
  const before = p.cape.z;
  const sweeping = p.sweptAt !== null;
  if (!sweeping) {
    p.cape.z = capeZ;
    p.cape.out = input.holding;
  }

  // Letting go of the cape once the bull is coming is the sweep; after the horns reach it, a very late one.
  const coming = p.phase === "charging" || p.phase === "committed" || p.phase === "passing";
  if (coming && !input.holding && p.sweptAt === null) p.sweptAt = p.time;
  if (p.sweptAt !== null) p.cape.sweep = Math.min(1, (p.time - p.sweptAt) / 0.35);

  switch (p.phase) {
    case "waiting":
      // The bull waits for the cape to be shown.
      if (input.holding) {
        p.phase = "provoked";
        p.chargeAt += p.time;
      }
      break;
    case "provoked":
      if (!input.holding) {
        // The cape taken away again: the bull settles and has to be provoked afresh.
        p.phase = "waiting";
        p.chargeAt -= p.time;
      } else if (p.time >= p.chargeAt) p.phase = "charging";
      break;
    case "charging": {
      // Until it commits, the bull follows the cape across, a little behind it.
      p.aimZ += (p.cape.z - p.aimZ) * Math.min(1, ARENA_TICK * 5);
      run(p);
      const toCape = p.bull.x - CAPE_X;
      // The head starts dropping a moment before the commit: the tell.
      p.headDrop = Math.max(p.headDrop, Math.min(1, (COMMIT_DISTANCE + 1.6 - toCape) / 1.6) * p.pace.tell);
      if (toCape <= COMMIT_DISTANCE) {
        p.phase = "committed";
        p.committedAt = p.time;
        p.arriveAt = p.time + timeToCover(toCape, p.bull.speed, p.pace.speed);
        p.headDrop = 1;
      }
      break;
    }
    case "committed":
      run(p);
      if (p.sweptAt === null) p.fidget += Math.abs(p.cape.z - before);
      if (p.bull.x <= -4) finish(p);
      else if (p.bull.x <= CAPE_X && p.phase === "committed") p.phase = "passing";
      break;
    case "passing":
      run(p);
      if (p.bull.x <= -4) finish(p);
      break;
  }
}

/** The bull's head runs at the cape's line, accelerating to its full speed. */
function run(p: ArenaPass) {
  p.bull.speed = Math.min(p.pace.speed, p.bull.speed + p.pace.speed * 1.6 * ARENA_TICK);
  p.bull.x -= p.bull.speed * ARENA_TICK;
  p.bull.z += (p.aimZ - p.bull.z) * Math.min(1, ARENA_TICK * 6);
}

/** Seconds to cover `distance` from `speed`, accelerating towards `top`. */
function timeToCover(distance: number, speed: number, top: number) {
  let t = 0;
  let v = speed;
  let d = distance;
  while (d > 0 && t < 5) {
    v = Math.min(top, v + top * 1.6 * ARENA_TICK);
    d -= v * ARENA_TICK;
    t += ARENA_TICK;
  }
  return t;
}

/** Judges the pass from its line, its sweep and the stillness of the cape. */
function finish(p: ArenaPass) {
  p.phase = "done";
  const spec = ARENA_MOVES[p.move];
  const ideal = idealSweep(p) ?? p.time;
  const window = p.pace.window * spec.window;
  const error = p.sweptAt === null ? Infinity : p.sweptAt - ideal;
  const judgement: SweepJudgement = p.sweptAt === null ? "none" : error < -window ? "early" : error > window ? "late" : "good";
  const line = Math.abs(p.aimZ);
  // Closeness counts from the move's own nearest line out to the full reach.
  const closeness = Math.max(0, Math.min(1, (CAPE_REACH - line) / (CAPE_REACH - spec.minOffset)));
  const stillness = Math.exp(-p.fidget / 0.35);
  p.report = { move: p.move, line, error, judgement, closeness, stillness, timing: timingFor(judgement, error, window, line, closeness), nerve: 0.6 * spec.nerve * closeness * stillness * (judgement === "good" ? 1 : 0.25) };
}

/**
 * The goring multiplier. A good sweep lowers the move's odds, the more so
 * the nearer the middle of the window; outside it they climb quickly; a
 * line through the body, or no sweep at all, is very likely a goring.
 * Working close adds a little risk to everything, as it should.
 */
export function timingFor(judgement: SweepJudgement, error: number, window: number, line: number, closeness: number) {
  if (judgement === "none" || line < BODY_RADIUS) return 8;
  const near = 1 + 0.35 * closeness;
  if (judgement === "good") return (0.45 + 0.45 * (Math.abs(error) / window) ** 2) * near;
  const over = Math.min(3, (Math.abs(error) - window) / window);
  return (1.4 + 1.1 * over) * near;
}

/* ---------- The moment of truth ---------- */

/**
 * The finish in two steps: first fix the aim as a marker swings across the
 * bull's withers (press when it is in the gold), then go in as the bull
 * lowers its head (press again on the drop). Each step's quality scales
 * the finish's chance of success.
 */
export type TruthStep = "aim" | "go" | "done";

export type Truth = {
  step: TruthStep;
  time: number;
  /** The aim marker's place across the target, -1 to 1, swinging. */
  marker: number;
  aim: number | null;
  /** When the bull drops its head for the finish, and when the player went in. */
  dropAt: number;
  wentAt: number | null;
  timing: number | null;
};

const SWING_PERIOD = 1.6;
/** The bull gathers itself this long before it drops its head: the warning a person can act on. */
export const GATHER_LEAD = 0.3;
const AIM_TARGET = 0.18;
const GO_WINDOW = 0.16;

export function newTruth(rand: () => number): Truth {
  return { step: "aim", time: 0, marker: -1, aim: null, dropAt: 0.9 + rand() * 0.9, wentAt: null, timing: null };
}

export function stepTruth(t: Truth, pressed: boolean) {
  if (t.step === "done") return;
  t.time += ARENA_TICK;
  t.marker = Math.sin((t.time / SWING_PERIOD) * Math.PI * 2);
  if (t.step === "aim" && pressed) {
    t.aim = t.marker;
    t.step = "go";
    t.time = 0;
  } else if (t.step === "go") {
    if (pressed || t.time > t.dropAt + 0.8) {
      t.wentAt = pressed ? t.time : null;
      t.step = "done";
      const aimQuality = Math.max(0, 1 - Math.max(0, Math.abs(t.aim ?? 1) - AIM_TARGET) / 0.6);
      const goError = t.wentAt === null ? 1 : Math.abs(t.wentAt - t.dropAt);
      const goQuality = Math.max(0, 1 - Math.max(0, goError - GO_WINDOW) / 0.4);
      // From half the chance for a wild attempt to a third more for a perfect one.
      t.timing = 0.5 + 0.83 * aimQuality * goQuality;
    }
  }
}

export const truthWindow = { aim: AIM_TARGET, go: GO_WINDOW };

/** 0–1: how far the bull has gathered itself for the drop, for drawing the tell. */
export const gathering = (t: Truth) => (t.step !== "go" ? 0 : Math.max(0, Math.min(1, (t.time - (t.dropAt - GATHER_LEAD)) / GATHER_LEAD)));
