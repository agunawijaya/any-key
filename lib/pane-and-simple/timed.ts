import { Round, type Flower } from "./round";
import { ahead, at, COLS, LEANS, ROWS, stepsTo, turn, type Lean } from "./table";

/*
 * Classic and Endless: one flower at a time, each open for only so long.
 * Classic is the 1982 game, five targets and a time you choose; Endless goes
 * on until three have closed, gets faster, and its glass doesn't last.
 */

export type Level = "calm" | "steady" | "quick" | "wild";

/** `pace` is seconds a cell, `time` seconds a flower. */
export const LEVELS: { [id in Level]: { name: string; line: string; pace: number; time: number } } = {
  calm: { name: "Calm", line: "40 seconds a flower", pace: 0.36, time: 40 },
  steady: { name: "Steady", line: "25 seconds a flower", pace: 0.27, time: 25 },
  quick: { name: "Quick", line: "16 seconds a flower", pace: 0.2, time: 16 },
  wild: { name: "Wild", line: "10 seconds a flower", pace: 0.15, time: 10 },
};
export const LEVEL_IDS = Object.keys(LEVELS) as Level[];

export const BOUQUET = 5;
export const CHANCES = 3;
/** Knocks until a pane breaks, in Endless and in a Duel. */
export const KNOCKS = 3;
export const MOST_MULTIPLIER = 9;
const FASTEST = 0.13;

export class Timed extends Round {
  score = 0;
  lit = 0;
  missed = 0;
  /** The panes touched since the last flower: each one makes the next flower worth more. */
  private touched = new Set<number>();
  /** The best multiplier a flower was lit with. */
  finest = 0;
  /** What is left of the slowing of time, 0 to 1. */
  breath = 1;
  private slow = false;

  constructor(
    readonly mode: "classic" | "endless",
    readonly level: Level,
    seed: string,
  ) {
    super(seed, mode === "endless" ? KNOCKS : Infinity);
    this.pace = LEVELS[level].pace;
    this.listen((news) => news.what === "knock" && this.touched.add(at(news.pane)));
    this.open();
  }

  get multiplier() {
    return Math.min(MOST_MULTIPLIER, 1 + this.touched.size);
  }

  /** The flower to be lit now. */
  get flower(): Flower | undefined {
    return this.flowers.find((f) => !f.done);
  }

  setSlow(slow: boolean) {
    this.slow = slow;
  }

  lean(lean: Lean) {
    return this.request(lean);
  }

  protected get haste() {
    return this.slow && this.breath > 0 ? 0.38 : 1;
  }

  protected tick(real: number, passed: number) {
    this.breath = Math.max(0, Math.min(1, this.breath + real * (this.slow && this.breath > 0 ? -0.36 : 0.05)));
    const { flower } = this;
    if (!flower) return;
    flower.left = Math.max(0, flower.left! - passed);
    if (flower.left > 0) return;
    flower.done = true;
    this.missed++;
    this.tell({ what: "missed", flower });
    this.goOn();
  }

  protected reach(flower: Flower) {
    flower.done = true;
    this.lit++;
    this.breath = Math.min(1, this.breath + 0.3);
    this.finest = Math.max(this.finest, this.multiplier);
    const points = (100 + Math.round((100 * flower.left!) / flower.time!)) * this.multiplier;
    this.score += points;
    this.tell({ what: "lit", flower, points, touched: this.touched.size });
    if (this.mode === "endless") this.pace = Math.max(FASTEST, this.pace * 0.97);
    this.goOn();
  }

  private goOn() {
    const enough = this.mode === "classic" ? this.lit + this.missed === BOUQUET : this.missed === CHANCES;
    if (enough) this.finish();
    else this.open();
  }

  /** A new flower somewhere free, never where the marble would roll into it by itself. */
  private open() {
    const { marble, rng } = this;
    let spot = { c: 0, r: 0 };
    for (let i = 0; i < 300; i++) {
      spot = { c: rng.int(1, COLS - 2), r: rng.int(1, ROWS - 2) };
      const far = Math.abs(spot.c - marble.c) + Math.abs(spot.r - marble.r) > 5;
      if (far && !this.panes.has(at(spot)) && spot.c !== marble.c && spot.r !== marble.r && stepsTo(marble, this.panes, spot, 30) === Infinity) break;
    }
    const time = this.mode === "endless" ? Math.max(7, 18 - this.lit * 0.5) : LEVELS[this.level].time;
    const flower: Flower = { ...spot, time, left: time, done: false };
    this.flowers = [flower];
    this.touched.clear();
    this.tell({ what: "flower", flower });
  }
}

/** What a sensible player would press now, or null to let the marble roll on. Plays the table behind the menu. */
export function advise(round: Timed): Lean | null {
  const { marble, panes, flower } = round;
  const next = ahead(marble);
  if (!flower || round.asked || round.flowerAt(next) || panes.has(at(next))) return null;
  let best: Lean | null = null;
  let fewest = stepsTo(marble, panes, flower, 40);
  for (const lean of LEANS) {
    const steps = 1 + stepsTo({ ...next, d: turn(next.d, lean) }, panes, flower, 40);
    if (steps < fewest) [best, fewest] = [lean, steps];
  }
  return best;
}
