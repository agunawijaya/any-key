import { barIndexAt } from "../tempo";
import type { Performance } from "./cues";

/*
 * Bar-by-bar plans for performers whose moves follow the shape of the music
 * rather than single notes: a DJ who cues in the intro and throws a hand up
 * at the drop, a dancer who drops to the floor when the tune comes in and
 * freezes on the last hit of a phrase. Plans read the arrangement's bars,
 * passes and drum density, so they land where the music changes.
 */

export type BarInfo = {
  index: number;
  at: number;
  len: number;
  section: "intro" | "main" | "outro";
  /** First bar of the tune proper: where a DJ set "drops". */
  drop: boolean;
  /** Last bar before the drop. */
  build: boolean;
  /** A drum fill or a roll: busier than the bars round it. */
  fill: boolean;
  /** Bar number within its phrase of four. */
  inPhrase: number;
  /** Last bar of a phrase of four. */
  phraseEnd: boolean;
};

/** Every bar, with what kind of moment it is. */
export function barMap(perf: Performance): BarInfo[] {
  const { grid } = perf.arrangement;
  const drums = perf.tracks.filter((c) => c.track.patch.drums);
  const counts = grid.map(() => 0);
  for (const cues of drums) for (const hit of cues.lane.hits) counts[barIndexAt(grid, hit.at)]++;
  const sorted = [...counts].filter((c) => c > 0).sort((a, b) => a - b);
  const typical = sorted[Math.floor(sorted.length / 2)] ?? 0;
  const firstMain = grid.findIndex((bar) => perf.section(bar.at + 0.01) === "main");
  return grid.map((bar, index) => {
    const section = perf.section(bar.at + 0.01);
    const fromDrop = firstMain < 0 ? index : index - firstMain;
    const inPhrase = ((fromDrop % 4) + 4) % 4;
    return {
      index,
      at: bar.at,
      len: bar.len,
      section,
      drop: index === firstMain,
      build: index === firstMain - 1,
      fill: typical > 0 && counts[index] > typical * 1.25,
      inPhrase,
      phraseEnd: inPhrase === 3,
    };
  });
}

export type DjMove = "cue" | "jog" | "faders" | "knobs" | "raise" | "pump" | "filter" | "fadeOut";

/**
 * A DJ's set, one move per bar: cueing the next record in the intro, both
 * hands on the filter for the build, a hand in the air on the drop, then
 * faders, EQ and fist pumps through the tune, the filter on every fill and
 * the fader coming down at the end.
 */
export function djPlan(bars: BarInfo[]): DjMove[] {
  const cycle: DjMove[] = ["faders", "pump", "jog", "knobs", "pump", "faders", "jog", "pump"];
  return bars.map((bar, i) => {
    if (bar.section === "intro") return bar.build ? "filter" : "cue";
    if (bar.section === "outro") return "fadeOut";
    if (bar.drop) return "raise";
    if (bar.fill) return "filter";
    return cycle[(i + Math.floor(i / 8)) % cycle.length];
  });
}

export type DanceMove =
  // On the feet.
  | "toprock"
  | "strut"
  | "hypePump"
  // Going down, and the footwork.
  | "drop"
  | "sixstep"
  | "coffee"
  | "kick"
  // Power.
  | "flare"
  | "windmill"
  | "airflare"
  | "headspin"
  // Endings.
  | "freeze"
  | "babyFreeze"
  | "shoulderFreeze"
  | "suicideDrop";

export type DanceStep = { from: number; to: number; move: DanceMove };

/** What opens each phrase after the first, in turn: a phrase always starts back on the feet. */
const OPENERS: DanceMove[] = ["hypePump", "strut", "toprock"];
/** The power move that carries each phrase after the first into its freeze, in turn. */
const POWER: DanceMove[] = ["windmill", "flare"];

/** Beats a suicide drop takes: two falling into the slap on the bar line, one to kip back up. */
const SUICIDE_FALL = 2;
const SUICIDE_RECOVERY = 1;

const inTurn = <T>(list: T[], n: number) => list[((n % list.length) + list.length) % list.length];

/**
 * A breaker's routine, keyed to the bars and built the way a real round is:
 * on the feet, down to the floor, footwork, power, a freeze to finish.
 *
 * Toprock through the intro, then down on the build's first beat and into
 * flares while it climbs. The tune comes in on the airflare, the biggest
 * trick of the night and only ever done once, which lands on the clap into a
 * headspin held through the next bar, then footwork and a chair freeze on the
 * phrase's last clap. Every later phrase opens on the feet (hype, a strut or
 * toprock, in turn), goes down for footwork in its second bar, and gives its
 * last two bars to a windmill or flares, in turn, ending on a freeze on the
 * clap: chair freezes on even phrases, baby freezes on odd ones. A fill that
 * ends a phrase gets a suicide drop instead of a freeze, when the dancer is
 * about to stand anyway: he falls through the fill, slaps the floor on the
 * next downbeat and kips up. The outro is a strut.
 */
export function dancePlan(bars: BarInfo[], clapBeat = 2): DanceStep[] {
  const steps: DanceStep[] = [];
  // A suicide drop spills over the bar line; the next bar starts after its kip-up.
  let busyUntil = -Infinity;
  const push = (from: number, to: number, move: DanceMove) => {
    const start = Math.max(from, busyUntil);
    const last = steps[steps.length - 1];
    if (last && last.move === move && Math.abs(last.to - start) < 1e-6) last.to = to;
    else if (to > start + 1e-6) steps.push({ from: start, to, move });
  };
  let down = false;
  let phrase = -1;
  let airflareDone = false;
  let headspinCarries = false;
  let lastEndingWasSuicide = false;
  bars.forEach((bar, i) => {
    const end = bar.at + bar.len;
    const next = bars[i + 1];
    const floorWork: DanceMove = bar.fill ? "kick" : bar.index % 2 === 0 ? "sixstep" : "coffee";
    const holdingHeadspin = headspinCarries;
    headspinCarries = false;
    if (bar.section === "main" && bar.inPhrase === 0) phrase++;
    if (bar.section !== "main") {
      if (bar.build) {
        const onTheFloor = bar.at + Math.min(1, bar.len / 2);
        push(bar.at, onTheFloor, "drop");
        push(onTheFloor, end, "flare");
        down = true;
      } else {
        push(bar.at, end, bar.section === "outro" ? "strut" : "toprock");
        down = false;
      }
    } else if (bar.drop) {
      if (!airflareDone) {
        const landing = bar.at + Math.min(2, bar.len);
        push(bar.at, landing, "airflare");
        push(landing, end, "headspin");
        airflareDone = true;
      } else {
        push(bar.at, end, "headspin");
      }
      headspinCarries = true;
      down = true;
    } else if (bar.inPhrase === 0) {
      push(bar.at, end, inTurn(OPENERS, phrase - 1));
      down = false;
    } else if (holdingHeadspin) {
      push(bar.at, end, "headspin");
    } else if (!down) {
      push(bar.at, bar.at + 1, "drop");
      push(bar.at + 1, end, floorWork);
      down = true;
    } else {
      const power = phrase > 0 && bar.inPhrase >= 2 ? inTurn(POWER, phrase - 1) : floorWork;
      if (!bar.phraseEnd) {
        push(bar.at, end, power);
        return;
      }
      const standsNext = next !== undefined && (next.section !== "main" || next.inPhrase === 0);
      if (bar.fill && standsNext && !lastEndingWasSuicide && bar.len >= SUICIDE_FALL) {
        push(bar.at, end - SUICIDE_FALL, power);
        push(end - SUICIDE_FALL, end + SUICIDE_RECOVERY, "suicideDrop");
        busyUntil = end + SUICIDE_RECOVERY;
        lastEndingWasSuicide = true;
        down = false;
      } else {
        const freezeAt = bar.at + Math.min(clapBeat, bar.len - 1);
        push(bar.at, freezeAt, power);
        push(freezeAt, end, phrase % 3 === 0 ? "freeze" : phrase % 3 === 1 ? "babyFreeze" : "shoulderFreeze");
        lastEndingWasSuicide = false;
      }
    }
  });
  return steps;
}
