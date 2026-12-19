/*
 * A player for the Arena with a person's reflexes, for tuning: it sees the
 * bull as it was a reaction time ago, judges when the horns will arrive
 * from that with a little error, and lets go of the cape when it thinks it
 * is time. A bot that read the state directly would sweep perfectly every
 * time and say nothing about whether a person can.
 */

import { ARENA_TICK, CAPE_X, GATHER_LEAD, newTruth, stepTruth, type ArenaInput, type ArenaPass, type Truth } from "./arena";

export type BotSkill = {
  /** Seconds between seeing and acting. */
  reaction: [number, number];
  /** Standard deviation of the guess of when the horns arrive, in seconds. */
  judgement: number;
  /** How near the body it dares hold the cape, 0 (the move's nearest) to 1 (full reach). */
  reach: number;
  /** How much its hand drifts while it waits, in aim units per second. */
  shake: number;
};

export const HUMAN: BotSkill = { reaction: [0.2, 0.32], judgement: 0.06, reach: 0.4, shake: 0.08 };

type Seen = { time: number; x: number; speed: number; committed: boolean };

/** A Gaussian draw, for errors of judgement. */
function normal(rand: () => number) {
  return Math.sqrt(-2 * Math.log(Math.max(1e-9, rand()))) * Math.cos(2 * Math.PI * rand());
}

export class ArenaBot {
  private memory: Seen[] = [];
  private reaction: number;
  private guessError: number;
  private aim: number;
  private released = false;

  constructor(
    private readonly skill: BotSkill,
    private readonly rand: () => number,
  ) {
    this.reaction = skill.reaction[0] + rand() * (skill.reaction[1] - skill.reaction[0]);
    this.guessError = normal(rand) * skill.judgement;
    const side = rand() < 0.5 ? -1 : 1;
    this.aim = side * (0.25 + skill.reach * 0.75);
  }

  /** What the bot does this tick, given the pass as it is now. */
  act(p: ArenaPass): ArenaInput {
    this.memory.push({ time: p.time, x: p.bull.x, speed: p.bull.speed, committed: p.committedAt !== null });
    while (this.memory.length > 1 && this.memory[1].time <= p.time - this.reaction) this.memory.shift();
    const seen = this.memory[0];
    this.aim += normal(this.rand) * this.skill.shake * ARENA_TICK;
    if (!this.released && seen.committed && seen.time <= p.time - this.reaction + ARENA_TICK) {
      // From what it saw, when will the horns reach the cloth? It acts on that, allowing for its own delay.
      const arrival = seen.time + (seen.x - CAPE_X) / Math.max(1, seen.speed);
      const sweepAt = arrival - 0.12 + this.guessError;
      if (p.time >= sweepAt) this.released = true;
    }
    return { holding: !this.released, aim: this.aim };
  }
}

/** The bot's two presses in the moment of truth: it presses near the gold on the swing, then on the drop it sees. */
export function botTruth(skill: BotSkill, rand: () => number): Truth {
  const t = newTruth(rand);
  const reaction = skill.reaction[0] + rand() * (skill.reaction[1] - skill.reaction[0]);
  // The swing repeats, so it presses as the marker comes back through the middle: judgement matters, reaction little.
  const aimAt = 0.8 + normal(rand) * skill.judgement * 2;
  // The drop it acts on when it sees the bull gather itself.
  const goAt = t.dropAt - GATHER_LEAD + reaction + normal(rand) * skill.judgement;
  for (let i = 0; i < 20 * 120 && t.step !== "done"; i++) {
    let press = false;
    if (t.step === "aim") press = t.time >= aimAt;
    else if (t.step === "go") press = t.time >= goAt;
    stepTruth(t, press);
  }
  return t;
}
