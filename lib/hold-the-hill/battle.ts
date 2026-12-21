import { bint, msBasicRandom, randomizeSeed, single, type Random } from "./basic";
import { generateField, type Field } from "./field";
import { flyShell, type FlightEnd, type FlightStep } from "./flight";
import type { Rules } from "./rules";

/*
 * A battle from the first shot to the last, as immutable snapshots. The order of
 * events inside a turn follows the program: the shot is flown, a hit ends the
 * battle, otherwise the wind may change, the turn passes, and then both
 * companies lose a man to desertion before the next gun is laid.
 */

export type Side = 0 | 1;

/**
 * `scale` weakens or strengthens the battle's base wind (the seasons of the Long War use it).
 * Left out, the base wind is used as drawn and the random stream is untouched either way.
 */
export type WindChoice = { kind: "fixed"; scale?: number } | { kind: "varying"; level: number; scale?: number };

export type ShotRecord = {
  side: Side;
  angle: number;
  speed: number;
  wind: number;
  menBefore: [number, number];
  menAfter: [number, number];
  steps: FlightStep[];
  end: FlightEnd;
  misfire: boolean;
};

export type Outcome = { winner: Side; loser: Side; how: "direct-hit" | "near-miss" | "own-base" | "misfire" };

export type Aim = { angle: number; speed: number };

export type Battle = {
  rules: Rules;
  field: Field;
  men: [number, number];
  casualties: [number, number];
  deserted: [number, number];
  baseWind: number;
  wind: number;
  windChoice: WindChoice;
  /** Who fires next. */
  turn: Side;
  shots: ShotRecord[];
  lastAim: [Aim | null, Aim | null];
  outcome: Outcome | null;
  /** The wind rounded to zero where the 1982 program would have looped forever. */
  stalled: boolean;
};

/** Redraws are capped so a wind that cannot leave zero (or an unlucky streak) never hangs the engine. */
const WIND_REDRAW_LIMIT = 1000;

const other = (side: Side): Side => (side === 0 ? 1 : 0);

function levelOf(choice: WindChoice): number {
  return choice.kind === "varying" ? choice.level : 0;
}

/** The program's W: a whole number around the battle's base wind, spread by the difficulty level. */
function drawWind(random: Random, baseWind: number, level: number, rules: Rules): { wind: number; stalled: boolean } {
  for (let attempt = 0; attempt < WIND_REDRAW_LIMIT; attempt++) {
    const spread = single(single(single(level * 2) * random.next()) - level);
    const wind = bint(single(spread + baseWind));
    if (wind !== 0) return { wind, stalled: false };
    if (level === 0) return rules.stallOnZeroWind ? { wind: 0, stalled: true } : { wind: 1, stalled: false };
  }
  return rules.stallOnZeroWind ? { wind: 0, stalled: true } : { wind: 1, stalled: false };
}

/** The pause between turns: the gun count drops for both companies. */
function desert(battle: Battle): Battle {
  const loss = battle.rules.desertionPerShot;
  return {
    ...battle,
    men: [battle.men[0] - loss, battle.men[1] - loss],
    deserted: [battle.deserted[0] + loss, battle.deserted[1] + loss],
  };
}

/** The base wind as the program draws it; a scale is applied after the draw so the stream is the same with or without one. */
function drawBaseWind(random: Random, choice: WindChoice): number {
  const drawn = single(single(100 * random.next()) - 50);
  return choice.scale === undefined ? drawn : single(drawn * choice.scale);
}

/** `startMen` lets a campaign open a battle with companies that are not at full strength. */
export function startBattle(
  random: Random,
  rules: Rules,
  windChoice: WindChoice,
  firstSide: Side,
  carriedCasualties: [number, number] = [0, 0],
  startMen?: [number, number],
): Battle {
  const field = generateField(random, rules);
  const baseWind = drawBaseWind(random, windChoice);
  const drawn = drawWind(random, baseWind, levelOf(windChoice), rules);
  const fresh: Battle = {
    rules,
    field,
    men: startMen ?? [rules.startMen, rules.startMen],
    casualties: rules.keepTotals ? carriedCasualties : [0, 0],
    deserted: [0, 0],
    baseWind,
    wind: drawn.wind,
    windChoice,
    turn: firstSide,
    shots: [],
    lastAim: [null, null],
    outcome: null,
    stalled: drawn.stalled,
  };
  return desert(fresh);
}

/** Rounds are refused when either number is zero, as the program asked again. */
export const isValidAim = (aim: Aim) => aim.angle !== 0 && aim.speed !== 0 && Number.isFinite(aim.angle) && Number.isFinite(aim.speed);

function withCasualties(casualties: [number, number], side: Side, count: number): [number, number] {
  const next: [number, number] = [casualties[0], casualties[1]];
  next[side] += count;
  return next;
}

function applyCrater(field: Field, end: FlightEnd): Field {
  if (end.kind !== "miss" || !end.crater) return field;
  const heights = field.heights.slice();
  for (const { index, depth } of end.crater.drops) heights[index] = single(heights[index] - depth);
  return { ...field, heights };
}

/** The loser's remaining men are counted with its losses when the battle closes. */
function conclude(battle: Battle, loser: Side, how: Outcome["how"]): Battle {
  return {
    ...battle,
    casualties: withCasualties(battle.casualties, loser, battle.men[loser]),
    outcome: { winner: other(loser), loser, how },
  };
}

export function fire(battle: Battle, random: Random, aim: Aim): Battle {
  if (battle.outcome || battle.stalled || !isValidAim(aim)) return battle;
  const side = battle.turn;
  const foe = other(side);
  const angle = single(aim.angle);
  const speed = single(aim.speed);
  const flight = flyShell({
    heights: battle.field.heights,
    bases: battle.field.bases,
    side,
    angle,
    speed,
    wind: battle.wind,
    men: battle.men[side],
    enemyMen: battle.men[foe],
    rules: battle.rules,
  });

  let next: Battle = { ...battle, field: applyCrater(battle.field, flight.end), wind: flight.windAfter };
  const lastAim: [Aim | null, Aim | null] = [battle.lastAim[0], battle.lastAim[1]];
  lastAim[side] = { angle, speed };
  next = { ...next, lastAim };

  const end = flight.end;
  if (end.kind === "own-base") next = conclude(next, side, flight.misfire ? "misfire" : "own-base");
  else if (end.kind === "direct-hit") next = conclude(next, foe, "direct-hit");
  else if (end.kind === "miss" && end.nearMiss) {
    const men: [number, number] = [next.men[0], next.men[1]];
    men[foe] -= end.nearMiss.killed;
    next = { ...next, men, casualties: withCasualties(next.casualties, foe, end.nearMiss.killed) };
    if (end.nearMiss.decisive) next = conclude(next, foe, "near-miss");
  }

  const record: ShotRecord = {
    side,
    angle,
    speed,
    wind: battle.wind,
    menBefore: battle.men,
    menAfter: next.men,
    steps: flight.steps,
    end,
    misfire: flight.misfire,
  };
  next = { ...next, shots: [...battle.shots, record] };
  return next.outcome ? next : advanceTurn(next, random);
}

/** With varying wind the next shot sees a new wind; then the turn passes and desertion bites. */
function advanceTurn(battle: Battle, random: Random): Battle {
  let current = battle;
  if (battle.windChoice.kind === "varying") {
    const drawn = drawWind(random, battle.baseWind, battle.windChoice.level, battle.rules);
    current = { ...current, wind: drawn.wind, stalled: drawn.stalled };
  }
  return desert({ ...current, turn: other(battle.turn) });
}

/** The loser opens the next battle, except after a near-miss kill, where the winner does. */
export function nextFirstSide(outcome: Outcome): Side {
  return outcome.how === "near-miss" ? outcome.winner : outcome.loser;
}

/**
 * How the 1982 program opens: it reseeds from the clock's seconds (a number from 96 to 110, `rim`),
 * then draws one number to pick the first side. That formula always comes out as the left gun, so the right gun fires first.
 */
export function startWar1982(rim: number): { random: Random; firstSide: Side } {
  const random = msBasicRandom(randomizeSeed(rim));
  random.next();
  return { random, firstSide: 1 };
}
