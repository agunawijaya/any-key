import { PATCH } from "../arrange/patches";
import type { Arrangement } from "../arrange/types";
import { play, START_STATE, UNITS_PER_SECOND, type SpeakerCommand } from "./play";
import { listingById, type Listing, type ListingId } from "./programs";

/*
 * A listing run from top to bottom: every PLAY statement in order, the state
 * (octave, length, tempo, articulation) carried from one to the next as BASIC
 * carries it, and the speaker commands laid end to end in seconds.
 */

/** The 8253 timer's input clock: the speaker sounds 1,193,180 Hz divided by a whole number. */
const PIT_CLOCK = 1193180;

/** BASIC's background queue holds 32 tones and silences; a program ends once the rest fit in it. */
const BACKGROUND_QUEUE = 32;

export type ListingNote = { at: number; dur: number; hz: number; midi: number; play: number };

export type ListingRun = {
  notes: ListingNote[];
  /** Seconds from the first note to the last silence. */
  length: number;
  /** When each PLAY statement starts sounding, in seconds. */
  playStarts: number[];
  /** When BASIC prints "Ok": at the end in the foreground, earlier in the background, while the queue still plays. */
  promptAt: number;
};

/** What the speaker really sounds for a requested frequency: the timer divides its clock by a whole number. */
export const speakerHz = (hz: number) => PIT_CLOCK / Math.floor(PIT_CLOCK / hz);

const cache = new Map<ListingId, ListingRun>();

export function runListing(id: ListingId): ListingRun {
  const cached = cache.get(id);
  if (cached) return cached;
  const run = runPlays(listingById(id));
  cache.set(id, run);
  return run;
}

function runPlays(listing: Listing): ListingRun {
  let state = START_STATE;
  const timeline: { at: number; command: SpeakerCommand; play: number }[] = [];
  const playStarts: number[] = [];
  let units = 0;
  listing.plays.forEach((source, index) => {
    playStarts.push(units / UNITS_PER_SECOND);
    const result = play(source, state);
    state = result.state;
    for (const command of result.commands) {
      timeline.push({ at: units, command, play: index });
      units += command.units;
    }
  });
  const notes = timeline
    .filter((t) => t.command.hz > 0 && t.command.midi !== null)
    .map((t) => ({
      at: t.at / UNITS_PER_SECOND,
      dur: t.command.units / UNITS_PER_SECOND,
      hz: speakerHz(t.command.hz),
      midi: t.command.midi!,
      play: t.play,
    }));
  const length = units / UNITS_PER_SECOND;
  const lastQueued = timeline[Math.max(0, timeline.length - BACKGROUND_QUEUE)];
  const promptAt = state.background && lastQueued ? lastQueued.at / UNITS_PER_SECOND : length;
  return { notes, length, playStarts, promptAt };
}

/** The tune a listing is playing at a given second (MAGDALEN.BAS plays two). */
export function listingSongAt(id: ListingId, seconds: number) {
  const listing = listingById(id);
  const { playStarts } = runListing(id);
  let songId = listing.parts[0].songId;
  for (const part of listing.parts) if (playStarts[part.fromPlay] <= seconds + 1e-6) songId = part.songId;
  return songId;
}

/**
 * The run as an arrangement for the PC speaker, one beat to the second. Each
 * PLAY statement that sounds is one "bar", so the arrows step string by string.
 */
export function listingArrangement(id: ListingId): Arrangement {
  const run = runListing(id);
  const starts = run.playStarts.map((at, i) => ({ at, end: run.playStarts[i + 1] ?? run.length })).filter((s) => s.end - s.at > 1e-6);
  return {
    songId: `listing:${id}`,
    version: "short",
    styleId: "pc81",
    label: listingById(id).file,
    bpm: 60,
    meter: { top: 4, bottom: 4 },
    barBeats: 4,
    feel: "four",
    length: run.length,
    swing: 0.5,
    tracks: [
      {
        id: "speaker",
        name: "PC speaker",
        role: "melody",
        patch: PATCH.pcSpeaker,
        color: "#c9f73a",
        notes: run.notes.map((n) => ({ at: n.at, dur: n.dur, pitch: n.midi, vel: 100, hz: n.hz })),
        automation: [],
        volume: 100,
        pan: 64,
        reverb: 0,
        chorus: 0,
      },
    ],
    passes: [{ at: 0, length: run.length }],
    grid: starts.map((s) => ({ at: s.at, len: s.end - s.at })),
    tempos: [{ at: 0, bpm: 60 }],
    toSongBeat: () => null,
    fromSongBeat: () => 0,
    gain: 1,
  };
}
