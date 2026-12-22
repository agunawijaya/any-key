import { describe, expect, it } from "vitest";
import { arrange } from "@/lib/music/arrange";
import { REMIX_GENRES } from "@/lib/music/arrange/remixes";
import { Performance } from "@/lib/music/perform/cues";
import { hasFull, songById, songs } from "@/lib/music/songs";
import type { SongVersion } from "@/lib/music/score";
import { buildRemixStory, chapterAt, chordSymbol, drumBar, ENVELOPE_POINTS } from "@/components/bopbox/live/shows/remixStory";

/*
 * The AI Remix robot's screen draws from this story: what the tune was, what
 * the remix made of it and when each chapter is shown. Checked for every tune.
 */

const cases = songs.flatMap((song) => {
  const versions: SongVersion[] = hasFull(song.id) ? ["short", "full"] : ["short"];
  return versions.map((version) => ({ id: song.id, version }));
});

describe.each(cases)("remix story for $id ($version)", ({ id, version }) => {
  const arrangement = arrange(id, "remix", "piano", version);
  const perf = new Performance(arrangement);
  const song = songById(id, version);
  const story = buildRemixStory(perf);
  const drummed = arrangement.tracks.some((t) => t.patch.drums);

  it("tells the tune and the remix apart", () => {
    expect(story.genre).toBe(REMIX_GENRES[id].genre);
    expect(story.why).toBe(REMIX_GENRES[id].why);
    expect(story.remix.bpm).toBe(arrangement.bpm);
    expect(story.remix.meter).toBe(`${arrangement.meter.top}/${arrangement.meter.bottom}`);
    expect(story.original.bpm).toBe(song.bpm);
    expect(story.original.key).toContain(song.tonic);
    expect(story.original.key).toContain(song.mode === "in" ? "in" : song.mode);
    expect(story.tracks.map((t) => t.id)).toEqual(arrangement.tracks.map((t) => t.id));
    expect(story.original.melody.length).toBeGreaterThan(0);
    expect(story.remix.lead.length).toBeGreaterThan(0);
    expect(story.chords.length).toBeGreaterThan(0);
  });

  it("offers four genres and picks exactly one", () => {
    expect(story.candidates).toHaveLength(4);
    expect(new Set(story.candidates.map((c) => c.genre)).size).toBe(4);
    const chosen = story.candidates.filter((c) => c.chosen);
    expect(chosen.map((c) => c.genre)).toEqual([story.genre]);
    expect(chosen[0].fit).toBe(1);
  });

  it("measures the loudness", () => {
    expect(story.envelope).toHaveLength(ENVELOPE_POINTS);
    expect(Math.max(...story.envelope)).toBeCloseTo(1, 9);
  });

  it("lays six chapters back to back", () => {
    expect(story.steps).toHaveLength(6);
    expect(story.steps[0].from).toBe(0);
    story.steps.forEach((step, i) => {
      expect(step.to).toBeGreaterThan(step.from);
      if (i) expect(step.from).toBeCloseTo(story.steps[i - 1].to, 9);
      expect(step.log.length).toBeLessThanOrEqual(36);
    });
    expect(story.steps[5].to).toBeLessThan(story.duration);
    story.steps.forEach((step, i) => expect(chapterAt(story, (step.from + step.to) / 2).step?.id).toBe(story.steps[i].id));
    expect(chapterAt(story, story.steps[5].to + 1).step).toBeUndefined();
  });

  it("shows the drums only when there are some", () => {
    expect(story.drumRows.length === 0).toBe(!drummed);
    if (!drummed) return;
    const beat = perf.downbeatOfTune + arrangement.barBeats;
    const bar = drumBar(perf, story, beat);
    expect(bar.rows).toHaveLength(story.drumRows.length);
    expect(bar.rows.flat().some((v) => v > 0)).toBe(true);
  });
});

describe("chordSymbol", () => {
  it("spells flats only in flat keys and names every quality", () => {
    expect(chordSymbol(10, "maj", true)).toBe("Bb");
    expect(chordSymbol(10, "min7", false)).toBe("A#m7");
    expect(chordSymbol(7, "dom7", false)).toBe("G7");
    expect(chordSymbol(0, "maj7", false)).toBe("Cmaj7");
  });
});
