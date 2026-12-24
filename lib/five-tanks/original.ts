/*
 * The original mode: the 1980s program's rules, kept as they ran. An
 * 80-column text screen with the field inside a block border (rows 2 to 21,
 * columns 2 to 79), the left tank Θ starting near the top-left and the right
 * tank Φ near the bottom-right, five tanks each. One key moves a tank one
 * character. Its two quirks stay:
 *
 *   - While a shot is in the air nothing else happens: the program was busy
 *     drawing it, so the keys pile up in the keyboard's buffer (fifteen of
 *     them, as the PC's had) and run when the shot is done.
 *   - Both tanks share one "last direction". A tank fires the way the last
 *     tank to move went, so only the player who moved last can fire; the
 *     other gets the miss noise.
 *
 * A hit tank flashes and loses one of its five, but stays where it is.
 */

export type OriginalSide = 0 | 1;

export const FIELD_TOP = 2;
export const FIELD_BOTTOM = 21;
export const FIELD_LEFT = 2;
export const FIELD_RIGHT = 79;
export const ORIGINAL_TANKS = 5;
/** Characters a shot crosses in a second. The program drew it as fast as BASIC could; this is about a 4.77 MHz PC. */
export const SHOT_CELLS_PER_SECOND = 45;
/** The PC's keyboard buffer held fifteen keys; any more were dropped with a beep. */
const KEY_BUFFER = 15;
const FLASHES = 25;
/** One flash, with its three notes (each 0.4 of a clock tick) or without them. */
const FLASH_SECONDS_WITH_SOUND = (3 * 0.4) / 18.2 + 0.006;
const FLASH_SECONDS_QUIET = 0.012;

type Direction = "up" | "down" | "left" | "right";
/** The one shared "last direction", and whose move set it. */
type LastMove = { side: OriginalSide; direction: Direction } | null;

export type OriginalPhase = "title" | "intro" | "play" | "help" | "over" | "goodbye";

export type Cell = { row: number; col: number };

export type OriginalShot = { side: OriginalSide; row: number; col: number; direction: Direction; carry: number };

export type OriginalState = {
  phase: OriginalPhase;
  tanks: [Cell, Cell];
  left: [number, number];
  lastMove: LastMove;
  shot: OriginalShot | null;
  flash: { side: OriginalSide; flashes: number; carry: number } | null;
  buffer: string[];
  sound: boolean;
  winner: OriginalSide | null;
  /** Things the screen and speaker play out, cleared each step. */
  sounds: OriginalSound[];
};

/** "beep" is the PC's own beep: a full keyboard buffer, or a wrong answer to the last question. */
export type OriginalSound = "miss" | "hit-flash" | "beep";

const START: [Cell, Cell] = [
  { row: 3, col: 3 },
  { row: 20, col: 77 },
];

export function startOriginal(): OriginalState {
  return { phase: "title", tanks: [{ ...START[0] }, { ...START[1] }], left: [ORIGINAL_TANKS, ORIGINAL_TANKS], lastMove: null, shot: null, flash: null, buffer: [], sound: true, winner: null, sounds: [] };
}

function newBattle(state: OriginalState): OriginalState {
  return { ...startOriginal(), phase: "play", sound: state.sound };
}

/*
 * The keys, as the program read them. The right player's keys are the
 * number pad (8 4 2 6, fire with 0 or 5) and the arrow keys, which reached
 * BASIC as a letter after a zero byte; the program only looked at that
 * letter, so typing a capital H moves the right tank up too, and a capital
 * R (the letter Insert sends) fires it.
 */
type Action = { kind: "move"; side: OriginalSide; direction: Direction } | { kind: "fire"; side: OriginalSide } | { kind: "help" } | { kind: "sound"; on: boolean } | { kind: "end" } | null;

export function actionOf(key: string): Action {
  switch (key) {
    case "w":
    case "W":
      return { kind: "move", side: 0, direction: "up" };
    case "x":
    case "X":
      return { kind: "move", side: 0, direction: "down" };
    case "a":
    case "A":
      return { kind: "move", side: 0, direction: "left" };
    case "d":
    case "D":
      return { kind: "move", side: 0, direction: "right" };
    case "s":
    case "S":
      return { kind: "fire", side: 0 };
    case "8":
    case "ArrowUp":
    case "H":
      return { kind: "move", side: 1, direction: "up" };
    case "2":
    case "ArrowDown":
      return { kind: "move", side: 1, direction: "down" };
    case "4":
    case "ArrowLeft":
      return { kind: "move", side: 1, direction: "left" };
    case "6":
    case "ArrowRight":
      return { kind: "move", side: 1, direction: "right" };
    case "0":
    case "5":
    case "Insert":
    case "R":
      return { kind: "fire", side: 1 };
    case "i":
    case "I":
      return { kind: "help" };
    case "o":
    case "O":
      return { kind: "sound", on: false };
    case "p":
    case "P":
      return { kind: "sound", on: true };
    case "Escape":
      return { kind: "end" };
    default:
      return null;
  }
}

const STEP: Record<Direction, Cell> = { up: { row: -1, col: 0 }, down: { row: 1, col: 0 }, left: { row: 0, col: -1 }, right: { row: 0, col: 1 } };

function move(state: OriginalState, side: OriginalSide, direction: Direction) {
  // The direction is remembered even when the tank is against the border and cannot go.
  state.lastMove = { side, direction };
  const tank = state.tanks[side];
  const row = tank.row + STEP[direction].row;
  const col = tank.col + STEP[direction].col;
  if (row < FIELD_TOP || row > FIELD_BOTTOM || col < FIELD_LEFT || col > FIELD_RIGHT) return;
  state.tanks[side] = { row, col };
}

function fire(state: OriginalState, side: OriginalSide) {
  if (!state.lastMove || state.lastMove.side !== side) {
    state.sounds.push("miss");
    return;
  }
  const tank = state.tanks[side];
  state.shot = { side, row: tank.row, col: tank.col, direction: state.lastMove.direction, carry: 0 };
}

/** Handles one key from the buffer while the battle is on and nothing is in the air. */
function playKey(state: OriginalState, key: string) {
  const action = actionOf(key);
  if (!action) return;
  if (action.kind === "move") move(state, action.side, action.direction);
  else if (action.kind === "fire") fire(state, action.side);
  else if (action.kind === "help") state.phase = "help";
  else if (action.kind === "sound") state.sound = action.on;
  else if (action.kind === "end") {
    state.winner = null;
    state.phase = "over";
  }
}

/** A key pressed. On the play screen it goes into the buffer; elsewhere it answers the screen at once. */
export function pressKey(state: OriginalState, key: string): OriginalState {
  const next: OriginalState = { ...state, sounds: [] };
  switch (state.phase) {
    case "title":
      return { ...next, phase: "intro" };
    case "intro":
      return { ...next, phase: "play" };
    case "help":
      return { ...next, phase: "play" };
    case "over":
      if (key === "y" || key === "Y") return newBattle(state);
      if (key === "n" || key === "N") return { ...next, phase: "goodbye" };
      return { ...next, sounds: ["beep"] };
    case "goodbye":
      return next;
    case "play":
      if (state.buffer.length >= KEY_BUFFER) return { ...next, sounds: ["beep"] };
      return { ...next, buffer: [...state.buffer, key] };
  }
}

/** One character further for the shot in the air; true when it is done. */
function advanceShot(state: OriginalState): boolean {
  const shot = state.shot!;
  shot.row += STEP[shot.direction].row;
  shot.col += STEP[shot.direction].col;
  const target = state.tanks[shot.side === 0 ? 1 : 0];
  if (shot.row === target.row && shot.col === target.col) {
    state.shot = null;
    state.flash = { side: shot.side === 0 ? 1 : 0, flashes: FLASHES, carry: 0 };
    return true;
  }
  // The program checked for the border only after drawing the shot, so a shot reaches the field's last row or column.
  if (shot.row <= FIELD_TOP || shot.row >= FIELD_BOTTOM || shot.col <= FIELD_LEFT || shot.col >= FIELD_RIGHT) {
    state.shot = null;
    state.sounds.push("miss");
    return true;
  }
  return false;
}

function finishFlash(state: OriginalState) {
  const victim = state.flash!.side;
  state.flash = null;
  state.left[victim]--;
  if (state.left[victim] < 1) {
    state.winner = victim === 0 ? 1 : 0;
    state.phase = "over";
  }
}

/** Runs the program on by `dt` seconds: the shot or the flashing first, then the keys waiting. */
export function stepOriginal(state: OriginalState, dt: number): OriginalState {
  if (state.phase !== "play") return state.sounds.length ? { ...state, sounds: [] } : state;
  const next: OriginalState = { ...state, tanks: [{ ...state.tanks[0] }, { ...state.tanks[1] }], left: [...state.left], shot: state.shot && { ...state.shot }, flash: state.flash && { ...state.flash }, buffer: [...state.buffer], sounds: [] };
  let time = dt;
  while (time > 0 && next.phase === "play") {
    if (next.shot) {
      const cell = 1 / SHOT_CELLS_PER_SECOND;
      next.shot.carry += time;
      time = 0;
      while (next.shot && next.shot.carry >= cell) {
        const carried = next.shot.carry - cell;
        const done = advanceShot(next);
        if (next.shot) next.shot.carry = carried;
        else time = carried;
        if (done) break;
      }
      continue;
    }
    if (next.flash) {
      const each = next.sound ? FLASH_SECONDS_WITH_SOUND : FLASH_SECONDS_QUIET;
      next.flash.carry += time;
      time = 0;
      while (next.flash && next.flash.carry >= each) {
        next.flash.carry -= each;
        next.flash.flashes--;
        if (next.sound) next.sounds.push("hit-flash");
        if (next.flash.flashes <= 0) {
          time = next.flash.carry;
          finishFlash(next);
        }
      }
      continue;
    }
    const key = next.buffer.shift();
    if (key === undefined) break;
    playKey(next, key);
  }
  if (!next.sound) next.sounds = next.sounds.filter((s) => s === "beep");
  return next;
}

/** Which of the two tanks the flashing is on, and whether it shows lit this instant. */
export const flashLit = (state: OriginalState) => (state.flash ? state.flash.flashes % 2 === 0 : false);
