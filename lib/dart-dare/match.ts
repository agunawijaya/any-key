import { createRng, type Rng } from "@/lib/kit/rng";
import type { Points, ThrowStyle } from "./odds";

/*
 * A game of Dart Dare: seats take one dart each per round, in order, until
 * the round in which somebody reaches the target. The round is always played
 * to the end, so the last seat gets its dart even when the first has already
 * crossed the line. Then the highest score at or over the target wins, and
 * equal scores share it, which is as close as we can come to 1978 announcing
 * everyone over 200.
 *
 * The state is plain data and every change returns a new one. Each dart's
 * randomness comes from the match seed and the dart's place (round and seat),
 * never from how many numbers were drawn before, so a daily hands the same
 * needle and the same rival darts to everybody.
 */

export const TARGET = 200;

export type SeatKind = { kind: "human" } | { kind: "cpu"; rival: RivalId };

export type RivalId = "daredevil" | "steady" | "wildcard" | "clutch";

export type Seat = SeatKind & { name: string; colour: string };

export type MatchConfig = {
  seats: Seat[];
  seed: string;
  target?: number;
};

export type ThrowEntry = {
  round: number;
  seat: number;
  style: ThrowStyle;
  points: Points;
  /** The seat's score after this dart. */
  total: number;
};

export type MatchState = {
  config: MatchConfig;
  target: number;
  scores: number[];
  /** Rounds count from 1. */
  round: number;
  /** The seat whose dart it is. */
  turn: number;
  log: ThrowEntry[];
  /** Set when the game is over: the seats that share the win. */
  winners: number[] | null;
};

export function startMatch(config: MatchConfig): MatchState {
  if (config.seats.length === 0) throw new Error("A match needs at least one seat");
  return { config, target: config.target ?? TARGET, scores: config.seats.map(() => 0), round: 1, turn: 0, log: [], winners: null };
}

export const isOver = (state: MatchState) => state.winners !== null;

export const seatOf = (state: MatchState) => state.config.seats[state.turn];

/** The stream for the dart about to be thrown. */
export function throwStream(state: MatchState): Rng {
  return createRng(`${state.config.seed}/r${state.round}/s${state.turn}`);
}

/** Record the dart just thrown; the round ends after the last seat, and only then is a winner looked for. */
export function recordThrow(state: MatchState, style: ThrowStyle, points: Points): MatchState {
  if (state.winners) return state;
  const scores = state.scores.map((s, i) => (i === state.turn ? s + points : s));
  const entry: ThrowEntry = { round: state.round, seat: state.turn, style, points, total: scores[state.turn] };
  const log = [...state.log, entry];
  const lastSeat = state.turn === state.config.seats.length - 1;
  if (!lastSeat) return { ...state, scores, log, turn: state.turn + 1 };
  const winners = winnersOf(scores, state.target);
  if (winners.length) return { ...state, scores, log, winners };
  return { ...state, scores, log, round: state.round + 1, turn: 0 };
}

/** Everyone over the target is in it; the highest among them takes it; equal scores share. */
export function winnersOf(scores: readonly number[], target: number): number[] {
  const over = scores.map((s, i) => ({ s, i })).filter(({ s }) => s >= target);
  if (!over.length) return [];
  const best = Math.max(...over.map(({ s }) => s));
  return over.filter(({ s }) => s === best).map(({ i }) => i);
}

/** Seats from first place down; ties keep seat order. */
export function standings(state: Pick<MatchState, "scores">): number[] {
  return state.scores.map((_, i) => i).sort((a, b) => state.scores[b] - state.scores[a] || a - b);
}

/** Has this seat thrown in the current round? */
export const hasThrownThisRound = (state: MatchState, seat: number) => !state.winners && seat < state.turn;

export const throwsBy = (state: MatchState, seat: number) => state.log.filter((e) => e.seat === seat);

/** The most a seat ever trailed the leader by, after any round. */
export function deepestDeficit(state: MatchState, seat: number): number {
  const scores = state.config.seats.map(() => 0);
  let deepest = 0;
  for (const entry of state.log) {
    scores[entry.seat] = entry.total;
    if (entry.seat === state.config.seats.length - 1) deepest = Math.max(deepest, Math.max(...scores) - scores[seat]);
  }
  return deepest;
}

/** Most bullseyes in a row by one seat, counting only its own darts. */
export function longestBullseyeRun(state: MatchState, seat: number): number {
  let run = 0;
  let best = 0;
  for (const entry of throwsBy(state, seat)) {
    run = entry.points === 40 ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}
