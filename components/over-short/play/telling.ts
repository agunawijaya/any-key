import type { Shot } from "@/lib/over-short/engagement";
import type { FieldShot } from "@/lib/over-short/field";
import { inUnits, type Units } from "@/lib/over-short/words";
import type { Telling } from "../eras/types";

/*
 * A report as an era's messenger passes it on (see `Teller`): one code word
 * a signaller can spell with flags, and a few short lines a fire-direction
 * computer can print. Built from what the slip already says, nothing more.
 */

const unit = (units: Units) => (units === "yd" ? "YD" : "M");

/** The firing screen's report: over or short by so much, or a hit. */
export function tellReport(shot: Shot, units: Units, late: boolean): Telling {
  const head = `OBS RPT  RD ${shot.round}`;
  if (late) return { round: shot.round, code: "LATE", lines: [head, "TIME UP", "ROUND NOT COUNTED"], destroyed: false };
  const { call, distance } = shot.report;
  if (call === "hit") return { round: shot.round, code: "HIT", lines: [head, "TARGET HIT", shot.destroyed ? "TARGET DESTROYED" : "REPEAT"], destroyed: shot.destroyed };
  const word = call === "over" ? "OVER" : "SHORT";
  return { round: shot.round, code: word, lines: [head, distance === null ? word : `${word} ${inUnits(distance, units)} ${unit(units)}`], destroyed: false };
}

/** Field Artillery's correction: add or drop, left or right; a flash at night; nothing through smoke. */
export function tellCorrection(shot: FieldShot, units: Units, late: boolean): Telling {
  const head = `OBS RPT  RD ${shot.round}`;
  const r = shot.report;
  if (late) return { round: shot.round, code: "LATE", lines: [head, "TOO LATE"], destroyed: false };
  if (r.kind === "target") return { round: shot.round, code: "HIT", lines: [head, "TARGET HIT", r.destroyed ? "TARGET DESTROYED" : "REPEAT"], destroyed: r.destroyed };
  if (r.kind === "lost") return { round: shot.round, code: "LOST", lines: [head, "LOST IN SMOKE", r.destroyed ? "HEARD IT GO UP" : "NO OBSERVATION"], destroyed: r.destroyed };
  if (r.kind === "flash") {
    const words = [r.range?.toUpperCase(), r.line?.toUpperCase()].filter((w): w is string => !!w);
    return { round: shot.round, code: words[0] ?? "FLASH", lines: [head, "FLASH ONLY", words.join("  ") || "ON LINE"], destroyed: false };
  }
  const lines = [head];
  if (r.range) lines.push(`${r.range.word.toUpperCase()} ${inUnits(r.range.metres, units)}`);
  if (r.line) lines.push(`${r.line.word.toUpperCase()} ${inUnits(r.line.metres, units)}`);
  const code = r.range?.word.toUpperCase() ?? r.line?.word.toUpperCase() ?? "ON";
  return { round: shot.round, code, lines, destroyed: false };
}
