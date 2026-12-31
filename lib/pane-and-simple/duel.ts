import { Round, type Flower } from "./round";
import { ahead, at, COLS, ROWS, stepsTo, type Lean, type Side } from "./table";
import { KNOCKS } from "./timed";

/*
 * Two players and one marble. Each has a flower of their own on the table,
 * and either can stand glass in front of the marble at any time. The first to
 * light five wins. Glass comes a pane at a time, so it has to be spent well,
 * and it breaks as it does in Endless.
 */

export const DUEL_GOAL = 5;
export const MOST_GLASS = 3;
/** Seconds until another pane comes to hand. */
const GLAZING = 1.7;
/** After this long whoever is ahead has won; level, the next flower decides. */
export const DUEL_SECONDS = 240;

export class Duel extends Round {
  readonly mode = "duel";
  readonly score: [number, number] = [0, 0];
  readonly glass: [number, number] = [2, 2];
  winner: Side | null = null;

  constructor(seed: string) {
    super(seed, KNOCKS);
    this.pace = 0.27;
    this.marble = { c: 9, r: 5, d: this.rng.pick([[1, 0], [-1, 0]] as const), part: 0, before: null };
    this.open(0);
    this.open(1);
  }

  flowerOf(side: Side) {
    return this.flowers.find((f) => f.owner === side && !f.done)!;
  }

  /** The first to ask has the cell; the other must wait for the next one. */
  lean(side: Side, lean: Lean): boolean {
    if (this.asked || this.glass[side] < 1) return false;
    if (this.panes.get(at(ahead(this.marble)))?.lean === lean || !this.request(lean, side)) return false;
    this.glass[side] -= 1;
    return true;
  }

  protected tick(_real: number, passed: number) {
    for (const side of [0, 1] as const) this.glass[side] = Math.min(MOST_GLASS, this.glass[side] + passed / GLAZING);
    if (this.seconds > DUEL_SECONDS && this.score[0] !== this.score[1]) this.win(this.score[0] > this.score[1] ? 0 : 1);
  }

  protected reach(flower: Flower) {
    const side = flower.owner!;
    flower.done = true;
    this.score[side]++;
    this.pace = Math.max(0.17, this.pace * 0.97);
    this.tell({ what: "lit", flower, points: 1, touched: 0 });
    if (this.score[side] >= DUEL_GOAL) this.win(side);
    else this.open(side);
  }

  private win(side: Side) {
    this.winner = side;
    this.finish();
  }

  /** Each side's flowers open in its own half more often than not, and never where the marble is already going. */
  private open(side: Side) {
    const { rng, marble } = this;
    const other = this.flowers.find((f) => f.owner !== side && !f.done);
    let spot = { c: 0, r: 0 };
    for (let i = 0; i < 300; i++) {
      const home = side === 0 ? [1, 12] : [7, COLS - 2];
      spot = { c: rng.int(home[0], home[1]), r: rng.int(1, ROWS - 2) };
      const clear = !this.panes.has(at(spot)) && (!other || Math.abs(other.c - spot.c) + Math.abs(other.r - spot.r) > 4);
      if (clear && spot.r !== marble.r && spot.c !== marble.c && stepsTo(marble, this.panes, spot, 24) === Infinity) break;
    }
    const flower: Flower = { ...spot, done: false, owner: side };
    this.flowers = [...this.flowers.filter((f) => !f.done), flower];
    this.tell({ what: "flower", flower });
  }
}
