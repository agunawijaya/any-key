/*
 * Lifeline: get out of the pit. A friend walks round the rim with a rope;
 * reach the cell it hangs into and hold on through one last pounce. Rabbits
 * here never scurry: each kind lands only on its own pattern of cells, and
 * every cell a rabbit could land on next is shown before you move. Your
 * bobble hat takes one landing for you, so cutting across a danger tile is a
 * choice you can make once. A turn is your step, then each rabbit's hop, then
 * your friend's walk. Everything is a pure function of the pit and your steps
 * (the pit's seed breaks the rabbits' ties and sets the stumbles and
 * crouches), so a pit replays the same way.
 */

import { createRng } from "@/lib/kit/rng";
import { type Cell, cellsInCircle, distance, inCircle, keyOf, kingDistance, same } from "./geometry";

/* ---------- Rabbits ---------- */

/** What a rabbit can land on: the Hopper two cells away, the Knight in an L, the Long-ear three in a line. */
export type RabbitKind = "hopper" | "knight" | "long-ear";

/** How a rabbit picks among the cells it can land on, when it can't land on you. */
export type LifelineTemperament = "plain" | "stalker" | "clever";

export type LifelineRabbitPlan = {
  kind: RabbitKind;
  temperament: LifelineTemperament;
  start: Cell;
  /** The chance it crouches after a hop; a crouched rabbit may also land one cell away next time. */
  crouch?: number;
};

const ringAt = (reach: number): [number, number][] => {
  const offsets: [number, number][] = [];
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === reach) offsets.push([dx, dy]);
  return offsets;
};

/** Where each kind lands, as offsets from where it sits. */
export const LANDINGS: Record<RabbitKind, [number, number][]> = {
  hopper: ringAt(2),
  knight: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]],
  "long-ear": [[3, 0], [3, 3], [0, 3], [-3, 3], [-3, 0], [-3, -3], [0, -3], [3, -3]],
};

/** The crouch adds the eight cells right round the rabbit for one hop: the nip. */
export const NIP = ringAt(1);

/* ---------- The friend on the rim ---------- */

export type RescuerPlan = {
  /** The rim cell the rope hangs into when the pit begins. */
  rope: Cell;
  /** 1 walks anticlockwise (the way the rim is numbered), -1 clockwise. */
  heading: 1 | -1;
  /** Rim cells walked each turn. */
  pace: number;
  /** The chance each turn that they stumble and turn round, always shown a turn ahead. */
  stumble: number;
  /** Whether a rabbit landing by the rope scares them into yanking it up. */
  jumpy: boolean;
};

/** A rabbit landing this many steps from the rope cell, or on it, scares your friend into yanking the rope up. */
export const YANK_REACH = 1;

/** How many rim cells your friend backs off, the way they were walking, after yanking the rope up. */
export const YANK_BACKOFF = 2;

/* ---------- Pits ---------- */

export type LifelinePit = {
  id: string;
  chapter: number;
  title: string;
  /** One line under the title: what is new in this pit. */
  note: string;
  radius: number;
  turns: number;
  /** The pit's own randomness: the same seed is the same pit, move for move. */
  seed: string;
  rocks: Cell[];
  start: Cell;
  rabbits: LifelineRabbitPlan[];
  rescuer: RescuerPlan;
  /** The first pit: the one where a step can be taken back. */
  tutorial?: boolean;
};

/* ---------- The board: lookups shared by every state of one pit ---------- */

const SPAN = 32;
const OFFSET = 16;
const slot = (c: Cell) => (c.x + OFFSET) * SPAN + (c.y + OFFSET);

export type Board = {
  pit: LifelinePit;
  /** Open cells: in the pit and not under a rock. */
  cells: Cell[];
  /** The ring your friend walks round, as the rim cells the rope can hang into, anticlockwise from the east. */
  rim: Cell[];
  /** Whether your friend turns round on this turn's walk (index by turn); the turn starts with the warning. */
  stumbles: boolean[];
  /** Whether rabbit i means to crouch at the end of its hop in turn t. */
  crouches: boolean[][];
  seedHash: number;
  /** The open cell's index, or -1 outside the pit or under a rock. */
  index(c: Cell): number;
};

const angleOf = (c: Cell) => {
  const a = Math.atan2(c.y, c.x);
  return a < 0 ? a + Math.PI * 2 : a;
};

const SIDES: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

/** The rim: pit cells that share a side with the outside, in order round the circle. */
export function rimOf(radius: number): Cell[] {
  const rim = cellsInCircle(radius).filter((c) => SIDES.some(([dx, dy]) => !inCircle({ x: c.x + dx, y: c.y + dy }, radius)));
  return rim.sort((a, b) => angleOf(a) - angleOf(b));
}

function hashText(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

function mix(n: number) {
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b);
  n = Math.imul(n ^ (n >>> 13), 0xc2b2ae35);
  return (n ^ (n >>> 16)) >>> 0;
}

/** A fixed order among equally good cells for one rabbit in one turn, so ties replay the same way. */
const tieBreak = (board: Board, turn: number, rabbit: number, c: Cell) => mix(board.seedHash + Math.imul(turn, 0x9e3779b1) + Math.imul(rabbit + 1, 0x27d4eb2f) + slot(c));

/** Draws the pit's stumbles and crouches from its seed; a turn never repeats the one before it. */
function schedule(chance: number, turns: number, from: number, draw: () => number): boolean[] {
  const plan = Array<boolean>(turns + 2).fill(false);
  for (let t = from; t <= turns; t++) plan[t] = !plan[t - 1] && draw() < chance;
  return plan;
}

export function boardFor(pit: LifelinePit): Board {
  const rocks = new Set(pit.rocks.map(keyOf));
  const cells = cellsInCircle(pit.radius).filter((c) => !rocks.has(keyOf(c)));
  const lookup = new Int16Array(SPAN * SPAN).fill(-1);
  cells.forEach((c, i) => (lookup[slot(c)] = i));
  const rng = createRng(`lifeline/${pit.seed}`);
  const nerves = rng.fork("stumbles");
  const legs = rng.fork("crouches");
  return {
    pit,
    cells,
    rim: rimOf(pit.radius),
    // No stumble on the first walk: the pit opens with your friend calm.
    stumbles: schedule(pit.rescuer.stumble, pit.turns, 2, nerves.float),
    crouches: pit.rabbits.map((r) => schedule(r.crouch ?? 0, pit.turns, 1, legs.float)),
    seedHash: hashText(pit.seed),
    index: (c) => (Math.abs(c.x) < OFFSET && Math.abs(c.y) < OFFSET ? lookup[slot(c)] : -1),
  };
}

/* ---------- State ---------- */

export type LifelineRabbit = { kind: RabbitKind; temperament: LifelineTemperament; at: Cell; crouched: boolean };

export type Rescuer = {
  /** Where on the rim the rope hangs, as an index into `board.rim`. */
  at: number;
  heading: 1 | -1;
  /** Yanked up after a scare: out of reach until their next walk. */
  ropeUp: boolean;
  /** The stumble warning: they wobble this turn and walk back the way they came. */
  whoa: boolean;
};

export type LifelineOutcome = "escaped" | "caught" | "dusk";

export type LifelineState = {
  board: Board;
  /** The turn being played, 1-based. */
  turn: number;
  player: Cell;
  /** On the rope cell with the rope down: hauled out if the rabbits' turn passes without a scare. */
  holding: boolean;
  rabbits: LifelineRabbit[];
  rescuer: Rescuer;
  outcome: LifelineOutcome | null;
  /** The bobble hat: while you wear it, the first rabbit to land on you bounces off and takes it instead. */
  hat: boolean;
  /** How many times your friend has yanked the rope up this pit. */
  yanks: number;
};

export function startLifeline(pit: LifelinePit): LifelineState {
  const board = boardFor(pit);
  const at = board.rim.findIndex((c) => same(c, pit.rescuer.rope));
  if (at < 0) throw new Error(`${pit.id}: the rope must start on a rim cell`);
  return {
    board,
    turn: 1,
    player: pit.start,
    holding: false,
    rabbits: pit.rabbits.map((r) => ({ kind: r.kind, temperament: r.temperament, at: r.start, crouched: false })),
    rescuer: { at, heading: pit.rescuer.heading, ropeUp: false, whoa: false },
    outcome: null,
    hat: true,
    yanks: 0,
  };
}

/* ---------- Reading the board ---------- */

const isOpen = (board: Board, c: Cell) => board.index(c) >= 0;

const wrap = (i: number, n: number) => ((i % n) + n) % n;

export const ropeCell = (state: LifelineState) => state.board.rim[state.rescuer.at];

/** Where the rope will hang after each of your friend's next `count` walks, if nothing scares them. */
export function footprints(state: LifelineState, count = 3): Cell[] {
  const { rim, pit } = state.board;
  return Array.from({ length: count }, (_, k) => rim[wrap(state.rescuer.at + state.rescuer.heading * pit.rescuer.pace * (k + 1), rim.length)]);
}

/** Every cell a rabbit could land on from `from`, other rabbits aside. */
export function reachOf(board: Board, kind: RabbitKind, from: Cell, crouched: boolean): Cell[] {
  const offsets = crouched ? [...LANDINGS[kind], ...NIP] : LANDINGS[kind];
  const cells: Cell[] = [];
  for (const [dx, dy] of offsets) {
    const c = { x: from.x + dx, y: from.y + dy };
    if (isOpen(board, c)) cells.push(c);
  }
  return cells;
}

const canReach = (kind: RabbitKind, from: Cell, to: Cell, crouched: boolean) => {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (crouched && Math.max(Math.abs(dx), Math.abs(dy)) === 1) return true;
  if (kind === "hopper") return Math.max(Math.abs(dx), Math.abs(dy)) === 2;
  if (kind === "knight") return (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1);
  return (Math.abs(dx) === 3 || dx === 0) && (Math.abs(dy) === 3 || dy === 0) && (dx !== 0 || dy !== 0);
};

/** The danger tiles: each rabbit's landing cells for its next hop, the nip ring kept apart so it can be drawn dashed. */
export function dangerTiles(state: LifelineState): { rabbit: number; cells: Cell[]; nip: Cell[] }[] {
  return state.rabbits.map((r, i) => ({ rabbit: i, cells: reachOf(state.board, r.kind, r.at, false), nip: r.crouched ? reachOf(state.board, r.kind, r.at, true).filter((c) => kingDistance(c, r.at) === 1) : [] }));
}

/** Would a rabbit land here if you stood on it after your step? */
export function isDanger(state: Pick<LifelineState, "board" | "rabbits">, c: Cell) {
  return state.rabbits.some((r) => canReach(r.kind, r.at, c, r.crouched) && isOpen(state.board, c));
}

/** Can you step (or stay) here? */
export function canMoveTo(state: LifelineState, c: Cell) {
  return kingDistance(state.player, c) <= 1 && isOpen(state.board, c) && !state.rabbits.some((r) => same(r.at, c));
}

/** Every cell you could stand on after your step, staying put included. */
export function movesOf(state: Pick<LifelineState, "board" | "rabbits" | "player">): Cell[] {
  const moves: Cell[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const c = { x: state.player.x + dx, y: state.player.y + dy };
      if (isOpen(state.board, c) && !state.rabbits.some((r) => same(r.at, c))) moves.push(c);
    }
  }
  return moves;
}

/** Steps (or staying) that no rabbit could land on next. */
export const safeMoves = (state: Pick<LifelineState, "board" | "rabbits" | "player">) => movesOf(state).filter((c) => !isDanger(state, c));

/* ---------- How a rabbit chooses ---------- */

/** The point on the segment from `a` to `b` nearest `c`, as a distance. */
function distanceToSegment(c: Cell, a: Cell, b: Cell) {
  const vx = b.x - a.x;
  const vy = b.y - a.y;
  const length = vx * vx + vy * vy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((c.x - a.x) * vx + (c.y - a.y) * vy) / length));
  return Math.hypot(c.x - (a.x + t * vx), c.y - (a.y + t * vy));
}

/**
 * Where rabbit `index` lands this turn. Every rabbit lands on you if it can;
 * otherwise its temperament scores the cells it can reach (lower is better)
 * and the pit's seed breaks ties.
 */
export function chooseLanding(state: LifelineState, index: number): Cell {
  const { board, player } = state;
  const rabbit = state.rabbits[index];
  const options = reachOf(board, rabbit.kind, rabbit.at, rabbit.crouched).filter((c) => !state.rabbits.some((r, j) => j !== index && same(r.at, c)));
  // Boxed in by rocks, the wall and other rabbits, it sits tight.
  if (!options.length) return rabbit.at;
  const onYou = options.find((c) => same(c, player));
  if (onYou) return onYou;
  const score = scorer(state, index);
  let best = options[0];
  let bestScore = Infinity;
  let bestTie = 0;
  for (const c of options) {
    const s = score(c);
    const tie = tieBreak(board, state.turn, index, c);
    if (s < bestScore - 1e-9 || (Math.abs(s - bestScore) <= 1e-9 && tie < bestTie)) {
      best = c;
      bestScore = s;
      bestTie = tie;
    }
  }
  return best;
}

/** How many walks ahead of your friend a stalker waits: far enough to be fooled when they turn round. */
const STALKER_LEAD = 2;

function scorer(state: LifelineState, index: number): (c: Cell) => number {
  const rabbit = state.rabbits[index];
  const you = state.player;
  // A cell from which its next hop could land on you.
  const linedUp = (c: Cell) => canReach(rabbit.kind, c, you, false);
  switch (rabbit.temperament) {
    case "plain":
      return (c) => (linedUp(c) ? distance(c, you) : 100 + kingDistance(c, you) * 10 + distance(c, you));
    case "stalker": {
      // It plays the rope: it waits between you and where the rope is heading, a step ahead of your friend.
      const aim = footprints(state, STALKER_LEAD)[STALKER_LEAD - 1];
      return (c) => (linedUp(c) ? 0 : 30) + distanceToSegment(c, you, aim) + 0.5 * distance(c, aim);
    }
    case "clever": {
      // Two turns ahead: wherever leaves you the fewest safe steps, then lined up, then towards the rope.
      const next = footprints(state, 1)[0];
      const crouching = state.board.crouches[index][state.turn];
      return (c) => {
        const after = { ...state, rabbits: state.rabbits.map((r, j) => (j === index ? { ...r, at: c, crouched: crouching } : r)) };
        return safeMoves(after).length * 100 + (linedUp(c) ? 0 : 50) + distance(c, next);
      };
    }
  }
}

/* ---------- A turn ---------- */

export type LifelineEvent =
  | { kind: "step"; from: Cell; to: Cell }
  | { kind: "grab"; at: Cell }
  /** A hop that landed, caught you, or hit your hat and bounced back to `from` (a bonk). */
  | { kind: "hop"; rabbit: number; from: Cell; to: Cell; result: "landed" | "caught" | "bonk"; nip: boolean }
  | { kind: "crouch"; rabbit: number }
  | { kind: "yank"; from: number; to: number; dropped: boolean }
  | { kind: "walk"; from: number; to: number; dropped: boolean }
  | { kind: "haul"; at: Cell }
  | { kind: "stumble" }
  | { kind: "dusk" };

/**
 * One whole turn: your step to `to` (your own cell to stay put), each
 * rabbit's hop, then your friend: a yank if a rabbit landed by the rope, the
 * haul if you held on, otherwise their walk. A rabbit that lands on you while
 * you wear the hat bonks off it and springs back to where it hopped from;
 * the hat flies off and the turn goes on.
 */
export function playLifelineTurn(state: LifelineState, to: Cell): { state: LifelineState; events: LifelineEvent[] } {
  if (state.outcome || !canMoveTo(state, to)) return { state, events: [] };
  const { board } = state;
  const events: LifelineEvent[] = [{ kind: "step", from: state.player, to }];
  const rope = ropeCell(state);
  const holding = !state.rescuer.ropeUp && same(to, rope);
  if (holding) events.push({ kind: "grab", at: to });
  let s: LifelineState = { ...state, player: to, holding };

  for (let i = 0; i < s.rabbits.length; i++) {
    const rabbit = s.rabbits[i];
    const landing = chooseLanding(s, i);
    const nip = rabbit.crouched && kingDistance(rabbit.at, landing) === 1;
    const onYou = same(landing, s.player);
    const result = !onYou ? "landed" : s.hat ? "bonk" : "caught";
    s = { ...s, hat: s.hat && result !== "bonk", rabbits: s.rabbits.map((r, j) => (j === i ? { ...r, at: result === "bonk" ? rabbit.at : landing, crouched: false } : r)) };
    events.push({ kind: "hop", rabbit: i, from: rabbit.at, to: landing, result, nip });
    if (result === "caught") return { state: { ...s, holding: false, outcome: "caught" }, events };
  }

  s = settleCrouches(s, events);

  const scared = board.pit.rescuer.jumpy && s.rabbits.some((r) => kingDistance(r.at, rope) <= YANK_REACH);
  if (scared) {
    const from = s.rescuer.at;
    const at = wrap(from + s.rescuer.heading * YANK_BACKOFF, board.rim.length);
    events.push({ kind: "yank", from, to: at, dropped: s.holding });
    s = { ...s, holding: false, yanks: s.yanks + 1, rescuer: { ...s.rescuer, at, ropeUp: true } };
  } else if (s.holding) {
    events.push({ kind: "haul", at: s.player });
    return { state: { ...s, holding: false, outcome: "escaped" }, events };
  } else {
    const from = s.rescuer.at;
    const at = wrap(from + s.rescuer.heading * board.pit.rescuer.pace, board.rim.length);
    events.push({ kind: "walk", from, to: at, dropped: s.rescuer.ropeUp });
    s = { ...s, rescuer: { ...s.rescuer, at, ropeUp: false } };
  }

  if (s.turn >= board.pit.turns) {
    events.push({ kind: "dusk" });
    return { state: { ...s, outcome: "dusk" }, events };
  }
  const turn = s.turn + 1;
  const whoa = board.stumbles[turn];
  if (whoa) events.push({ kind: "stumble" });
  return { state: { ...s, turn, rescuer: { ...s.rescuer, whoa, heading: whoa ? (-s.rescuer.heading as 1 | -1) : s.rescuer.heading } }, events };
}

/**
 * The rabbits that meant to crouch this turn do, one by one, unless the
 * crouch would leave you no safe step at all: a crouch is a warning, never a
 * trap with no way out.
 */
function settleCrouches(state: LifelineState, events: LifelineEvent[]): LifelineState {
  let s = state;
  s.rabbits.forEach((_, i) => {
    if (!s.board.crouches[i][s.turn]) return;
    const crouched = { ...s, rabbits: s.rabbits.map((r, j) => (j === i ? { ...r, crouched: true } : r)) };
    if (!safeMoves(crouched).length) return;
    s = crouched;
    events.push({ kind: "crouch", rabbit: i });
  });
  return s;
}

/* ---------- Medals ---------- */

export type LifelineMedals = { out: boolean; quick: boolean; hatOn: boolean };

/** Out: escaped. Quick: with three turns or more to spare. Hat On: escaped still wearing the bobble hat. */
export function lifelineMedals(state: LifelineState): LifelineMedals {
  const out = state.outcome === "escaped";
  return { out, quick: out && state.board.pit.turns - state.turn >= 3, hatOn: out && state.hat };
}
