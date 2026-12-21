import { describe, expect, it } from "vitest";
import { JUKEBOX_TUNES, LISTING_TUNES, listened } from "@/lib/music/badges";
import { LISTINGS } from "@/lib/music/listings/programs";
import { ORIGINAL_SCORES } from "@/lib/music/original";
import { fullSongs, songById, songs } from "@/lib/music/songs";

/*
 * The three tunes prompt 13 added from the GW-BASIC listings: William Tell
 * (M), the Minuet in G (N) and the Musette in D (P), after the eleven 1981
 * tunes and Sirih Kuning, whose letters stay where they were.
 */

const empty = { tunesPlayed: [] as string[], stylesTried: [] as string[], fullHeard: [] as string[] };

describe("the three listing tunes", () => {
  it("keeps A to L and adds M, N and P (O is the length switch)", () => {
    expect(songs.slice(0, 12).map((s) => s.letter).join("")).toBe("ABCDEFGHIJKL");
    expect(songs.slice(12).map((s) => [s.letter, s.id])).toEqual([
      ["M", "tell"],
      ["N", "minuetG"],
      ["P", "musette"],
    ]);
    expect(new Set(songs.map((s) => s.letter)).size).toBe(songs.length);
  });

  it("writes William Tell as the finale's trumpet call and galop: 34 bars of 2/4 in E, at 152", () => {
    const short = songById("tell");
    expect(short).toMatchObject({ bars: 34, pickup: 0, bpm: 152, tonic: "E", mode: "major" });
    expect(short.meter).toEqual({ top: 2, bottom: 4 });
    const full = songById("tell", "full");
    expect(full.bars).toBe(252);
    // The 1981 length is the first two sections of the whole finale.
    expect(full.excerptAt).toBe(0);
    expect(full.excerptEnd).toBe(short.length);
    expect(full.sections.filter((s) => s.name === "Coda")).toHaveLength(2);
  });

  it("plays the Minuet's eight bars as MENUET.BAS does: bars 1–6, then the close of the first half", () => {
    const short = songById("minuetG");
    const full = songById("minuetG", "full");
    expect(short).toMatchObject({ bars: 8, pickup: 0, bpm: 120 });
    expect(short.meter).toEqual({ top: 3, bottom: 4 });
    expect(full.bars).toBe(64);
    const barNotes = (song: typeof short, bar: number) => song.notes.filter((n) => n.at >= bar * 3 && n.at < bar * 3 + 3).map((n) => n.pitch);
    for (let bar = 0; bar < 6; bar++) expect(barNotes(short, bar)).toEqual(barNotes(full, bar));
    expect(barNotes(short, 6)).toEqual(barNotes(full, 14));
    expect(barNotes(short, 7)).toEqual(barNotes(full, 15));
  });

  it("writes the Musette's opening phrase over its drone, and the whole piece as first half, second half and da capo", () => {
    const short = songById("musette");
    const full = songById("musette", "full");
    expect(short).toMatchObject({ bars: 8, pickup: 0, tonic: "D" });
    expect(short.meter).toEqual({ top: 2, bottom: 4 });
    expect(full.bars).toBe(8 + 8 + 12 + 12 + 8);
  });

  it("gives all three a full version and an Original Score", () => {
    for (const id of LISTING_TUNES) {
      expect(fullSongs.has(id)).toBe(true);
      expect(ORIGINAL_SCORES.find((s) => s.songId === id)?.kind).toBe("composer");
    }
    const tell = ORIGINAL_SCORES.find((s) => s.songId === "tell");
    expect(tell?.kind === "composer" && tell.form.slice(0, 2)).toEqual(["1-17", "18-34"]);
    expect(tell?.kind === "composer" && typeof tell.fallback).toBe("function");
  });

  it("says where each listing's PLAY strings come from", () => {
    for (const listing of LISTINGS) expect(listing.labels).toHaveLength(listing.plays.length);
  });
});

describe("keycaps for the new tunes", () => {
  it("keeps Whole Jukebox on the twelve tunes A to L", () => {
    expect(JUKEBOX_TUNES).toEqual(songs.slice(0, 12).map((s) => s.id));
    let record = empty;
    let badges: string[] = [];
    for (const id of JUKEBOX_TUNES) ({ record, badges } = listened(record, id, "orchestra"));
    expect(badges).toContain("whole-jukebox");
    expect(badges).not.toContain("not-actually-bach");
  });

  it("gives Not Actually Bach for William Tell, the Minuet and the Musette", () => {
    let record = empty;
    let badges: string[] = [];
    for (const id of LISTING_TUNES) ({ record, badges } = listened(record, id, "pop"));
    expect(badges).toContain("not-actually-bach");
    expect(badges).not.toContain("whole-jukebox");
  });
});
