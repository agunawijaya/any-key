import { createRng, type Rng } from "../kit/rng";
import { at, COLS, hueOf, inside, LEANS, rollOn, ROWS, turn, type Cell, type Hue, type Lean, type Pane, type Panes, type Rolling, type Tint } from "./table";

/*
 * The puzzles, made backwards so that each is sure to have an answer: a
 * marble is rolled through panes stood at random, flowers are set on its
 * way, and then some of the panes are taken off the table and handed to the
 * player. A draft that the player could solve with fewer panes than that is
 * thrown away.
 */

export type Placed = Cell & { lean: Lean; tint?: Tint };
export type PuzzleFlower = Cell & { hue?: Hue };

export type PuzzlePlan = {
  start: Rolling;
  flowers: PuzzleFlower[];
  /** The panes already standing. */
  given: Placed[];
  /** One answer; the hint reads from it. */
  answer: Placed[];
  coloured: boolean;
};

export const isMixed = (hue?: Hue) => hue === "orange" || hue === "green" || hue === "purple";

type Shape = { turns: number; hidden: number; flowers: number; coloured: boolean; strays: number; /** Mixed colours: at least one, or none at all; either will do if it isn't said. */ mixed?: boolean };

export const CHAPTERS = [
  { name: "Clear Glass", line: "One or two panes to stand, and the marble does the rest", size: 10 },
  { name: "The Long Way Round", line: "More panes, more flowers, and some glass that is only in the way", size: 10 },
  { name: "Stained", line: "The marble takes the colour of the glass. Coloured flowers want the right one", size: 10 },
  { name: "The Rose Window", line: "Two colours in a row mix. Order is everything", size: 10 },
] as const;

export const PUZZLES = CHAPTERS.reduce((sum, chapter) => sum + chapter.size, 0);

/** Which chapter a puzzle (1 to 40) belongs to, and its place there, both from 0. */
export const placeOf = (number: number) => ({ chapter: Math.floor((number - 1) / 10), index: (number - 1) % 10 });

function shapeOf(number: number): Shape {
  const { chapter, index } = placeOf(number);
  const later = Math.floor(index / 4);
  if (chapter === 0) return { turns: 2 + Math.floor(index / 3), hidden: index < 4 ? 1 : 2, flowers: 1 + Math.floor(index / 5), coloured: false, strays: 0 };
  if (chapter === 1) return { turns: 5 + later, hidden: 2 + later, flowers: 2 + Math.floor(index / 5), coloured: false, strays: 1 + later };
  if (chapter === 2) return { turns: 3 + Math.floor(index / 3), hidden: index < 3 ? 1 : 2, flowers: 2, coloured: true, strays: later, mixed: false };
  return { turns: 5 + later, hidden: 3 + (index > 6 ? 1 : 0), flowers: 3, coloured: true, strays: 1 + later, mixed: true };
}

const made = new Map<string, PuzzlePlan>();

function planFor(seed: string, shape: Shape): PuzzlePlan {
  const known = made.get(seed);
  if (known) return known;
  for (let attempt = 0; ; attempt++) {
    const plan = draft(createRng(`${seed}/${attempt}`), shape);
    if (!plan) continue;
    made.set(seed, plan);
    return plan;
  }
}

export const puzzlePlan = (number: number) => planFor(`pane-and-simple/puzzle/${number}`, shapeOf(number));

/** The day's puzzle: gentler early in the week, coloured from Wednesday, hardest on Sunday. */
export function dailyPlan(day: number, weekday: number): PuzzlePlan {
  const fromMonday = (weekday + 6) % 7;
  const shape: Shape = { turns: 4 + Math.floor(fromMonday / 2), hidden: fromMonday > 4 ? 3 : 2, flowers: 2 + (fromMonday > 2 ? 1 : 0), coloured: fromMonday > 1, strays: 1 + Math.floor(fromMonday / 3) };
  return planFor(`pane-and-simple/daily/${day}`, shape);
}

const TINTS: readonly Tint[] = ["red", "yellow", "blue"];

function draft(rng: Rng, shape: Shape): PuzzlePlan | null {
  const start: Rolling = { c: 0, r: rng.int(1, ROWS - 2), d: [1, 0] };
  const panes = new Map<number, Placed>();
  const crossed = new Set([at(start)]);
  const legs: { cells: Cell[]; hue: Hue | null }[] = [];
  const tints: Tint[] = [];
  let m = start;
  for (let t = 0; t <= shape.turns; t++) {
    const cells: Cell[] = [];
    const hue = hueOf(tints);
    for (let i = rng.int(2, 7); i > 0; i--) {
      const next = { c: m.c + m.d[0], r: m.r + m.d[1] };
      if (!inside(next.c, next.r) || panes.has(at(next))) return null;
      m = { ...next, d: m.d };
      cells.push(next);
    }
    if (t < shape.turns) {
      const corner = cells.pop()!;
      if (crossed.has(at(corner))) return null;
      const lean = rng.pick(LEANS);
      const tint = shape.coloured ? rng.pick(TINTS) : undefined;
      panes.set(at(corner), { ...corner, lean, tint });
      if (tint) tints.push(tint);
      m = { ...m, d: turn(m.d, lean) };
    }
    cells.forEach((cell) => crossed.add(at(cell)));
    legs.push({ cells, hue });
  }

  // The last leg always has a flower, so every pane is needed; the others go on every second leg before it.
  const flowers: PuzzleFlower[] = [];
  for (let i = 0; i < shape.flowers; i++) {
    const leg = legs[shape.turns - i * 2];
    if (!leg?.cells.length) return null;
    const spot = rng.pick(leg.cells);
    if (flowers.some((f) => f.c === spot.c && f.r === spot.r)) return null;
    flowers.push(shape.coloured && leg.hue ? { ...spot, hue: leg.hue } : spot);
  }
  if (shape.coloured && !flowers.some((f) => f.hue)) return null;

  if (shape.mixed !== undefined && flowers.some((f) => isMixed(f.hue)) !== shape.mixed) return null;

  const shuffled = rng.shuffle([...panes.values()]);
  const answer = shuffled.slice(0, shape.hidden);
  const given = shuffled.slice(shape.hidden);
  for (let i = 0; i < shape.strays; i++) {
    const cell = { c: rng.int(1, COLS - 2), r: rng.int(1, ROWS - 2) };
    if (crossed.has(at(cell)) || panes.has(at(cell)) || given.some((p) => at(p) === at(cell))) continue;
    given.push({ ...cell, lean: rng.pick(LEANS), tint: shape.coloured ? rng.pick(TINTS) : undefined });
  }

  const plan: PuzzlePlan = { start, flowers, given, answer, coloured: shape.coloured };
  return !solves(plan, answer) || tooEasy(plan) ? null : plan;
}

export const LONGEST_ROLL = 130;

/** Whether the marble lights every flower with these panes added to the given ones. */
export function solves(plan: PuzzlePlan, added: readonly Placed[]): boolean {
  const panes: Panes = new Map([...plan.given, ...added].map((p) => [at(p), p as Pane]));
  const closed = new Map(plan.flowers.map((f) => [at(f), f]));
  const tints: Tint[] = [];
  let m = plan.start;
  for (let step = 0; step < LONGEST_ROLL; step++) {
    m = rollOn(m, panes);
    const flower = closed.get(at(m));
    if (flower && (!flower.hue || flower.hue === hueOf(tints))) {
      closed.delete(at(m));
      if (!closed.size) return true;
    }
    const tint = panes.get(at(m))?.tint;
    if (tint) tints.push(tint);
  }
  return false;
}

/** Solved by nothing at all, or by a single pane when the player is given more. */
function tooEasy(plan: PuzzlePlan) {
  if (solves(plan, [])) return true;
  if (plan.answer.length < 2) return false;
  const taken = new Set([...plan.given, ...plan.flowers, plan.start].map(at));
  const tints = plan.coloured ? [...new Set(plan.answer.map((p) => p.tint))] : [undefined];
  // Only a pane in the marble's way can change anything.
  let m = plan.start;
  const panes: Panes = new Map(plan.given.map((p) => [at(p), p as Pane]));
  const tried = new Set<number>();
  for (let step = 0; step < LONGEST_ROLL; step++) {
    m = rollOn(m, panes);
    if (taken.has(at(m)) || tried.has(at(m))) continue;
    tried.add(at(m));
    for (const lean of LEANS) for (const tint of tints) if (solves(plan, [{ c: m.c, r: m.r, lean, tint }])) return true;
  }
  return false;
}
