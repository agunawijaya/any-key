/*
 * GW-BASIC's PLAY statement, worked out the way Microsoft's own 1983 source
 * (GWSTS.ASM and MACLNG.ASM, released under the MIT licence in 2020) does it,
 * so a listing sounds the way it did, rounding and all:
 *
 *   - Lengths are counted in the speaker driver's unit, 1/400 of a second:
 *     96000 ÷ (tempo × length), the remainder thrown away.
 *   - Every dot multiplies the length by 3/2 (again rounding down), so "A.."
 *     is 9/4 of an A, not the 7/4 a musician would expect.
 *   - MN sounds 7/8 of a note and rests for 1/8, MS 3/4 and 1/4, ML all of it.
 *     The two halves are worked out separately, so a note can lose a unit.
 *   - Pitch comes from a table of the top octave in whole hertz, halved once
 *     per octave down with the last bit rounded up. Octave 2's A is 440 Hz, so
 *     octave 3 starts at the C above middle C, an octave higher than the
 *     manual says.
 *
 * Nothing here plays sound: it turns strings into speaker commands.
 */

/** How the notes are cut: normal (7/8), legato (all of it) or staccato (3/4). */
export type Articulation = "normal" | "legato" | "staccato";

/** What PLAY remembers from one statement to the next. */
export type PlayState = {
  octave: number;
  /** The default note length: 4 is a quarter note. */
  length: number;
  /** Quarter notes a minute. */
  tempo: number;
  articulation: Articulation;
  /** MB: the program carries on while the notes wait in a queue. */
  background: boolean;
};

/** GW-BASIC's state when it starts or clears: octave 4, quarter notes, 120 a minute, normal, foreground. */
export const START_STATE: PlayState = { octave: 4, length: 4, tempo: 120, articulation: "normal", background: false };

/** One instruction for the speaker driver: a tone (or silence, hz 0) for a number of 1/400 s units. */
export type SpeakerCommand = {
  hz: number;
  units: number;
  /** The note as a MIDI number, for the keyboard and the falling notes; null for silence. */
  midi: number | null;
  /** True for the short silence MN and MS leave after a note, rather than a written pause. */
  gap?: boolean;
};

/** The driver's unit: 400 of them make a second. */
export const UNITS_PER_SECOND = 400;

/** The top octave (6) in whole hertz, C to B, as the 1983 source lists it. */
const TOP_OCTAVE_HZ = [4186, 4435, 4699, 4978, 5274, 5588, 5920, 6272, 6645, 7040, 7459, 7902];

/** Semitones above C for each letter. */
const LETTER_STEP: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** "Illegal function call": the error GW-BASIC stops with. */
export class PlayError extends Error {
  constructor(
    message: string,
    readonly at: number,
  ) {
    super(`${message} at character ${at + 1}`);
  }
}

/** The tone PLAY asks for: the table's frequency halved (6 − octave) times, the last bit rounded up. */
export function playHz(octave: number, step: number) {
  const top = TOP_OCTAVE_HZ[step];
  const shift = 6 - octave;
  if (shift === 0) return top;
  return (top >> shift) + ((top >> (shift - 1)) & 1);
}

/** The MIDI number of a note in PLAY's octaves (octave 2's A is A4, 440 Hz). */
export const playMidi = (octave: number, step: number) => 12 * octave + step + 36;

/** A note's whole length in units: 96000 ÷ (tempo × length), then 3/2 for every dot, each step rounded down. */
export function noteUnits(tempo: number, length: number, dots = 0) {
  let units = Math.floor(96000 / (tempo * length));
  for (let i = 0; i < dots; i++) units = Math.floor((units * 3) / 2);
  return units;
}

/** Splits a note into its sound and the silence after it, the way MN, ML and MS cut it. */
export function articulate(units: number, articulation: Articulation): { sound: number; gap: number } {
  if (articulation === "legato") return { sound: units, gap: 0 };
  const shift = articulation === "staccato" ? 2 : 3;
  const keep = articulation === "staccato" ? 3 : 7;
  return { sound: Math.max(1, (units * keep) >> shift), gap: units >> shift };
}

/** Reads one PLAY string from `state`, returning the speaker commands and the state it leaves. */
export function play(source: string, from: PlayState = START_STATE): { commands: SpeakerCommand[]; state: PlayState } {
  const state = { ...from };
  const commands: SpeakerCommand[] = [];
  const reader = new Reader(source);

  const emit = (hz: number, midi: number | null, units: number) => {
    if (hz === 0) {
      commands.push({ hz: 0, midi: null, units });
      return;
    }
    const { sound, gap } = articulate(units, state.articulation);
    commands.push({ hz, midi, units: sound });
    if (gap > 0) commands.push({ hz: 0, midi: null, units: gap, gap: true });
  };

  /** A note or a pause: its own length if one follows, then its dots. */
  const sound = (hz: number, midi: number | null, length: number) => {
    let units = noteUnits(state.tempo, length);
    while (reader.peek() === ".") {
      reader.next();
      units = Math.floor((units * 3) / 2);
    }
    emit(hz, midi, units);
  };

  for (;;) {
    const at = reader.position;
    const command = reader.next();
    if (command === null) break;
    if (command in LETTER_STEP) {
      const step = readAccidental(reader, command, at);
      const length = reader.number() || state.length;
      if (length > 64) throw new PlayError("Note length above 64", at);
      sound(playHz(state.octave, step), playMidi(state.octave, step), length);
      continue;
    }
    switch (command) {
      case "O":
        state.octave = reader.argument(at, 0, 6);
        break;
      case ">":
        state.octave = Math.min(6, state.octave + 1);
        break;
      case "<":
        state.octave = Math.max(0, state.octave - 1);
        break;
      case "L":
        state.length = reader.argument(at, 1, 64);
        break;
      case "T":
        state.tempo = reader.argument(at, 32, 255);
        break;
      case "P": {
        const length = reader.argument(at, 0, 64);
        if (length > 0) sound(0, null, length);
        break;
      }
      case "N": {
        const n = reader.argument(at, 0, 84);
        if (n === 0) sound(0, null, state.length);
        else sound(playHz(Math.floor((n - 1) / 12), (n - 1) % 12), playMidi(Math.floor((n - 1) / 12), (n - 1) % 12), state.length);
        break;
      }
      case "M":
        readMeta(reader, state, at);
        break;
      default:
        throw new PlayError(`Unknown PLAY command "${command}"`, at);
    }
  }
  return { commands, state };
}

/**
 * A note letter and its sharp or flat, as a step above the octave's C. Only
 * black keys may be sharpened or flattened: C-, B#, E# and F- stop the program.
 */
function readAccidental(reader: Reader, letter: string, at: number) {
  const step = LETTER_STEP[letter];
  const mark = reader.peek();
  if (mark !== "#" && mark !== "+" && mark !== "-") return step;
  reader.next();
  const flat = mark === "-";
  if ((flat && (letter === "C" || letter === "F")) || (!flat && (letter === "B" || letter === "E"))) {
    throw new PlayError(`${letter}${mark} is not a black key`, at);
  }
  // A- is the G# of the same octave: the table never wraps round to the octave below.
  return step + (flat ? -1 : 1);
}

/** MN, ML, MS set the articulation; MF and MB the foreground or background. */
function readMeta(reader: Reader, state: PlayState, at: number) {
  const which = reader.next();
  if (which === "N") state.articulation = "normal";
  else if (which === "L") state.articulation = "legato";
  else if (which === "S") state.articulation = "staccato";
  else if (which === "F") state.background = false;
  else if (which === "B") state.background = true;
  else throw new PlayError(`Unknown music mode "M${which ?? ""}"`, at);
}

/** Walks a PLAY string the way MACLNG does: spaces skipped, letters read as capitals. */
class Reader {
  position = 0;
  constructor(private readonly text: string) {}

  private skipSpaces() {
    while (this.text[this.position] === " ") this.position++;
  }

  peek(): string | null {
    this.skipSpaces();
    const ch = this.text[this.position];
    return ch === undefined ? null : ch.toUpperCase();
  }

  next(): string | null {
    const ch = this.peek();
    if (ch !== null) this.position++;
    return ch;
  }

  /** The digits that follow, or 0 when none do. */
  number() {
    let value = 0;
    let digits = 0;
    for (let ch = this.peek(); ch !== null && ch >= "0" && ch <= "9"; ch = this.peek()) {
      value = value * 10 + Number(ch);
      digits++;
      this.next();
    }
    return digits ? value : 0;
  }

  /** A command's number, which must be there and in range. */
  argument(at: number, min: number, max: number) {
    const ch = this.peek();
    if (ch === null || ch < "0" || ch > "9") throw new PlayError("Missing number", at);
    const value = this.number();
    if (value < min || value > max) throw new PlayError(`${value} is out of range ${min}–${max}`, at);
    return value;
  }
}
