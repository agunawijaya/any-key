import { createRng, type Rng } from "../kit/rng";
import { ahead, at, sameCell, turn, type Cell, type Heading, type Lean, type Pane, type Panes, type Rolling, type Side, type Hue } from "./table";

/*
 * What every mode shares: the marble's clock, the panes on the table, and
 * the news of what happened, which the picture and the sound listen to. The
 * modes (timed.ts, puzzle.ts, duel.ts) say when a flower counts and when it
 * is over.
 */

export type Flower = Cell & {
  done: boolean;
  /** Seconds it stays open for, and how many are left; puzzles and duels have no clock on theirs. */
  time?: number;
  left?: number;
  /** Lit only by a marble of this colour. */
  hue?: Hue;
  owner?: Side;
};

export type News =
  | { what: "pane"; pane: Pane }
  | { what: "gone"; pane: Pane }
  | { what: "knock"; pane: Pane }
  | { what: "shatter"; pane: Pane }
  | { what: "step"; bounced: boolean }
  | { what: "flower"; flower: Flower }
  | { what: "lit"; flower: Flower; points: number; touched: number }
  | { what: "missed"; flower: Flower }
  | { what: "wrong-colour"; flower: Flower }
  | { what: "refused" }
  | { what: "back" }
  | { what: "over" };

export type Marble = Rolling & {
  /** How far it is on its way to the next cell, 0 to 1. */
  part: number;
  /** The heading it came into this cell with, for drawing the curve round a pane. */
  before: Heading | null;
};

export type Note = Cell & { step: number };

export abstract class Round {
  abstract readonly mode: "classic" | "endless" | "puzzle" | "duel";
  readonly panes: Panes = new Map();
  flowers: Flower[] = [];
  marble: Marble = { c: 1, r: 5, d: [1, 0], part: 0, before: null };
  /** The pane to be stood in the next cell, once the marble gets there. */
  asked: { lean: Lean; owner?: Side } | null = null;
  steps = 0;
  seconds = 0;
  over = false;
  /** Standing still until the player lets the marble go. */
  waiting = false;
  /** Seconds a cell. */
  pace = 0.27;
  /** Every knock so far: the tune the table plays back at the end. */
  readonly song: Note[] = [];
  broken = 0;
  protected readonly rng: Rng;
  private readonly listeners = new Set<(news: News) => void>();

  /** `fragile`: how many knocks break a pane. */
  constructor(
    seed: string,
    protected readonly fragile = Infinity,
  ) {
    this.rng = createRng(seed);
  }

  listen(listener: (news: News) => void) {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  protected tell(news: News) {
    for (const listener of this.listeners) listener(news);
  }

  /** How fast time runs just now; 1 unless a mode bends it. */
  protected get haste() {
    return 1;
  }

  update(seconds: number) {
    if (this.over || this.waiting) return;
    const passed = seconds * this.haste;
    this.seconds += passed;
    this.tick(seconds, passed);
    this.marble.part += passed / this.pace;
    while (this.marble.part >= 1 && !this.over && !this.waiting) {
      this.marble.part -= 1;
      this.arrive();
    }
  }

  /** A mode's own clocks: `real` seconds, and the same bent by `haste`. */
  protected tick(real: number, passed: number) {
    void real;
    void passed;
  }

  private arrive() {
    const { marble } = this;
    const next = ahead(marble);
    const bounced = next.d !== marble.d;
    Object.assign(marble, next, { before: next.d });
    this.steps++;
    this.tell({ what: "step", bounced });
    const flower = this.flowerAt(marble);
    if (flower) this.reach(flower);
    if (this.over) return;
    if (this.asked) this.standPane();
    const pane = this.panes.get(at(marble));
    if (pane) {
      marble.d = turn(marble.d, pane.lean);
      this.knock(pane);
    }
    this.arrived();
  }

  protected abstract reach(flower: Flower): void;
  protected arrived() {}

  /** An open flower in this cell. */
  flowerAt(cell: Cell) {
    return this.flowers.find((f) => !f.done && sameCell(f, cell));
  }

  /* ---------- Panes ---------- */

  /** Asks for a pane in the cell the marble is about to enter. */
  protected request(lean: Lean, owner?: Side): boolean {
    if (this.waiting || this.over || this.flowerAt(ahead(this.marble))) return false;
    this.asked = { lean, owner };
    return true;
  }

  private standPane() {
    const { lean, owner } = this.asked!;
    this.asked = null;
    const old = this.panes.get(at(this.marble));
    if (old?.lean === lean || this.flowerAt(this.marble)) return;
    // A pane already there is swung round: a marble caught in a tight loop can always be let out.
    if (old) this.takePane(old);
    this.addPane({ c: this.marble.c, r: this.marble.r, lean, owner });
  }

  protected addPane(pane: Omit<Pane, "look" | "knocks">): Pane {
    const added = { ...pane, look: this.rng.int(0, 5), knocks: 0 };
    this.panes.set(at(added), added);
    this.tell({ what: "pane", pane: added });
    return added;
  }

  protected takePane(pane: Pane) {
    this.panes.delete(at(pane));
    this.tell({ what: "gone", pane });
  }

  protected knock(pane: Pane) {
    pane.knocks++;
    this.song.push({ c: pane.c, r: pane.r, step: this.steps });
    this.tell({ what: "knock", pane });
    if (pane.knocks < this.fragile) return;
    this.broken++;
    this.panes.delete(at(pane));
    this.tell({ what: "shatter", pane });
  }

  protected finish() {
    this.over = true;
    this.tell({ what: "over" });
  }
}
