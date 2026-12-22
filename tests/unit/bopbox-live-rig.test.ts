import { afterAll, describe, expect, it } from "vitest";
import { STYLES, type StyleId } from "@/lib/music/arrange";
import { SOLO_INSTRUMENTS, type SoloInstrumentId } from "@/lib/music/arrange/patches";
import { songs } from "@/lib/music/songs";
import { describeExample, markdownReport, REPORT_PATH, runShow, totalViolations, writeReports, type ShowCase, type ShowReport } from "./bopbox-live-check";

/*
 * Every Live-view show, drawn through a whole tune without a browser. A show
 * passes only when no body bends past its limits, comes apart, misses its
 * contact, is painted in the wrong order or sinks into the floor.
 *
 * LIVE_REPORT=1 prints the per-show table; LIVE_ALL=1 also sweeps every tune
 * in every style and solo instrument, report only.
 */

type Case = ShowCase & { name: string };

const SHOW_CASES: Case[] = [
  { name: "concert", songId: "tell", styleId: "orchestra" },
  { name: "concert-forty", songId: "forty", styleId: "original" },
  { name: "musicRoom", songId: "minuetG", styleId: "original" },
  { name: "pop", songId: "pop", styleId: "pop" },
  { name: "jazz", songId: "blue", styleId: "jazz" },
  { name: "dangdut", songId: "sirihKuning", styleId: "dangdut" },
  { name: "reggae", songId: "pop", styleId: "reggae" },
  { name: "keroncong", songId: "sirihKuning", styleId: "keroncong" },
  { name: "djBooth koplo", songId: "pop", styleId: "koplo" },
  { name: "djBooth house", songId: "pop", styleId: "house" },
  { name: "cypher", songId: "pop", styleId: "hiphop" },
  { name: "pianoCam", songId: "minuetG", styleId: "solo", instrument: "piano" },
  { name: "recital", songId: "minuetG", styleId: "solo", instrument: "violin" },
  { name: "pc5150", songId: "tell", styleId: "pc81" },
  { name: "robotLab", songId: "march", styleId: "remix" },
  { name: "rooftop", songId: "dandy", styleId: "lofi" },
  // Players the tunes above leave out: the folk instruments, the jarocho harp, the koto pair, the orchestra's percussion.
  { name: "concert-hat", songId: "hat", styleId: "original" },
  { name: "concert-sakura", songId: "sakura", styleId: "original" },
  { name: "concert-pop", songId: "pop", styleId: "original" },
  { name: "concert-march", songId: "march", styleId: "orchestra" },
  // Every solo instrument on the shortest tune.
  ...SOLO_INSTRUMENTS.filter(({ id }) => id !== "piano").map(({ id }): Case => ({ name: `recital ${id}`, songId: "hat", styleId: "solo", instrument: id })),
];

/** A beat in six keeps a quick gesture (a stick, a strum) from falling between two checks. */
const STEP = 1 / 6;
const SWEEP_STEP = 1 / 3;
const COLLECTED: ShowReport[] = [];
const ONE_SHOW = 180_000;

afterAll(() => {
  writeReports(COLLECTED);
  if (process.env.LIVE_REPORT) process.stdout.write(`\n${markdownReport(COLLECTED)}\n\nFull report: ${REPORT_PATH}\n`);
});

describe("Live view rig", () => {
  for (const { name, ...show } of SHOW_CASES) {
    it(
      `${name} stays inside its limits`,
      async () => {
        const report = await runShow(show, { step: STEP });
        COLLECTED.push(report);
        const examples = report.examples.slice(0, 6).map(describeExample);
        expect(totalViolations(report), `${report.badFrames} of ${report.frames} frames:\n${examples.join("\n")}`).toBe(0);
        // The robot isn't a Figure, but it reports its laptop screen and hands, so the screen-behind-hands rule is judged.
        if (name === "robotLab") expect(report.bodyFrames, "the checker saw no robot").toBeGreaterThan(0);
      },
      ONE_SHOW,
    );
  }
});

/** Every tune in every style, and every solo instrument for Solo. */
function sweepCases(): ShowCase[] {
  const instruments: SoloInstrumentId[] = SOLO_INSTRUMENTS.map((instrument) => instrument.id);
  const casesFor = (songId: string, styleId: StyleId): ShowCase[] => (styleId === "solo" ? instruments.map((instrument) => ({ songId, styleId, instrument })) : [{ songId, styleId }]);
  return songs.flatMap((song) => STYLES.flatMap((style) => casesFor(song.id, style.id)));
}

describe.runIf(process.env.LIVE_ALL)("Live view rig, every tune in every style", () => {
  it(
    "reports",
    async () => {
      for (const show of sweepCases()) COLLECTED.push(await runShow(show, { step: SWEEP_STEP }));
    },
    60 * 60_000,
  );
});
