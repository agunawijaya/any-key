/*
 * Arena: the pit in real time. The kid runs freely inside the round pit and
 * the rabbit pounces, round after round. Each round the rabbit watches and
 * hops a little, tenses (it stops and stares), crouches with its ears flat
 * while its shadow target blooms where it will land, then leaps and lands. After a
 * landing the pip row shows the chance it goes again at once, as in the 1970s
 * game; a chained pounce comes faster. Ten rounds survived and the kid is out.
 *
 * The rabbit changes its ways as the rounds go by (plain, then the jumper,
 * the stalker and the clever one), and some arenas have burrows to duck into
 * and carrot patches: a tossed carrot is a decoy the rabbit can't resist.
 *
 * Pure rules, no DOM: `stepArena` advances one fixed tick and returns what
 * happened, so screens, bots and checks all run the same game. Every random
 * draw comes from the `rand` the caller passes in.
 */

import type { Temperament } from "./tactics";

export type Vec = { x: number; y: number };

export type ArenaMode = "survival" | "endless" | "daily";
export type ArenaDifficulty = "gentle" | "normal" | "fierce";

/** One simulation tick. Screens run as many as the frame needs, so input lands within a frame. */
export const TICK = 1 / 120;

/** The Arena's pit: smaller than the turn-based one, so everyone in it is drawn bigger. */
export const ARENA_PIT = 7;
/** How far from the middle the kid's feet can go; the floor is painted a little wider. */
export const ARENA_RADIUS = 6.9;

export const RUN_SPEED = 4.3;

export const DASH = {
  speed: 17,
  /** Seconds the dash lasts; the kid slips under anything that lands meanwhile. */
  time: 0.15,
  cooldown: 1.25,
  /** A dash pressed this long before the cooldown ends still goes, the moment it can. */
  buffer: 0.12,
  /** A dash pressed this long after a landing that would have caught the kid still gets them out. */
  coyote: 0.08,
};

/** The landing catches the kid when their feet are this close to where it lands; the shadow is drawn wider. */
export const CATCH_RADIUS = 1.35;
/** A landing this close that misses is a near miss. */
export const NEAR_RADIUS = 2.4;
/** The rabbit's body: walking into it pushes the kid round it; a dash goes straight through its legs. */
const BODY_RADIUS = 0.75;

/** Within this distance of an open burrow, a kid who stops runs down into it. */
export const BURROW_RADIUS = 0.6;
/** Seconds a kid can stay down a burrow before they must climb out; climbing out caves it in. */
export const BURROW_HOLD = 3;
/** Running this close to a carrot patch pulls its carrot up. */
const PATCH_RADIUS = 0.6;
/** How far a carrot flies when tossed. */
export const TOSS_LENGTH = 2.6;
const CARRY = 2;
/** Seconds the rabbit sits munching a carrot it pounced on: the round's pouncing is over. */
const EAT_TIME = 1.6;

/** How each kind of rabbit hunts. */
type Hunter = {
  /** The share of the kid's running it allows for when it aims: 0 aims at the feet, 1 where they will be. */
  lead: number;
  /** The furthest it can pounce. */
  reach: number;
  /** Seconds it stops and stares before it crouches, at the first pounce of a round: a warning with no aim in it. */
  tense: number;
  /** The chance of going again after k pounces this round. */
  chain: (k: number) => number;
};

export const HUNTERS: Record<Temperament, Hunter> = {
  plain: { lead: 0.6, reach: 7.5, tense: 0.35, chain: (k) => 1 / (k + 1) },
  jumper: { lead: 0.6, reach: 7.5, tense: 0.3, chain: (k) => 1 / (Math.ceil(k / 2) + 1) },
  stalker: { lead: 0.35, reach: 12, tense: 0.5, chain: () => 0 },
  clever: { lead: 1, reach: 8, tense: 0.35, chain: (k) => 1 / (Math.ceil(k / 2) + 1) },
};

/**
 * Seconds the rabbit stays crouched with its shadow target showing, before it leaps: the reaction window, less
 * the leap's airtime. It shrinks from `first` to `last`
 * over the ten rounds, and in Endless keeps shrinking towards `floor`. `chain` is the odds' multiplier.
 */
export type Tuning = { first: number; last: number; floor: number; chain: number };

export const TUNING: Record<ArenaDifficulty, Tuning> = {
  gentle: { first: 0.65, last: 0.38, floor: 0.25, chain: 0.7 },
  normal: { first: 0.45, last: 0.2, floor: 0.1, chain: 1 },
  fierce: { first: 0.34, last: 0.14, floor: 0.06, chain: 1.15 },
};

export const ROUNDS = 10;

/** Chained pounces come faster: each one's tensing and window are this share of the one before. */
const CHAIN_HASTE = 0.78;
/** Seconds the pip row shows the odds before the rabbit goes again or sits back. */
export const ODDS_TIME = 0.5;
const REST_TIME = 0.9;
const WATCH_TIME = { min: 1.5, max: 2.6 };
const HOP = { time: 0.32, length: 1.2, keepAway: 3.8 };

/** The leap's airtime for a pounce this long. */
export const flightTime = (length: number) => 0.24 + 0.022 * length;

export type RabbitPhase = "watch" | "hop" | "tense" | "crouch" | "leap" | "odds" | "eat" | "rest";

/** An arena's floor: where the burrows and the carrot patches are. */
export type ArenaLayout = { id: string; name: string; burrows: Vec[]; patches: Vec[] };

export const LAYOUTS: ArenaLayout[] = [
  { id: "open", name: "The Open Pit", burrows: [], patches: [] },
  { id: "warren", name: "The Warren", burrows: [{ x: -3.6, y: 1.2 }, { x: 3.4, y: 2.4 }, { x: 0.4, y: -4 }], patches: [] },
  { id: "garden", name: "The Kitchen Garden", burrows: [], patches: [{ x: -2.2, y: -3.2 }, { x: 3.6, y: -1 }, { x: -3.4, y: 3 }] },
  { id: "mixed", name: "Burrows and Carrots", burrows: [{ x: -4, y: -1.6 }, { x: 3.8, y: 1.8 }], patches: [{ x: 0.2, y: 4.2 }, { x: 1, y: -4.2 }] },
];

export const layoutById = (id: string) => LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0];

/** Who the rabbit is, round by round, in Survival and the first ten rounds of Endless. */
export const SURVIVAL_ROSTER: Temperament[] = ["plain", "plain", "plain", "jumper", "jumper", "stalker", "stalker", "clever", "clever", "clever"];

/** A game to play: its mode, how fierce, its floor, and the rabbit in each round. */
export type ArenaPlan = {
  mode: ArenaMode;
  difficulty: ArenaDifficulty;
  layout: ArenaLayout;
  /** The rabbit's ways in rounds 1, 2, 3…; past the end it keeps the last one's. */
  roster: Temperament[];
};

export type Burrow = { at: Vec; open: boolean };

export type ArenaRabbit = {
  temperament: Temperament;
  at: Vec;
  phase: RabbitPhase;
  /** Seconds into the phase, and how long it lasts. */
  clock: number;
  length: number;
  /** Where a hop or pounce took off from, and where it comes down. */
  from: Vec;
  target: Vec;
  /** Pounces so far this round. */
  pounces: number;
  /** The odds shown after the last landing: one pip in `pips` is the chance it goes again. */
  pips: number;
  chained: boolean;
  /** The kid has already dashed under this pounce, so it counts once. */
  slipped: boolean;
  /** Hops left before it crouches. */
  hops: number;
  facing: 1 | -1;
};

export type ArenaPlayer = {
  at: Vec;
  /** Down a burrow: the index of the burrow, and seconds left before the kid must climb out. */
  hidden: { burrow: number; left: number } | null;
  carrots: number;
  /** Where the kid is running, in pit units a second. */
  velocity: Vec;
  facing: 1 | -1;
  /** Seconds left in a dash, and its direction. */
  dashing: number;
  dashDirection: Vec;
  /** Seconds until the next dash. */
  cooldown: number;
  /** A dash pressed early, waiting for the cooldown: seconds it keeps waiting. */
  queued: number;
};

export type ArenaOutcome = "caught" | "survived";

export type ArenaState = {
  mode: ArenaMode;
  difficulty: ArenaDifficulty;
  plan: ArenaPlan;
  burrows: Burrow[];
  /** Carrot patches, and whether each still has its carrot. */
  patches: { at: Vec; full: boolean }[];
  /** Carrots lying on the floor, tossed by the kid. */
  carrots: Vec[];
  time: number;
  /** The round being played, from 1. */
  round: number;
  player: ArenaPlayer;
  rabbit: ArenaRabbit;
  /** A landing that would have caught the kid, held open for a coyote dash: seconds left. */
  pendingCatch: number;
  outcome: ArenaOutcome | null;
  stats: { nearMisses: number; dashes: number; underLegs: number; closeShaves: number; pounces: number; longestChain: number; carrotsEaten: number; burrowsUsed: number };
};

export type ArenaInput = {
  /** Where the player wants to run: length up to 1. */
  move: Vec;
  /** True on the tick a dash is asked for. */
  dash: boolean;
  /** True on the tick a carrot toss is asked for. */
  toss?: boolean;
};

export type ArenaEvent =
  | { kind: "hop" }
  | { kind: "tense"; chained: boolean }
  | { kind: "crouch" }
  | { kind: "leap" }
  | { kind: "land"; miss: number }
  | { kind: "near"; miss: number }
  | { kind: "under-legs" }
  | { kind: "close-shave" }
  | { kind: "odds"; pips: number }
  | { kind: "again" }
  | { kind: "sit-back" }
  | { kind: "round"; round: number }
  | { kind: "dash" }
  | { kind: "pick" }
  | { kind: "toss"; to: Vec }
  | { kind: "eat" }
  | { kind: "hide" }
  | { kind: "climb-out" }
  | { kind: "cave-in"; burrow: number }
  | { kind: "caught" }
  | { kind: "survived" };

const still: Vec = { x: 0, y: 0 };

/** A plan with the usual roster on the given floor. */
export function arenaPlan(mode: ArenaMode, difficulty: ArenaDifficulty, layout: ArenaLayout = LAYOUTS[0], roster: Temperament[] = SURVIVAL_ROSTER): ArenaPlan {
  return { mode, difficulty, layout, roster };
}

export function startArena(plan: ArenaPlan, rand: () => number = Math.random): ArenaState {
  const rabbitAt = { x: -2.8, y: 2.4 };
  const state: ArenaState = {
    mode: plan.mode,
    difficulty: plan.difficulty,
    plan,
    burrows: plan.layout.burrows.map((at) => ({ at, open: true })),
    patches: plan.layout.patches.map((at) => ({ at, full: true })),
    carrots: [],
    time: 0,
    round: 1,
    player: { at: { x: 2, y: -2 }, hidden: null, carrots: 0, velocity: still, facing: 1, dashing: 0, dashDirection: { x: 1, y: 0 }, cooldown: 0, queued: 0 },
    rabbit: { temperament: rosterAt(plan, 1), at: rabbitAt, phase: "watch", clock: 0, length: 1.4, from: rabbitAt, target: rabbitAt, pounces: 0, pips: 0, chained: false, slipped: false, hops: 1, facing: 1 },
    pendingCatch: 0,
    outcome: null,
    stats: { nearMisses: 0, dashes: 0, underLegs: 0, closeShaves: 0, pounces: 0, longestChain: 0, carrotsEaten: 0, burrowsUsed: 0 },
  };
  beginRound(state, rand);
  return state;
}

/** The rabbit's ways in a round. */
export const rosterAt = (plan: ArenaPlan, round: number): Temperament => plan.roster[Math.min(round, plan.roster.length) - 1];

/** The reaction window for this round, before any chain haste. */
export function windowFor(difficulty: ArenaDifficulty, round: number): number {
  const t = TUNING[difficulty];
  if (round <= ROUNDS) return t.first + ((t.last - t.first) * (round - 1)) / (ROUNDS - 1);
  // Past ten (Endless), the window keeps closing, halving its distance to the floor every ten rounds.
  return t.floor + (t.last - t.floor) * 0.5 ** ((round - ROUNDS) / 10);
}

/** The chance the rabbit goes again after `k` pounces this round. */
export function chainChance(state: ArenaState, k: number): number {
  return Math.min(0.9, HUNTERS[state.rabbit.temperament].chain(k) * TUNING[state.difficulty].chain);
}

/** Advances the game one tick. */
export function stepArena(state: ArenaState, input: ArenaInput, rand: () => number): ArenaEvent[] {
  const events: ArenaEvent[] = [];
  if (state.outcome) return events;
  state.time += TICK;
  movePlayer(state, input, events);
  if (state.pendingCatch > 0) {
    if (state.player.dashing > 0) {
      state.pendingCatch = 0;
      state.stats.closeShaves++;
      events.push({ kind: "close-shave" });
    } else {
      state.pendingCatch -= TICK;
      if (state.pendingCatch <= 0) {
        state.outcome = "caught";
        events.push({ kind: "caught" });
        return events;
      }
    }
  }
  moveRabbit(state, rand, events);
  return events;
}

/* ---------- The kid ---------- */

function movePlayer(state: ArenaState, input: ArenaInput, events: ArenaEvent[]) {
  const p = state.player;
  p.cooldown = Math.max(0, p.cooldown - TICK);
  p.queued = Math.max(0, p.queued - TICK);
  if (input.dash) p.queued = DASH.buffer;
  const wish = clampLength(input.move, 1);
  const moving = Math.hypot(wish.x, wish.y) > 0.15;
  if (p.hidden) {
    // Down a burrow: still until the kid moves, dashes or runs out of time; then out, and the burrow caves in.
    p.hidden.left -= TICK;
    p.velocity = still;
    if (!moving && p.queued <= 0 && p.hidden.left > 0) return;
    climbOut(state, events);
  }
  if (input.toss && p.carrots > 0 && p.dashing <= 0) tossCarrot(state, wish, events);
  if (p.queued > 0 && p.cooldown <= 0 && p.dashing <= 0) {
    const length = Math.hypot(wish.x, wish.y);
    p.dashDirection = length > 0.1 ? { x: wish.x / length, y: wish.y / length } : { x: p.facing, y: 0 };
    p.dashing = DASH.time;
    p.cooldown = DASH.cooldown;
    p.queued = 0;
    state.stats.dashes++;
    events.push({ kind: "dash" });
  }
  const before = p.at;
  if (p.dashing > 0) {
    p.dashing = Math.max(0, p.dashing - TICK);
    p.velocity = { x: p.dashDirection.x * DASH.speed, y: p.dashDirection.y * DASH.speed };
  } else {
    // No inertia: the kid answers the stick at once.
    p.velocity = { x: wish.x * RUN_SPEED, y: wish.y * RUN_SPEED };
  }
  p.at = keepInside({ x: p.at.x + p.velocity.x * TICK, y: p.at.y + p.velocity.y * TICK }, ARENA_RADIUS);
  if (Math.abs(p.velocity.x) > 0.3) p.facing = p.velocity.x > 0 ? 1 : -1;
  pickCarrots(state, events);
  if (!moving && p.dashing <= 0) {
    const burrow = state.burrows.findIndex((b) => b.open && distance(b.at, p.at) < BURROW_RADIUS);
    if (burrow >= 0) {
      p.hidden = { burrow, left: BURROW_HOLD };
      p.at = { ...state.burrows[burrow].at };
      state.stats.burrowsUsed++;
      events.push({ kind: "hide" });
      return;
    }
  }

  const r = state.rabbit;
  if (p.dashing > 0) {
    // Straight under the rabbit, on the ground or in the air over the kid: once a pounce.
    if (!r.slipped && r.pounces + (r.phase === "leap" ? 1 : 0) > 0 && segmentDistance(before, p.at, r.at) < BODY_RADIUS) {
      r.slipped = true;
      state.stats.underLegs++;
      events.push({ kind: "under-legs" });
    }
    return;
  }
  if (r.phase === "leap" || r.phase === "hop") return;
  // Walking into the rabbit: slide round it.
  const dx = p.at.x - r.at.x;
  const dy = p.at.y - r.at.y;
  const d = Math.hypot(dx, dy);
  if (d < BODY_RADIUS && d > 1e-6) p.at = keepInside({ x: r.at.x + (dx / d) * BODY_RADIUS, y: r.at.y + (dy / d) * BODY_RADIUS }, ARENA_RADIUS);
}

function climbOut(state: ArenaState, events: ArenaEvent[]) {
  const p = state.player;
  const burrow = p.hidden!.burrow;
  p.hidden = null;
  state.burrows[burrow].open = false;
  events.push({ kind: "climb-out" }, { kind: "cave-in", burrow });
}

function pickCarrots(state: ArenaState, events: ArenaEvent[]) {
  const p = state.player;
  for (const patch of state.patches) {
    if (patch.full && p.carrots < CARRY && distance(patch.at, p.at) < PATCH_RADIUS) {
      patch.full = false;
      p.carrots++;
      events.push({ kind: "pick" });
    }
  }
}

/** A carrot thrown ahead, the way the kid is running or facing, to land a few lengths off. */
function tossCarrot(state: ArenaState, wish: Vec, events: ArenaEvent[]) {
  const p = state.player;
  const length = Math.hypot(wish.x, wish.y);
  const dir = length > 0.15 ? { x: wish.x / length, y: wish.y / length } : { x: p.facing, y: 0 };
  const to = keepInside({ x: p.at.x + dir.x * TOSS_LENGTH, y: p.at.y + dir.y * TOSS_LENGTH }, ARENA_RADIUS - 0.3);
  p.carrots--;
  state.carrots.push(to);
  events.push({ kind: "toss", to });
}

/* ---------- The rabbit ---------- */

function beginRound(state: ArenaState, rand: () => number) {
  const r = state.rabbit;
  r.temperament = rosterAt(state.plan, state.round);
  r.pounces = 0;
  r.pips = 0;
  r.chained = false;
  r.hops = 1 + Math.floor(rand() * 2);
  enter(r, "watch", WATCH_TIME.min + rand() * (WATCH_TIME.max - WATCH_TIME.min));
}

function enter(r: ArenaRabbit, phase: RabbitPhase, length: number) {
  r.phase = phase;
  r.clock = 0;
  r.length = length;
}

/** How long the tensing and the window last for the next pounce: chained pounces come faster. */
function pace(state: ArenaState) {
  const haste = CHAIN_HASTE ** state.rabbit.pounces;
  return { tense: HUNTERS[state.rabbit.temperament].tense * haste, window: windowFor(state.difficulty, state.round) * haste };
}

function moveRabbit(state: ArenaState, rand: () => number, events: ArenaEvent[]) {
  const r = state.rabbit;
  r.clock += TICK;
  const done = r.clock >= r.length;
  switch (r.phase) {
    case "watch":
      faceToward(r, state.player.at);
      if (!done) return;
      if (r.hops > 0) {
        r.hops--;
        r.from = r.at;
        r.target = hopTarget(state, rand);
        enter(r, "hop", HOP.time);
        events.push({ kind: "hop" });
      } else tense(state, events);
      return;
    case "hop": {
      const k = Math.min(1, r.clock / r.length);
      r.at = lerp(r.from, r.target, k);
      if (done) {
        r.at = r.target;
        enter(r, "watch", 0.25 + rand() * 0.35);
      }
      return;
    }
    case "tense":
      faceToward(r, state.player.at);
      if (done) {
        // The aim is taken once, as the crouch begins, and the shadow shows it. A carrot in reach comes first.
        r.target = carrotInReach(state) ?? aimPoint(state, pace(state).window);
        faceToward(r, r.target);
        enter(r, "crouch", pace(state).window);
        events.push({ kind: "crouch" });
      }
      return;
    case "crouch":
      if (done) {
        r.from = r.at;
        enter(r, "leap", flightTime(distance(r.from, r.target)));
        state.stats.pounces++;
        events.push({ kind: "leap" });
      }
      return;
    case "leap": {
      const k = Math.min(1, r.clock / r.length);
      r.at = lerp(r.from, r.target, k);
      if (done) land(state, rand, events);
      return;
    }
    case "odds":
      if (!done) return;
      if (r.chained) {
        events.push({ kind: "again" });
        tense(state, events);
      } else {
        enter(r, "rest", REST_TIME);
        events.push({ kind: "sit-back" });
      }
      return;
    case "eat":
      if (!done) return;
      enter(r, "rest", REST_TIME);
      events.push({ kind: "sit-back" });
      return;
    case "rest":
      if (!done) return;
      if (state.mode !== "endless" && state.round >= ROUNDS) {
        state.outcome = "survived";
        events.push({ kind: "survived" });
        return;
      }
      state.round++;
      events.push({ kind: "round", round: state.round });
      beginRound(state, rand);
      return;
  }
}

function tense(state: ArenaState, events: ArenaEvent[]) {
  const r = state.rabbit;
  r.slipped = false;
  enter(r, "tense", pace(state).tense);
  events.push({ kind: "tense", chained: r.pounces > 0 });
}

function land(state: ArenaState, rand: () => number, events: ArenaEvent[]) {
  const r = state.rabbit;
  const p = state.player;
  r.at = r.target;
  r.pounces++;
  state.stats.longestChain = Math.max(state.stats.longestChain, r.pounces);
  const miss = distance(p.at, r.at);
  events.push({ kind: "land", miss });
  // A landing on a burrow caves it in, with the kid safe underneath, who climbs out beside it.
  const burrow = state.burrows.findIndex((b) => b.open && distance(b.at, r.at) < CATCH_RADIUS);
  const underground = p.hidden !== null;
  if (burrow >= 0) {
    if (p.hidden?.burrow === burrow) {
      climbOut(state, events);
      const away = distance(p.at, r.at) > 0.01 ? p.at : { x: p.at.x + 1, y: p.at.y };
      const dx = away.x - r.at.x;
      const dy = away.y - r.at.y;
      const d = Math.hypot(dx, dy) || 1;
      p.at = keepInside({ x: r.at.x + (dx / d) * (CATCH_RADIUS + 0.2), y: r.at.y + (dy / d) * (CATCH_RADIUS + 0.2) }, ARENA_RADIUS);
      state.stats.closeShaves++;
      events.push({ kind: "close-shave" });
    } else {
      state.burrows[burrow].open = false;
      events.push({ kind: "cave-in", burrow });
    }
  }
  // A carrot under the paws: it eats, and the round's pouncing is over.
  const carrot = state.carrots.findIndex((c) => distance(c, r.at) < CATCH_RADIUS);
  const onKid = miss < CATCH_RADIUS && !underground && p.dashing <= 0;
  if (carrot >= 0 && !onKid) {
    state.carrots.splice(carrot, 1);
    state.stats.carrotsEaten++;
    enter(r, "eat", EAT_TIME);
    events.push({ kind: "eat" });
    return;
  }
  // Safe below ground, the kid is neither caught nor nearly caught. Mid-dash under the paws is the closest shave there is.
  if (onKid) state.pendingCatch = DASH.coyote;
  else if (!underground && miss < NEAR_RADIUS) {
    state.stats.nearMisses++;
    events.push({ kind: "near", miss });
  }
  r.pips = r.pounces + 1;
  r.chained = rand() < chainChance(state, r.pounces);
  enter(r, "odds", ODDS_TIME);
  events.push({ kind: "odds", pips: r.pips });
}

/** The nearest tossed carrot the rabbit can reach, if any: it can't resist one. */
function carrotInReach(state: ArenaState): Vec | null {
  const r = state.rabbit;
  const reach = HUNTERS[r.temperament].reach;
  let best: Vec | null = null;
  for (const c of state.carrots) if (distance(c, r.at) <= reach && (!best || distance(c, r.at) < distance(best, r.at))) best = c;
  return best ? { ...best } : null;
}

/** Where the rabbit means to land: where the kid will be by then, as far as this rabbit allows for running. */
function aimPoint(state: ArenaState, window: number): Vec {
  const r = state.rabbit;
  const p = state.player;
  const hunter = HUNTERS[r.temperament];
  const ahead = window + flightTime(distance(r.at, p.at));
  const lead = p.dashing > 0 ? 0 : hunter.lead;
  let aim = keepInside({ x: p.at.x + p.velocity.x * ahead * lead, y: p.at.y + p.velocity.y * ahead * lead }, ARENA_RADIUS);
  const dx = aim.x - r.at.x;
  const dy = aim.y - r.at.y;
  const d = Math.hypot(dx, dy);
  if (d > hunter.reach) aim = { x: r.at.x + (dx / d) * hunter.reach, y: r.at.y + (dy / d) * hunter.reach };
  return aim;
}

/** A little harmless hop that keeps the rabbit a few lengths from the kid, edging round them. */
function hopTarget(state: ArenaState, rand: () => number): Vec {
  const r = state.rabbit;
  const p = state.player.at;
  const away = Math.atan2(r.at.y - p.y, r.at.x - p.x) + (rand() - 0.5) * 1.4;
  const want = { x: p.x + Math.cos(away) * HOP.keepAway, y: p.y + Math.sin(away) * HOP.keepAway };
  const dx = want.x - r.at.x;
  const dy = want.y - r.at.y;
  const d = Math.hypot(dx, dy) || 1;
  const step = Math.min(HOP.length, d);
  return keepInside({ x: r.at.x + (dx / d) * step, y: r.at.y + (dy / d) * step }, ARENA_RADIUS - 0.5);
}

function faceToward(r: ArenaRabbit, at: Vec) {
  if (Math.abs(at.x - r.at.x) > 0.2) r.facing = at.x > r.at.x ? 1 : -1;
}

/* ---------- Small geometry ---------- */

export const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);

const lerp = (a: Vec, b: Vec, k: number): Vec => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });

function clampLength(v: Vec, max: number): Vec {
  const length = Math.hypot(v.x, v.y);
  return length > max ? { x: (v.x / length) * max, y: (v.y / length) * max } : v;
}

function keepInside(v: Vec, radius: number): Vec {
  const length = Math.hypot(v.x, v.y);
  return length > radius ? { x: (v.x / length) * radius, y: (v.y / length) * radius } : v;
}

/** How close the segment from a to b passes to c. */
function segmentDistance(a: Vec, b: Vec, c: Vec): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length2 = dx * dx + dy * dy;
  const t = length2 === 0 ? 0 : Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / length2));
  return Math.hypot(a.x + dx * t - c.x, a.y + dy * t - c.y);
}
