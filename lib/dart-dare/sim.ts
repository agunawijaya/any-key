import type { Rng } from "@/lib/kit/rng";
import { clutchChoice } from "./rivals";
import { recordThrow, startMatch, throwStream, type MatchState, type Seat } from "./match";
import { ORIGINAL_ODDS, RING_POINTS, type Points, type ThrowStyle } from "./odds";

/*
 * Simulations on the 1978 odds, for the check script and NOTES.md: how many
 * darts each way of playing needs to reach 200, and who wins when they meet.
 * A policy sees the match and picks a throw; the dart lands by the odds, as
 * it does for any player with average timing.
 */

export type Policy = { name: string; choose: (state: MatchState, rng: Rng) => ThrowStyle };

export const POLICIES: Record<"fast" | "controlled" | "underarm" | "clutch", Policy> = {
  fast: { name: "Always Fast", choose: () => "fast" },
  controlled: { name: "Always Controlled", choose: () => "controlled" },
  underarm: { name: "Always Underarm", choose: () => "underarm" },
  clutch: { name: "Clutch", choose: (state) => clutchChoice(state) },
};

/** A dart by the odds alone. */
export function rollPoints(style: ThrowStyle, rng: Rng): Points {
  const odds = ORIGINAL_ODDS[style];
  let roll = rng.float() * 100;
  for (const points of RING_POINTS) {
    roll -= odds[points];
    if (roll < 0) return points;
  }
  return 0;
}

const seat = (name: string): Seat => ({ kind: "human", name, colour: "#000" });

/** Plays one game to the end; returns the final state. */
export function playOut(policies: Policy[], seed: string, target?: number): MatchState {
  let state = startMatch({ seats: policies.map((p) => seat(p.name)), seed, target });
  while (!state.winners) {
    const rng = throwStream(state);
    const style = policies[state.turn].choose(state, rng);
    state = recordThrow(state, style, rollPoints(style, rng.fork("odds")));
  }
  return state;
}

/** Darts needed to reach the target alone, for each of `n` games. */
export function soloThrows(policy: Policy, n: number, seed: string, target?: number): number[] {
  return Array.from({ length: n }, (_, i) => playOut([policy], `${seed}/${i}`, target).log.length);
}

/**
 * Share of wins for each seat over `n` games, seat order rotated every game
 * so nobody keeps the first dart. A shared win counts as a fraction.
 */
export function winShares(policies: Policy[], n: number, seed: string): number[] {
  const wins = policies.map(() => 0);
  for (let i = 0; i < n; i++) {
    const shift = i % policies.length;
    const order = policies.map((_, k) => (k + shift) % policies.length);
    const state = playOut(
      order.map((k) => policies[k]),
      `${seed}/${i}`,
    );
    const winners = state.winners ?? [];
    for (const w of winners) wins[order[w]] += 1 / winners.length;
  }
  return wins.map((w) => w / n);
}

