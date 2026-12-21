import { describe, expect, it } from "vitest";
import { articulate, noteUnits, play, PlayError, playHz, playMidi, START_STATE } from "@/lib/music/listings/play";
import { LISTINGS, listingById } from "@/lib/music/listings/programs";
import { listingArrangement, listingSongAt, runListing, speakerHz } from "@/lib/music/listings/run";

/*
 * Every expected value below was worked out by hand from GW-BASIC's source:
 * units = 96000 ÷ (tempo × length), rounded down; ×3/2 per dot; MN keeps
 * (units × 7) >> 3 and rests units >> 3; the top octave's hertz shifted right
 * (6 − octave) times with the last bit rounded up.
 */

const sounds = (source: string, from = START_STATE) => play(source, from).commands;

describe("GW-BASIC PLAY: pitch", () => {
  it("puts A 440 in octave 2, so octave 3 starts an octave above middle C", () => {
    expect(playHz(2, 9)).toBe(440);
    expect(playMidi(2, 9)).toBe(69);
    expect(playHz(3, 0)).toBe(523); // 4186 >> 3 = 523.25, the dropped bit is 0
    expect(playMidi(3, 0)).toBe(72);
  });

  it("rounds the last shifted bit up", () => {
    expect(playHz(4, 0)).toBe(1047); // 4186 >> 2 = 1046, the dropped bit is 1
    expect(playHz(0, 0)).toBe(65); // 4186 >> 6 = 65.4
    expect(playHz(6, 11)).toBe(7902);
  });

  it("reads sharps (# or +) and flats (-), and A- as the G# of the same octave", () => {
    const [sharp] = sounds("O2 C#");
    const [plus] = sounds("O2 C+");
    const [flat] = sounds("O2 D-");
    const [aFlat] = sounds("O2 A-");
    expect(sharp.midi).toBe(61);
    expect(plus.midi).toBe(61);
    expect(flat.midi).toBe(61);
    expect(aFlat.midi).toBe(68);
  });

  it("stops on a sharp or flat that is not a black key, as GW-BASIC does", () => {
    for (const bad of ["C-", "B#", "E+", "F-"]) expect(() => sounds(bad)).toThrow(PlayError);
  });

  it("plays N1 as octave 0's C and N0 as a rest", () => {
    const [low] = sounds("N1");
    expect(low).toMatchObject({ midi: 36, hz: 65 });
    const [rest] = sounds("N0");
    expect(rest).toMatchObject({ hz: 0, midi: null });
  });

  it("moves the octave with > and <, within 0 to 6", () => {
    const { state } = play("O6 > > O0 <");
    expect(state.octave).toBe(0);
    expect(play("O5 > >").state.octave).toBe(6);
  });
});

describe("GW-BASIC PLAY: time", () => {
  it("counts a quarter at T120 as 200 units, cut 175 + 25 by MN", () => {
    expect(noteUnits(120, 4)).toBe(200);
    expect(sounds("T120 L4 C")).toEqual([
      { hz: 1047, midi: 84, units: 175 },
      { hz: 0, midi: null, units: 25, gap: true },
    ]);
  });

  it("multiplies by 3/2 for every dot, rounding down each time", () => {
    expect(noteUnits(150, 8, 0)).toBe(80);
    expect(noteUnits(150, 8, 2)).toBe(180);
    expect(noteUnits(150, 8, 5)).toBe(607); // 80, 120, 180, 270, 405, 607
    const [d] = sounds("T150 L8 O3 D..");
    expect(d.units).toBe(157); // (180 × 7) >> 3
  });

  it("lets a note carry its own length, up to 64 (e56 at T155 is 11 units)", () => {
    expect(sounds("T155 ML E56")[0].units).toBe(11);
    expect(sounds("T155 L16 ML E")[0].units).toBe(38);
    expect(() => sounds("E65")).toThrow(PlayError);
    expect(sounds("T120 L4 ML E0")[0].units).toBe(200); // a length of 0 means the default
  });

  it("cuts notes 7/8 (MN), 3/4 (MS) or not at all (ML), each part rounded down", () => {
    expect(articulate(38, "normal")).toEqual({ sound: 33, gap: 4 }); // a unit is lost
    expect(articulate(100, "staccato")).toEqual({ sound: 75, gap: 25 });
    expect(articulate(100, "legato")).toEqual({ sound: 100, gap: 0 });
    expect(articulate(1, "normal")).toEqual({ sound: 1, gap: 0 });
  });

  it("plays pauses, dotted or not, with no gap, and P0 as nothing", () => {
    expect(sounds("T195 P9")).toEqual([{ hz: 0, midi: null, units: 54 }]);
    expect(sounds("T120 P4.")).toEqual([{ hz: 0, midi: null, units: 300 }]);
    expect(sounds("P0")).toEqual([]);
  });

  it("checks ranges: O 0–6, L 1–64, T 32–255", () => {
    expect(() => sounds("O7")).toThrow(PlayError);
    expect(() => sounds("L0")).toThrow(PlayError);
    expect(() => sounds("T31")).toThrow(PlayError);
    expect(() => sounds("L")).toThrow(PlayError);
  });

  it("ignores spaces and case, and keeps its state from one string to the next", () => {
    const first = play("t180 l8 o3 mn");
    expect(first.state).toMatchObject({ tempo: 180, length: 8, octave: 3, articulation: "normal" });
    const second = play("G", first.state);
    expect(second.commands[0]).toMatchObject({ midi: 79, units: 57 }); // 96000 ÷ 1440 = 66; (66 × 7) >> 3
  });

  it("knows background and foreground music", () => {
    expect(play("MB").state.background).toBe(true);
    expect(play("MB MF").state.background).toBe(false);
  });
});

describe("the three listings", () => {
  it("all run without an error", () => {
    for (const listing of LISTINGS) expect(runListing(listing.id).notes.length).toBeGreaterThan(30);
  });

  it("plays WMTELL.BAS's hundred strings after its set-up string, about three minutes of finale", () => {
    expect(listingById("wmtell").plays).toHaveLength(101);
    const run = runListing("wmtell");
    expect(run.length).toBeGreaterThan(180);
    expect(run.length).toBeLessThan(195);
    // Background music: "Ok" comes back while the last 32 tones and silences still play.
    expect(run.promptAt).toBeLessThan(run.length);
  });

  it("opens WMTELL.BAS on the trumpet call: B4 three times, the first a quarter with its staccato pair", () => {
    const [first, second, third] = runListing("wmtell").notes;
    expect(first).toMatchObject({ midi: 71 });
    expect(second.midi).toBe(71);
    expect(third.midi).toBe(71);
    expect(first.dur).toBeCloseTo(0.335, 3); // T155 L4 = 154 units, MN keeps 134
  });

  it("ends MAGDALEN.BAS on a G held through five dots, after line 290's MID$ patch", () => {
    const { notes } = runListing("magdalen");
    const last = notes[notes.length - 1];
    expect(last.midi).toBe(67); // octave 2's G
    expect(last.dur).toBeCloseTo(((607 * 7) >> 3) / 400, 6);
  });

  it("plays the Musette and then the Minuet in MAGDALEN.BAS, with three whole rests between", () => {
    expect(listingSongAt("magdalen", 1)).toBe("musette");
    expect(listingSongAt("magdalen", 60)).toBe("minuetG");
  });

  it("plays MENUET.BAS's eight bars an octave above the written pitch", () => {
    const { notes } = runListing("menuet");
    expect(notes[0].midi).toBe(86); // O4 D: the written D5 is MIDI 74
    expect(notes[notes.length - 1].midi).toBe(79);
  });

  it("feeds the speaker model whole-number timer divisions of each tone", () => {
    expect(speakerHz(440)).toBeCloseTo(1193180 / 2711, 6);
    const arrangement = listingArrangement("menuet");
    expect(arrangement.styleId).toBe("pc81");
    expect(arrangement.tracks[0].notes[0].hz).toBeCloseTo(speakerHz(playHz(4, 2)), 6);
    expect(arrangement.grid.length).toBe(8);
  });
});
