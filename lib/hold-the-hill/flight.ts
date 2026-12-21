import { bint, single, subscript } from "./basic";
import type { Rules } from "./rules";

/*
 * One shell, from the muzzle to wherever it comes down. The step arithmetic is
 * the program's own, single precision all the way. Nothing here changes the
 * ground: a crater comes back as data for the battle to apply.
 */

export type FlightStep = { t: number; x: number; y: number };

export type Crater = { at: number; drops: { index: number; depth: number }[] };

export type FlightEnd =
  | { kind: "lost"; x: number; edge: "left" | "right" }
  | { kind: "own-base" | "direct-hit"; x: number; y: number }
  | {
      kind: "miss";
      x: number;
      y: number;
      crater: Crater | null;
      /** Present when the burst was close enough to the enemy base to cost it men. */
      nearMiss: { distance: number; killed: number; decisive: boolean } | null;
    };

export type FlightInput = {
  heights: Float64Array;
  bases: [number, number];
  side: 0 | 1;
  angle: number;
  speed: number;
  wind: number;
  /** The firing company's strength; at or below the misfire limit the gun cannot aim. */
  men: number;
  /** The other company's strength, which a near miss thins. */
  enemyMen: number;
  rules: Rules;
};

export type FlightResult = {
  steps: FlightStep[];
  end: FlightEnd;
  misfire: boolean;
  /** The wind after the shot: a misfire leaves it set to 1. */
  windAfter: number;
};

/** A shell that never lands or leaves the field (only possible with absurd inputs) is cut off here. */
const STEP_LIMIT = 20000;

const MISFIRE_WIND = 1;

/** The ground height under a shell, which may be anywhere between columns. */
const groundAt = (heights: Float64Array, x: number) => heights[subscript(x)];

export function craterAt(x: number, rules: Rules): Crater {
  const first = -(rules.crater.profile.length - 1) / 2;
  const drops = rules.crater.profile.map((depth, i) => ({ index: subscript(single(x + (first + i))), depth }));
  return { at: x, drops };
}

/** Whether a burst at (x, y) leaves a crater: not at the field's edges, not on very low ground. */
function digsCrater(x: number, y: number, rules: Rules): boolean {
  const { edge, scale, lowGround } = rules.crater;
  if (x < edge || x > rules.width - edge) return false;
  return single(scale - y) <= lowGround;
}

export function nearMissOf(x: number, enemyBase: number, enemyMen: number, rules: Rules) {
  const distance = single(Math.abs(single(x - enemyBase)));
  if (distance > rules.nearMiss.radius) return null;
  const killed = bint(single(enemyMen / single(2 * distance)));
  return { distance, killed, decisive: enemyMen - killed < rules.nearMiss.directHitBelow };
}

export function flyShell(input: FlightInput): FlightResult {
  const { heights, bases, side, rules } = input;
  const { flight } = rules;
  const own = bases[side];
  const enemyBase = bases[side === 0 ? 1 : 0];

  const misfire = input.men <= rules.misfireAtOrBelow;
  const angle = misfire ? 90 : input.angle;
  const speed = misfire ? 0 : single(input.speed / flight.speedScale);
  const wind = misfire ? MISFIRE_WIND : input.wind;

  const fromVertical = single(90 - angle);
  const aim = side === 0 ? fromVertical : -fromVertical;
  const startX = own;
  const startY = heights[own];
  const turn = single(aim * rules.degree);
  let sideways = single(single(Math.sin(turn)) * speed);
  const upward = single(single(Math.cos(turn)) * speed);

  const steps: FlightStep[] = [];
  let t = 0;
  for (let n = 0; n < STEP_LIMIT; n++) {
    t = single(t + flight.step);
    sideways = single(sideways + single(single(sideways + wind) / flight.windNudge));
    const drift = single(sideways + single(wind / flight.windDrift));
    const x = single(startX + single(drift * t));
    if (x < 1 || x > rules.width) {
      return { steps, end: { kind: "lost", x, edge: x < 1 ? "left" : "right" }, misfire, windAfter: wind };
    }
    const y = single(startY + single(single(upward - single(t / flight.gravity)) * t));
    steps.push({ t, x, y });
    if (single(y - groundAt(heights, x)) >= 1) continue;

    if (Math.abs(single(x - own)) < 1 && t > 0.5) return { steps, end: { kind: "own-base", x, y }, misfire, windAfter: wind };
    if (Math.abs(single(x - enemyBase)) < 1) return { steps, end: { kind: "direct-hit", x, y }, misfire, windAfter: wind };
    if (t < 0.5) continue;

    const crater = digsCrater(x, y, rules) ? craterAt(x, rules) : null;
    const nearMiss = nearMissOf(x, enemyBase, input.enemyMen, rules);
    return { steps, end: { kind: "miss", x, y, crater, nearMiss }, misfire, windAfter: wind };
  }
  return { steps, end: { kind: "lost", x: steps[steps.length - 1]?.x ?? startX, edge: "right" }, misfire, windAfter: wind };
}
