import type { Random } from "./basic";
import type { Battle, ShotRecord, Side } from "./battle";
import { flyShell } from "./flight";
import { RULES_1982 } from "./rules";
import type { CommanderId } from "./session";

/*
 * The computer's gunners. None of them knows the physics: each learned its
 * trade on flat ground with no wind (a table of how far a shell goes for each
 * elevation and speed), and from that table it works out a first round by
 * rules of thumb for the wind, for the difference in gun heights and for the
 * ridge. Every round after that is corrected from where its own earlier shells
 * were seen to land, by bracketing. What separates the three is temperament:
 * how steeply they lay the gun, how much of each correction they trust, how
 * many shells they remember and how steady their hands are.
 *
 * They see only what the screen shows: the ground as drawn, both guns, the wind
 * number and arrow, and the marks their own shells left.
 */

export type Landing = { kind: "x"; x: number } | { kind: "lost"; edge: "left" | "right" };

export type SeenShot = {
  angle: number;
  speed: number;
  landed: Landing;
  /** The wind figure that was on the screen when the shell was fired. */
  wind?: number;
};

export type CommanderView = {
  side: 0 | 1;
  ownX: number;
  enemyX: number;
  /** The distance to the enemy gun as judged by eye, rounded to 5. */
  distance: number;
  wind: number;
  arrow: "left" | "right";
  /** Ground height in each column 1..320 as drawn, index 0 unused. */
  heights: readonly number[];
  shots: SeenShot[];
};

export type Commander = (view: CommanderView) => { angle: number; speed: number };

const MIN_SPEED = 20;
const MAX_SPEED = 400;
const MAX_ANGLE = 85;
const OFF_SCREEN = { left: 0, right: 321 };

const roundTo = (value: number, step: number) => Math.round(value / step) * step;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const directionOf = (view: CommanderView) => (view.side === 0 ? 1 : -1);
const groundAt = (view: CommanderView, x: number) => view.heights[clamp(Math.round(x), 1, 320)];

/** How far past the enemy gun a shell fell, along the line of fire; negative means short. */
function overshootOf(view: CommanderView, landed: Landing): number {
  const x = landed.kind === "x" ? landed.x : OFF_SCREEN[landed.edge];
  return directionOf(view) * (x - view.enemyX);
}

/* ---- Training: the range table learned on flat ground without wind ---- */

const TRAINING_STEP = 5;
const TRAINING_GROUND = 15;
const TRAINING_GUNS: [number, number] = [2, 319];
type Practice = { range: number[]; seconds: number[] };

const practiceByAngle = new Map<number, Practice>();

/**
 * The practice field is only 320 columns wide, so for the fastest shells the table is carried on the way a
 * gunner would: range and time aloft both grow in proportion to the square and the first power of the speed.
 */
function practiceFor(angle: number): Practice {
  const known = practiceByAngle.get(angle);
  if (known) return known;
  const heights = new Float64Array(321).fill(TRAINING_GROUND);
  const practice: Practice = { range: [], seconds: [] };
  let lastFlown = { speed: MIN_SPEED, range: 0, seconds: 0 };
  for (let speed = MIN_SPEED; speed <= MAX_SPEED; speed += TRAINING_STEP) {
    const { steps, end } = flyShell({ heights, bases: TRAINING_GUNS, side: 0, angle, speed, wind: 0, men: 100, enemyMen: 100, rules: RULES_1982 });
    if (end.kind !== "lost") lastFlown = { speed, range: end.x - TRAINING_GUNS[0], seconds: steps.length * RULES_1982.flight.step };
    const grown = speed / lastFlown.speed;
    practice.range.push(end.kind === "lost" ? lastFlown.range * grown * grown : lastFlown.range);
    practice.seconds.push(end.kind === "lost" ? lastFlown.seconds * grown : lastFlown.seconds);
  }
  practiceByAngle.set(angle, practice);
  return practice;
}

function lookup(column: number[], speed: number): number {
  const position = (clamp(speed, MIN_SPEED, MAX_SPEED) - MIN_SPEED) / TRAINING_STEP;
  const index = Math.min(Math.floor(position), column.length - 2);
  return column[index] + (column[index + 1] - column[index]) * (position - index);
}

const flatRange = (angle: number, speed: number) => lookup(practiceFor(Math.round(angle)).range, speed);
const flightSeconds = (angle: number, speed: number) => lookup(practiceFor(Math.round(angle)).seconds, speed);

/** The slowest speed at which `reachOf` gets to the wanted reach, or the speed that reaches farthest if none does (a strong headwind can bend the curve back). */
function speedForReach(reachOf: (speed: number) => number, wanted: number): number {
  let farthest = { speed: MAX_SPEED, reach: -Infinity };
  for (let speed = MIN_SPEED; speed <= MAX_SPEED; speed += TRAINING_STEP) {
    const reach = reachOf(speed);
    if (reach >= wanted) return refineSpeed(reachOf, speed - TRAINING_STEP, speed, wanted);
    if (reach > farthest.reach) farthest = { speed, reach };
  }
  return farthest.speed;
}

function refineSpeed(reachOf: (speed: number) => number, below: number, above: number, wanted: number): number {
  let slow = Math.max(MIN_SPEED, below);
  let fast = above;
  for (let round = 0; round < 12; round++) {
    const middle = (slow + fast) / 2;
    if (reachOf(middle) < wanted) slow = middle;
    else fast = middle;
  }
  return fast;
}

/* ---- Temperament ---- */

type Temperament = {
  memory: number;
  /** The fraction of the way to its new estimate that it moves the gun each shot. */
  share: number;
  /** Degrees laid on over the elevation that just clears the highest ground in sight. */
  angleMargin: number;
  /** The flattest elevation it will use. */
  flattest: number;
  /** The first elevation is off by up to this many degrees either way. */
  angleSlop: number;
  /** How many degrees steeper it goes after a shell hit the near slope. */
  ridgeBump: number;
  /** Height in columns it wants to clear the ridge by. */
  clearance: number;
  /** Spread of the personal error in its wind rule, as a share of the rule. */
  windError: number;
  /** Spread of the personal error in its gun-height rule. */
  heightError: number;
  /** Relative spread in the speed it actually types. */
  speedSlip: number;
  /** Chance a round is aimed on a whim, and how far off the whim can be as a share of the distance. */
  wildChance: number;
  wildSpread: number;
  /** It never aims for less than this share of the distance to the enemy. */
  safeReach: number;
};

/**
 * How far one point of wind carries a shell that stays up for T seconds: a steady
 * drift of T/50 columns, plus a gathering push of T²/450: the wind keeps nudging the shell's speed, and the
 * program multiplies the speed it has by then by the whole time aloft.
 */
const windCarry = (seconds: number) => seconds / 50 + (seconds * seconds) / 450;

const CAUTIOUS: Temperament = {
  memory: 3, share: 0.6, angleMargin: 4, flattest: 55, angleSlop: 3, ridgeBump: 4, clearance: 15,
  windError: 0.2, heightError: 0.12, speedSlip: 0.01, wildChance: 0, wildSpread: 0, safeReach: 0.6,
};
const AGGRESSIVE: Temperament = {
  memory: 2, share: 1.15, angleMargin: 0, flattest: 40, angleSlop: 3, ridgeBump: 6, clearance: 6,
  windError: 0.25, heightError: 0.15, speedSlip: 0.004, wildChance: 0.04, wildSpread: 0.2, safeReach: 0.2,
};
const METHODICAL: Temperament = {
  memory: 4, share: 1, angleMargin: 3, flattest: 45, angleSlop: 2, ridgeBump: 4, clearance: 12,
  windError: 0.1, heightError: 0.08, speedSlip: 0.005, wildChance: 0, wildSpread: 0, safeReach: 0.3,
};

/** One gunner's own slant on the rules of thumb, fixed for the whole battle. */
type Habits = { windSense: number; heightSense: number };

function spreadAround(random: Random | undefined, spread: number): number {
  return random ? 1 + (random.next() - 0.5) * 2 * spread : 1;
}

/* ---- Reading the field ---- */

/** What a shell aimed at `angle` and `speed` is believed to reach: the practice range plus the rules of thumb for gun heights and wind. */
function believedReach(view: CommanderView, habits: Habits, angle: number, speed: number, wind: number): number {
  const drop = groundAt(view, view.ownX) - groundAt(view, view.enemyX);
  const heightGain = (habits.heightSense * drop) / Math.tan((angle * Math.PI) / 180);
  const windPush = directionOf(view) * wind * habits.windSense * windCarry(flightSeconds(angle, speed));
  return flatRange(angle, speed) + heightGain + windPush;
}

/** No gunner trusts a lob that hangs longer than this: past it the wind alone decides where the shell goes. */
const LONGEST_FLIGHT = 60;

/** The reach of a round the gunner is willing to fire; a lob that hangs too long counts for nothing. */
function plannedReach(view: CommanderView, habits: Habits, angle: number, speed: number): number {
  const seconds = flightSeconds(angle, speed);
  if (seconds > LONGEST_FLIGHT) return -Infinity;
  return believedReach(view, habits, angle, speed, view.wind);
}

/**
 * The elevation that just clears the highest ground between the guns, judged
 * the way an eye would: a parabola from the muzzle to the enemy gun, checked
 * against the ground every few columns on the way.
 */
function ridgeElevation(view: CommanderView, clearance: number): number {
  const reach = Math.abs(view.enemyX - view.ownX);
  const ownGround = groundAt(view, view.ownX);
  const drop = groundAt(view, view.enemyX) - ownGround;
  let steepest = 0;
  for (let along = 5; along <= 0.85 * reach; along += 3) {
    const share = along / reach;
    const rise = groundAt(view, view.ownX + directionOf(view) * along) - ownGround + clearance - drop * share * share;
    steepest = Math.max(steepest, rise / (along * (1 - share)));
  }
  return (Math.atan(steepest) * 180) / Math.PI;
}

/** How far along the line of fire the highest ground between the guns lies. */
function crestAlong(view: CommanderView): number {
  const reach = Math.abs(view.enemyX - view.ownX);
  let best = 0;
  for (let along = 1; along < reach; along++) {
    if (groundAt(view, view.ownX + directionOf(view) * along) > groundAt(view, view.ownX + directionOf(view) * best)) best = along;
  }
  return best;
}

/** How much higher the ground a few columns ahead must be for a landing to count as the near slope rather than a crater's edge. */
const SLOPE_RISE = 6;
const SLOPE_LOOKAHEAD = 8;

/** The shell came down short of the crest, on ground that climbs toward it. */
function struckSlope(view: CommanderView, shot: SeenShot): boolean {
  if (shot.landed.kind !== "x") return false;
  const direction = directionOf(view);
  const along = direction * (shot.landed.x - view.ownX);
  if (along <= 0 || along >= crestAlong(view)) return false;
  return groundAt(view, shot.landed.x + direction * SLOPE_LOOKAHEAD) > groundAt(view, shot.landed.x) + SLOPE_RISE;
}

type Observation = { reach: number; miss: number; struck: boolean; angle: number };

/** What each remembered shell was believed to reach and how far past the gun it fell; a shell stopped by the slope only says its reach was too little. */
function observations(view: CommanderView, habits: Habits, memory: number): Observation[] {
  return view.shots.slice(-memory).map((shot) => ({
    reach: believedReach(view, habits, shot.angle, shot.speed, shot.wind ?? view.wind),
    miss: overshootOf(view, shot.landed),
    struck: struckSlope(view, shot),
    angle: shot.angle,
  }));
}

/** Slope strikes at the steepest elevation can only be answered with more speed. */
const STRIKE_BOOST = 1.08;

/** Where its reach should go next: halfway between the nearest shell short and the nearest long, else the last one corrected by its miss. */
function estimateReach(seen: Observation[], distance: number): { from: number; to: number } {
  const last = seen[seen.length - 1];
  if (!last) return { from: distance, to: distance };
  const short = seen.filter((o) => o.miss < 0).sort((a, b) => b.reach - a.reach)[0];
  const long = seen.filter((o) => o.miss > 0 && (!short || o.reach > short.reach)).sort((a, b) => a.reach - b.reach)[0];
  if (short && long) return { from: last.reach, to: (short.reach + long.reach) / 2 };
  if (last.struck) return { from: last.reach, to: last.angle >= MAX_ANGLE ? last.reach * STRIKE_BOOST : last.reach };
  return { from: last.reach, to: last.reach - last.miss };
}

/** Two shells fired with almost the same reach, one well short and one well long, mean the ground between is in the way, not the speed. */
const STRADDLE_REACH_GAP = 6;
const STRADDLE_MISS_SUM = 25;

function straddlesTheGround(seen: Observation[], angle: number): boolean {
  const same = seen.filter((o) => o.angle === angle && !o.struck);
  const short = same.filter((o) => o.miss < 0);
  const long = same.filter((o) => o.miss > 0);
  return short.some((s) => long.some((l) => Math.abs(l.reach - s.reach) < STRADDLE_REACH_GAP && l.miss - s.miss > STRADDLE_MISS_SUM));
}

/* ---- The gunner ---- */

/** Under a strong headwind a long, high arc is blown back on itself; a gunner then lays the gun flatter until the distance can be made at all. */
const WIND_FLATTEN_STEP = 3;
const FLATTEST_IN_WIND = 30;

function farthestReach(view: CommanderView, habits: Habits, angle: number): number {
  let farthest = -Infinity;
  for (let speed = MIN_SPEED; speed <= MAX_SPEED; speed += 2 * TRAINING_STEP) {
    farthest = Math.max(farthest, plannedReach(view, habits, angle, speed));
  }
  return farthest;
}

/** A gunner will not flatten below the elevation that only just clears the ridge: a shell the wind spoils beats one the hill stops. */
function flattenForWind(view: CommanderView, habits: Habits, angle: number, wanted: number): number {
  const floor = Math.max(FLATTEST_IN_WIND, Math.ceil(ridgeElevation(view, 0)));
  let flatter = angle;
  while (flatter - WIND_FLATTEN_STEP >= floor && farthestReach(view, habits, flatter) < wanted) flatter -= WIND_FLATTEN_STEP;
  return flatter;
}

function chooseAngle(view: CommanderView, mood: Temperament, habits: Habits, seen: Observation[], wanted: number, random: Random | undefined): number {
  const last = view.shots[view.shots.length - 1];
  if (last && (struckSlope(view, last) || straddlesTheGround(seen, last.angle))) return Math.min(MAX_ANGLE, last.angle + mood.ridgeBump);
  if (last) return flattenForWind(view, habits, last.angle, wanted);
  const elevation = ridgeElevation(view, mood.clearance) + mood.angleMargin + (spreadAround(random, 1) - 1) * mood.angleSlop;
  return flattenForWind(view, habits, Math.round(clamp(elevation, mood.flattest, MAX_ANGLE)), wanted);
}

function chooseReach(view: CommanderView, mood: Temperament, seen: Observation[], random: Random | undefined): number {
  const { from, to } = estimateReach(seen, view.distance);
  let reach = from + mood.share * (to - from);
  if (random && random.next() < mood.wildChance) reach *= spreadAround(random, mood.wildSpread);
  return clamp(reach, mood.safeReach * view.distance, 3 * view.distance);
}

function gunner(mood: Temperament, random?: Random): Commander {
  const habits: Habits = { windSense: spreadAround(random, mood.windError), heightSense: spreadAround(random, mood.heightError) };
  return (view) => {
    const seen = observations(view, habits, mood.memory);
    const wanted = chooseReach(view, mood, seen, random);
    const angle = chooseAngle(view, mood, habits, seen, wanted, random);
    const speed = speedForReach((trial) => plannedReach(view, habits, angle, trial), wanted);
    const typed = speed * spreadAround(random, mood.speedSlip);
    return { angle, speed: roundTo(clamp(typed, MIN_SPEED, MAX_SPEED), 0.1) };
  };
}

/** Steep angles, three shells of memory, and only part of each correction; it will not lob a shell that a headwind could bring home. */
export const cautious = (memory = CAUTIOUS.memory, random?: Random): Commander => gunner({ ...CAUTIOUS, memory }, random);

/** Flat angles, two shells of memory, over-corrects, and now and then fires on a whim. */
export const aggressive = (memory = AGGRESSIVE.memory, random?: Random): Commander => gunner({ ...AGGRESSIVE, memory }, random);

/** A clean bracket-and-halve with four shells of memory: the strongest of the three. */
export const methodical = (memory = METHODICAL.memory, random?: Random): Commander => gunner({ ...METHODICAL, memory }, random);

export function commanderById(id: CommanderId, random?: Random): Commander {
  if (id === "cautious") return cautious(undefined, random);
  if (id === "aggressive") return aggressive(undefined, random);
  return methodical(undefined, random);
}

/** The speed bracket a patient person would work: one elevation for the whole battle, then halve between the last shell short and the last long. */
export function scriptedPlayer(): Commander {
  const noHabits: Habits = { windSense: 0, heightSense: 0 };
  return (view) => {
    const first = view.shots[0];
    const angle = first ? first.angle : Math.round(clamp(ridgeElevation(view, 15) + 5, 45, MAX_ANGLE));
    const shortShot = [...view.shots].reverse().find((shot) => overshootOf(view, shot.landed) < 0);
    const longShot = [...view.shots].reverse().find((shot) => overshootOf(view, shot.landed) > 0);
    const last = view.shots[view.shots.length - 1];
    let speed: number;
    if (!last) speed = speedForReach((trial) => believedReach(view, noHabits, angle, trial, 0), view.distance);
    else if (shortShot && longShot && shortShot.speed < longShot.speed) speed = (shortShot.speed + longShot.speed) / 2;
    else speed = last.speed * (overshootOf(view, last.landed) < 0 ? 1.15 : 0.87);
    return { angle, speed: roundTo(clamp(speed, MIN_SPEED, MAX_SPEED), 0.1) };
  };
}

function landingOf(shot: ShotRecord): Landing {
  return shot.end.kind === "lost" ? { kind: "lost", edge: shot.end.edge } : { kind: "x", x: shot.end.x };
}

/** What the given side's gunner can read off the screen at this moment. */
export function commanderView(battle: Battle, side: Side): CommanderView {
  const [left, right] = battle.field.bases;
  const own = side === 0 ? left : right;
  const enemy = side === 0 ? right : left;
  return {
    side,
    ownX: own,
    enemyX: enemy,
    distance: roundTo(Math.abs(enemy - own), 5),
    wind: battle.wind,
    arrow: battle.wind < 1 ? "left" : "right",
    heights: Array.from(battle.field.heights),
    shots: battle.shots.filter((shot) => shot.side === side).map((shot) => ({ angle: shot.angle, speed: shot.speed, landed: landingOf(shot), wind: shot.wind })),
  };
}
