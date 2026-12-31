import { LONGEST_ROLL, type PuzzlePlan } from "./puzzles";
import { Round, type Flower } from "./round";
import { at, hueOf, sameCell, type Cell, type Hue, type Pane, type Tint } from "./table";

/*
 * A puzzle being played: panes are stood while the marble waits, then it is
 * let go. If it doesn't light every flower it comes back and the panes stay,
 * so one of them can be changed.
 */

/** The player's glass by colour; clear puzzles have one kind, "clear". */
export type Kind = Tint | "clear";

export class Puzzle extends Round {
  readonly mode = "puzzle";
  rolls = 0;
  hints = 0;
  /** The glass the next click stands. */
  kind: Kind;
  /** Hurrying the marble along, once the thinking is done. */
  private hurry = false;
  private tints: Tint[] = [];
  private rolled = 0;

  constructor(
    readonly plan: PuzzlePlan,
    seed: string,
  ) {
    super(seed);
    this.pace = 0.2;
    this.waiting = true;
    this.kind = this.kinds[0];
    this.flowers = plan.flowers.map((f) => ({ ...f, done: false }));
    for (const pane of plan.given) this.addPane({ ...pane, fixed: true });
    this.toStart();
  }

  /** The kinds of glass this puzzle hands out. */
  get kinds(): Kind[] {
    return [...new Set(this.plan.answer.map((p) => p.tint ?? "clear"))].sort() as Kind[];
  }

  /** How many panes of a kind are still in hand. */
  spare(kind: Kind) {
    const given = this.plan.answer.filter((p) => (p.tint ?? "clear") === kind).length;
    return given - this.mine.filter((p) => (p.tint ?? "clear") === kind).length;
  }

  get mine(): Pane[] {
    return [...this.panes.values()].filter((p) => !p.fixed || this.hinted.has(at(p)));
  }

  private hinted = new Set<number>();

  /** The marble's colour just now. */
  get hue(): Hue | null {
    return hueOf(this.tints);
  }

  protected get haste() {
    return this.hurry ? 3 : 1;
  }

  /** An empty cell gets a pane; a second press swings it round; a third takes it away. */
  press(cell: Cell) {
    if (!this.waiting || this.over) return;
    const pane = this.panes.get(at(cell));
    if (pane?.fixed || this.flowers.some((f) => sameCell(f, cell)) || sameCell(this.plan.start, cell)) return this.tell({ what: "refused" });
    const tint = this.kind === "clear" ? undefined : this.kind;
    if (!pane) {
      if (this.spare(this.kind) < 1) return this.tell({ what: "refused" });
      this.addPane({ ...cell, lean: "/", tint });
      return;
    }
    this.takePane(pane);
    if (pane.lean === "/") this.addPane({ ...cell, lean: "\\", tint: pane.tint });
  }

  choose(kind: Kind) {
    this.kind = kind;
  }

  setHurry(hurry: boolean) {
    this.hurry = hurry;
  }

  clear() {
    if (this.waiting) this.mine.filter((p) => !p.fixed).forEach((p) => this.takePane(p));
  }

  /** Stands one pane of the answer for good, taking back whatever of the player's is in its way. */
  hint() {
    if (!this.waiting || this.over) return;
    const next = this.plan.answer.find((p) => !this.hinted.has(at(p)));
    if (!next) return;
    this.hints++;
    const kind = next.tint ?? "clear";
    const there = this.panes.get(at(next));
    if (there) this.takePane(there);
    if (this.spare(kind) < 1) {
      const wrong = this.mine.find((p) => !p.fixed && (p.tint ?? "clear") === kind);
      if (wrong) this.takePane(wrong);
    }
    this.hinted.add(at(next));
    this.addPane({ ...next, fixed: true });
  }

  release() {
    if (!this.waiting || this.over) return;
    this.waiting = false;
    this.rolls++;
    this.rolled = 0;
    this.song.length = 0;
  }

  protected reach(flower: Flower) {
    if (flower.hue && flower.hue !== this.hue) return this.tell({ what: "wrong-colour", flower });
    flower.done = true;
    this.tell({ what: "lit", flower, points: 0, touched: 0 });
    if (this.flowers.every((f) => f.done)) this.finish();
  }

  protected knock(pane: Pane) {
    if (pane.tint) this.tints.push(pane.tint);
    super.knock(pane);
  }

  protected arrived() {
    if (++this.rolled >= LONGEST_ROLL || this.goingRound()) this.comeBack();
  }

  /** The same cell, heading and colours as before with no flower lit since: it will never get any further. */
  private seen = new Set<string>();
  private goingRound() {
    const state = [this.marble.c, this.marble.r, ...this.marble.d, ...this.tints.slice(-2), this.flowers.filter((f) => f.done).length].join();
    if (this.seen.has(state)) return true;
    this.seen.add(state);
    return false;
  }

  /** Calls the marble back, whenever the player has seen enough. */
  comeBack() {
    if (this.waiting || this.over) return;
    this.flowers.forEach((f) => (f.done = false));
    this.toStart();
    this.waiting = true;
    this.tell({ what: "back" });
  }

  private toStart() {
    Object.assign(this.marble, this.plan.start, { part: 0, before: null });
    this.tints = [];
    this.seen?.clear();
  }
}

/** Three stars on the first roll, two by the third, one after that or with a hint. */
export const starsFor = ({ rolls, hints }: Pick<Puzzle, "rolls" | "hints">) => (hints || rolls > 3 ? 1 : rolls > 1 ? 2 : 3);
