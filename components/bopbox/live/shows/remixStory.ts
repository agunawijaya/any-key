import { remixInfo } from "@/lib/music/arrange";
import { REMIX_GENRES } from "@/lib/music/arrange/remixes";
import type { ArrNote, Track } from "@/lib/music/arrange/types";
import type { Performance } from "@/lib/music/perform/cues";
import type { ScoreNote, Song } from "@/lib/music/score";
import { songById } from "@/lib/music/songs";
import { hashString, pitchName, seeded, type ChordQuality } from "@/lib/music/theory";

/*
 * The "making of" behind the AI Remix robot's screen: what the tune was, what
 * the remix did to it, and when each step is shown. Everything is read from
 * the arrangement, so the screen only has to draw it.
 */

export type StepId = "listen" | "genre" | "reshape" | "beat" | "harmony" | "mix";

/** One chapter of the making-of, in song seconds. */
export type StoryStep = { id: StepId; title: string; from: number; to: number; log: string };

/** A note on a small piano roll, beats from the start of its window. */
export type RollNote = { at: number; dur: number; pitch: number };

export type DrumRow = { label: "Kick" | "Snare" | "Hats" | "Perc"; pitches: number[] };

export type RemixStory = {
  songTitle: string;
  genre: string;
  /** REMIX_GENRES[songId].why, verbatim. */
  why: string;
  original: {
    key: string;
    bpm: number;
    meter: string;
    /** Lowest to highest written note of the tune, e.g. "E4–E6". */
    range: string;
    melody: RollNote[];
    /** Window length in song beats. */
    span: number;
  };
  remix: {
    bpm: number;
    meter: string;
    leadId: string;
    leadName: string;
    leadColor: string;
    lead: RollNote[];
    /** Window length in arrangement beats. */
    span: number;
    /** Semitones the lead sits from the original, rounded to whole octaves. */
    registerShift: number;
  };
  /** Four genres: the chosen one plus three others; `fit` is a bar length only, chosen = 1. */
  candidates: { genre: string; fit: number; chosen: boolean }[];
  /** Drum rows present in this remix; empty when it has no drum track. */
  drumRows: DrumRow[];
  drumTrackId?: string;
  /** Chord symbols across the arrangement, arrangement beats, identical neighbours merged. */
  chords: { at: number; dur: number; symbol: string }[];
  bassTrackId?: string;
  tracks: { id: string; name: string; color: string; drums: boolean }[];
  /** Loudness of the whole remix, ENVELOPE_POINTS values 0..1 across `duration` seconds (max = 1). */
  envelope: number[];
  /** Song seconds the arrangement lasts. */
  duration: number;
  /** Six chapters back to back from second 0; after the last one the live view stays. */
  steps: StoryStep[];
};

export const ENVELOPE_POINTS = 240;

const STEPS: { id: StepId; title: string }[] = [
  { id: "listen", title: "Listening" },
  { id: "genre", title: "Choosing a genre" },
  { id: "reshape", title: "Reshaping the melody" },
  { id: "beat", title: "Building the beat" },
  { id: "harmony", title: "Harmony and bass" },
  { id: "mix", title: "Mixing" },
];

const STEP_SECONDS = 5.5;
/** The chapters never take more than this share of the remix. */
const STEPS_SHARE = 0.75;
const PHRASE_MIN_NOTES = 8;
const PHRASE_MAX_BARS = 2;
const DRUM_ENVELOPE_SECONDS = 0.12;
const EPS = 1e-6;
/** The screen's terminal fits about this many monospace characters. */
const LOG_WIDTH = 36;

const ROW_LABELS: DrumRow["label"][] = ["Kick", "Snare", "Hats", "Perc"];
const KICKS = [35, 36];
const SNARES = [37, 38, 39, 40];
const HATS = [42, 44, 46, 51, 53, 54, 69, 70, 82];

const SHARP_ROOTS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const FLAT_ROOTS = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"];
const SUFFIX: Record<ChordQuality, string> = { maj: "", min: "m", dom7: "7", maj7: "maj7", min7: "m7", dim: "dim", sus4: "sus4", maj6: "6", min6: "m6" };
const FLAT_MAJOR_TONICS = [5, 10, 3, 8, 1];
const FLAT_MINOR_TONICS = [2, 7, 0, 5];

export function chordSymbol(root: number, quality: ChordQuality, flats: boolean) {
  const names = flats ? FLAT_ROOTS : SHARP_ROOTS;
  return names[((root % 12) + 12) % 12] + SUFFIX[quality];
}

/** The first wording that fits the screen; the last one is cut to fit when none does. */
function fitLog(...wordings: string[]) {
  return wordings.find((w) => w.length <= LOG_WIDTH) ?? wordings[wordings.length - 1].slice(0, LOG_WIDTH);
}

const isDrums = (track: Track) => !!track.patch.drums;

function rowOf(pitch: number): DrumRow["label"] {
  if (KICKS.includes(pitch)) return "Kick";
  if (SNARES.includes(pitch)) return "Snare";
  if (HATS.includes(pitch)) return "Hats";
  return "Perc";
}

function median(values: number[]) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function keyName(song: Song) {
  return song.mode === "in" ? `${song.tonic} in scale` : `${song.tonic} ${song.mode}`;
}

const meterName = (meter: { top: number; bottom: number }) => `${meter.top}/${meter.bottom}`;

function writtenRange(notes: ScoreNote[]) {
  const sounding = notes.filter((n) => n.pitch !== null);
  if (!sounding.length) return "";
  const lowest = sounding.reduce((a, b) => (b.pitch! < a.pitch! ? b : a));
  const highest = sounding.reduce((a, b) => (b.pitch! > a.pitch! ? b : a));
  const label = (n: ScoreNote) => n.name ?? pitchName(n.pitch!);
  return `${label(lowest)}–${label(highest)}`;
}

/** Where the opening phrase sits in the score: from the first sounding note, whole bars, until it has enough notes. */
function phraseWindow(song: Song) {
  const sounding = song.notes.filter((n) => n.pitch !== null);
  const start = sounding[0]?.at ?? 0;
  const bars = song.measures;
  let first = bars.findIndex((m) => m.at + m.len > start + EPS);
  if (first < 0) first = Math.max(0, bars.length - 1);
  // A pickup belongs to the bar after it.
  const lastOfFirst = bars[first]?.number === 0 && bars[first + 1] ? first + 1 : first;
  let end = start + song.barBeats;
  let notes: ScoreNote[] = [];
  for (let count = 1; count <= PHRASE_MAX_BARS; count++) {
    const bar = bars[Math.min(lastOfFirst + count - 1, bars.length - 1)];
    end = bar ? bar.at + bar.len : start + song.barBeats * count;
    notes = sounding.filter((n) => n.at >= start - EPS && n.at < end - EPS);
    if (notes.length >= PHRASE_MIN_NOTES) break;
  }
  return { start, end, notes };
}

const toRoll = (notes: { at: number; dur: number; pitch: number | null }[], from: number): RollNote[] =>
  notes.map((n) => ({ at: n.at - from, dur: n.dur, pitch: n.pitch! }));

function leadTrack(perf: Performance) {
  return (perf.tracks.find((c) => c.track.role === "melody" && !isDrums(c.track)) ?? perf.tracks.find((c) => !isDrums(c.track)) ?? perf.tracks[0]).track;
}

/** The lead's notes for the phrase; another melody track or a later stretch stands in when the lead is silent there. */
function leadPhrase(perf: Performance, lead: Track, from: number, to: number) {
  const inside = (notes: ArrNote[]) => notes.filter((n) => n.at >= from - EPS && n.at < to - EPS);
  const melodies = perf.tracks.map((c) => c.track).filter((t) => t.role === "melody" && !isDrums(t));
  for (const track of [lead, ...melodies.filter((t) => t !== lead)]) {
    const notes = inside(track.notes);
    if (notes.length) return notes;
  }
  return lead.notes.filter((n) => n.at >= from - EPS).slice(0, PHRASE_MIN_NOTES);
}

function pickCandidates(songId: string, chosen: string) {
  const others = [...new Set(Object.values(REMIX_GENRES).map((g) => g.genre))].filter((g) => g !== chosen);
  const rng = seeded(hashString(songId));
  const picked: string[] = [];
  while (picked.length < 3 && others.length) picked.push(others.splice(Math.floor(rng() * others.length), 1)[0]);
  const candidates = picked.map((genre) => ({ genre, fit: 0.35 + rng() * 0.45, chosen: false }));
  candidates.splice(1 + Math.floor(rng() * 2), 0, { genre: chosen, fit: 1, chosen: true });
  return candidates;
}

function drumRowsOf(track: Track | undefined): DrumRow[] {
  if (!track) return [];
  const pitches = [...new Set(track.notes.map((n) => n.pitch))].sort((a, b) => a - b);
  return ROW_LABELS.map((label) => ({ label, pitches: pitches.filter((p) => rowOf(p) === label) })).filter((row) => row.pitches.length);
}

function chordsOf(perf: Performance, song: Song) {
  const flats = FLAT_MAJOR_TONICS.includes(song.tonicPc) || (song.mode === "minor" && FLAT_MINOR_TONICS.includes(song.tonicPc));
  const merged: RemixStory["chords"] = [];
  for (const span of perf.arrangement.chords ?? []) {
    const symbol = chordSymbol(span.chord.root, span.chord.quality, flats);
    const previous = merged[merged.length - 1];
    if (previous?.symbol === symbol) previous.dur = span.at + span.dur - previous.at;
    else merged.push({ at: span.at, dur: span.dur, symbol });
  }
  return merged;
}

function loudness(perf: Performance, duration: number) {
  const slice = duration / ENVELOPE_POINTS;
  const sums = new Array<number>(ENVELOPE_POINTS).fill(0);
  for (const { track, lane } of perf.tracks) {
    const gain = track.volume / 127;
    for (const hit of lane.hits) {
      const end = isDrums(track) ? Math.min(hit.end, hit.t + DRUM_ENVELOPE_SECONDS) : hit.end;
      const first = Math.min(ENVELOPE_POINTS - 1, Math.max(0, Math.floor(hit.t / slice)));
      const last = Math.min(ENVELOPE_POINTS - 1, Math.max(first, Math.floor((end - EPS) / slice)));
      for (let i = first; i <= last; i++) sums[i] += (hit.vel / 127) * gain;
    }
  }
  const peak = Math.max(...sums);
  return peak > 0 ? sums.map((s) => s / peak) : sums;
}

/** Back-to-back chapters of whole bars, each the fewest bars that last `seconds`. */
function chapterBounds(perf: Performance, seconds: number) {
  const grid = perf.arrangement.grid;
  const bounds: { from: number; to: number }[] = [];
  let bar = 0;
  for (let i = 0; i < STEPS.length; i++) {
    const from = perf.seconds(grid[Math.min(bar, grid.length - 1)].at);
    let to = from;
    do {
      const done = grid[Math.min(bar, grid.length - 1)];
      to = perf.seconds(done.at + done.len);
      bar++;
    } while (to - from < seconds - EPS && bar < grid.length);
    bounds.push({ from, to });
  }
  return bounds;
}

function chapters(perf: Performance, duration: number) {
  const limit = duration * STEPS_SHARE;
  const generous = chapterBounds(perf, STEP_SECONDS);
  if (generous[generous.length - 1].to <= limit) return generous;
  // A short remix gets fewer bars a chapter: the most that still let all six fit, so each stays readable.
  const grid = perf.arrangement.grid;
  const firstBars = grid.findIndex((bar) => perf.seconds(bar.at) >= generous[0].to - EPS);
  for (let bars = Math.max(1, firstBars) - 1; bars > 1; bars--) {
    const bounds = evenChapters(perf, bars);
    if (bounds[bounds.length - 1].to <= limit) return bounds;
  }
  return evenChapters(perf, 1);
}

/** Back-to-back chapters of `bars` bars each. */
function evenChapters(perf: Performance, bars: number) {
  const grid = perf.arrangement.grid;
  const edge = (index: number) => {
    const bar = grid[Math.min(index, grid.length - 1)];
    return perf.seconds(index < grid.length ? bar.at : bar.at + bar.len);
  };
  return STEPS.map((_, i) => ({ from: edge(i * bars), to: edge((i + 1) * bars) }));
}

function drumHits(perf: Performance, track: Track, row: DrumRow, bar: { at: number; len: number }) {
  return track.notes.filter((n) => n.at >= bar.at - EPS && n.at < bar.at + bar.len - EPS && row.pitches.includes(n.pitch));
}

/** What the groove's usual bar holds, as "kick 4 · snare 2 · hats 8 a bar": the most common main-section bar, so a fill or a roll doesn't speak for the beat. */
function beatLog(perf: Performance, story: Pick<RemixStory, "drumRows" | "drumTrackId">) {
  const track = story.drumTrackId ? perf.track(story.drumTrackId)?.track : undefined;
  if (!track) return "> no drums: the stars keep time";
  const grid = perf.arrangement.grid;
  const main = grid.filter((bar) => perf.section(bar.at) === "main");
  const countsOf = (bar: { at: number; len: number }) => story.drumRows.map((row) => drumHits(perf, track, row, bar).length);
  const total = (counts: number[]) => counts.reduce((a, b) => a + b, 0);
  const seen = new Map<string, { counts: number[]; bars: number }>();
  for (const bar of main.length ? main : grid) {
    const counts = countsOf(bar);
    if (!total(counts)) continue;
    const key = counts.join(",");
    const entry = seen.get(key) ?? { counts, bars: 0 };
    entry.bars++;
    seen.set(key, entry);
  }
  const usual = [...seen.values()].sort((x, y) => y.bars - x.bars)[0]?.counts ?? [];
  const parts = story.drumRows.map((row, i) => ({ label: row.label.toLowerCase(), count: usual[i] ?? 0 })).filter((p) => p.count > 0);
  const line = (n: number, tail: string) => `> ${parts.slice(0, n).map((p) => `${p.label} ${p.count}`).join(" · ")}${tail}`;
  const wordings = [line(parts.length, " a bar"), line(parts.length, "")];
  for (let n = parts.length - 1; n > 0; n--) wordings.push(line(n, ""));
  return fitLog(...wordings);
}

function reshapeLog(leadName: string, shift: number) {
  const move = shift >= 24 ? "two octaves up" : shift >= 12 ? "up an octave" : shift <= -24 ? "two octaves down" : shift <= -12 ? "down an octave" : "same register";
  const name = leadName.toLowerCase();
  const room = LOG_WIDTH - `>  · ${move}`.length;
  return `> ${name.slice(0, room).trimEnd()} · ${move}`;
}

function harmonyLog(story: Pick<RemixStory, "chords" | "tracks" | "bassTrackId">, tuneStart: number) {
  const symbols = [...new Set(story.chords.filter((c) => c.at >= tuneStart - EPS).map((c) => c.symbol))].slice(0, 3);
  const bass = story.tracks.find((t) => t.id === story.bassTrackId);
  const line = (count: number, bassName?: string) => ["> chords " + symbols.slice(0, count).join(" · "), bassName].filter(Boolean).join(" · ");
  const bassName = bass?.name.toLowerCase();
  return fitLog(line(symbols.length, bassName), line(2, bassName), line(1, bassName), line(1, bassName?.slice(0, 12)));
}

export function buildRemixStory(perf: Performance): RemixStory {
  const arr = perf.arrangement;
  const song = songById(arr.songId, arr.version);
  const info = remixInfo(arr.songId);
  const genre = info?.genre ?? "Remix";

  const window = phraseWindow(song);
  const from = arr.fromSongBeat(window.start);
  const to = arr.fromSongBeat(window.end);
  const lead = leadTrack(perf);
  const leadNotes = leadPhrase(perf, lead, from, to);
  const shift = leadNotes.length && window.notes.length ? median(leadNotes.map((n) => n.pitch)) - median(window.notes.map((n) => n.pitch!)) : 0;
  const registerShift = Math.round(shift / 12) * 12 || 0;

  const drums = arr.tracks.find(isDrums);
  const bass = arr.tracks.find((t) => t.role === "bass");
  const duration = perf.seconds(arr.length);
  const tracks = arr.tracks.map((t) => ({ id: t.id, name: t.name, color: t.color, drums: isDrums(t) }));
  const base = {
    songTitle: song.title,
    genre,
    why: info?.why ?? "",
    original: {
      key: keyName(song),
      bpm: song.bpm,
      meter: meterName(song.meter),
      range: writtenRange(song.notes),
      melody: toRoll(window.notes, window.start),
      span: window.end - window.start,
    },
    remix: {
      bpm: arr.bpm,
      meter: meterName(arr.meter),
      leadId: lead.id,
      leadName: lead.name,
      leadColor: lead.color,
      lead: toRoll(leadNotes, from),
      span: to - from,
      registerShift,
    },
    candidates: pickCandidates(arr.songId, genre),
    drumRows: drumRowsOf(drums),
    drumTrackId: drums?.id,
    chords: chordsOf(perf, song),
    bassTrackId: bass?.id,
    tracks,
    envelope: loudness(perf, duration),
    duration,
  };

  const logs: Record<StepId, string> = {
    listen: fitLog(`> key ${base.original.key} · ${Math.round(song.bpm)} bpm · ${base.original.meter}`),
    genre: fitLog(`> ${genre.toLowerCase()} · ${Math.round(arr.bpm)} bpm · ${base.remix.meter}`, `> ${genre.toLowerCase().slice(0, 16)} · ${Math.round(arr.bpm)} bpm · ${base.remix.meter}`),
    reshape: reshapeLog(lead.name, registerShift),
    beat: beatLog(perf, base),
    harmony: harmonyLog(base, perf.downbeatOfTune),
    mix: fitLog(`> mixing ${tracks.length} tracks · rendering`),
  };
  const bounds = chapters(perf, duration);
  const steps = STEPS.map((step, i) => ({ ...step, ...bounds[i], log: logs[step.id] }));
  return { ...base, steps };
}

export function chapterAt(story: RemixStory, t: number): { step?: StoryStep; index: number; progress: number } {
  const index = story.steps.findIndex((s) => t < s.to);
  if (index < 0) return { index: story.steps.length, progress: 1 };
  const step = story.steps[index];
  return { step, index, progress: Math.min(1, Math.max(0, (t - step.from) / (step.to - step.from))) };
}

export function drumBar(perf: Performance, story: RemixStory, beat: number): { at: number; steps: number; rows: number[][] } {
  const bar = perf.bar(beat);
  const steps = Math.round(bar.len * 4);
  const rows = story.drumRows.map(() => new Array<number>(steps).fill(0));
  const track = story.drumTrackId ? perf.track(story.drumTrackId)?.track : undefined;
  if (track) {
    story.drumRows.forEach((row, r) => {
      for (const note of drumHits(perf, track, row, bar)) {
        const step = Math.min(steps - 1, Math.max(0, Math.floor((note.at - bar.at) * 4 + 0.001)));
        rows[r][step] = Math.max(rows[r][step], note.vel);
      }
    });
  }
  return { at: bar.at, steps, rows };
}
