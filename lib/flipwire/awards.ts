/*
 * What a finished board changes in the player's progress: records, medals,
 * the Daily and the keycaps. Pure: the screens build a summary and hand it
 * over.
 */

import { boardsOf, CHAPTERS, campaignBoards, type ChapterId, hiddenWires, wireKey } from "./campaign";
import type { Machine } from "./machine";
import { LIGHT_BOARD_SPECS } from "./lightBoards";
import { betterMedal, type CircuitRecord, medalFor, type Progress, withAchievement } from "./progress";
import { CLASSIC_STANDARD } from "./wiring";

export type WiringSummary = {
  mode: "classic" | "daily";
  presses: number;
  par: number;
  solved: boolean;
  ghostCaught: boolean;
  /** An echo press made after that switch's echo wire had already been seen. */
  knowingEcho: boolean;
  daily?: { key: string; number: number; share: string };
};

export type LightSummary = { boardId: string; presses: number; par: number };

export type TerminalSummary = { solved: boolean; praised: boolean; subscript: boolean };

/** True if some echo press repeated an echo wiring the log had already shown. */
export function usedKnownEcho(m: Machine): boolean {
  const seen = new Set<number>();
  for (const entry of m.log) {
    if (entry.kind !== "press" || entry.layer !== "echo") continue;
    if (seen.has(entry.switch)) return true;
    seen.add(entry.switch);
  }
  return false;
}

export function recordWiring(p: Progress, s: WiringSummary): Progress {
  let next: Progress = { ...p };
  if (s.mode === "classic") {
    const c = p.classic;
    next.classic = {
      played: c.played + 1,
      solved: c.solved + (s.solved ? 1 : 0),
      underStandard: c.underStandard + (s.solved && s.presses <= CLASSIC_STANDARD ? 1 : 0),
      atPar: c.atPar + (s.solved && s.presses <= s.par ? 1 : 0),
      best: s.solved ? Math.min(c.best ?? Infinity, s.presses) : c.best,
      ghostsCaught: c.ghostsCaught + (s.ghostCaught ? 1 : 0),
    };
  }
  if (s.mode === "daily" && s.daily && s.solved && !p.daily[s.daily.key]) {
    next.daily = { ...p.daily, [s.daily.key]: { number: s.daily.number, presses: s.presses, par: s.par, ghost: s.ghostCaught, share: s.daily.share } };
  }
  if (s.ghostCaught) next = withAchievement(next, "ghost-hunter");
  if (s.solved) {
    next = withAchievement(next, "first-light");
    if (s.mode === "classic" && s.presses <= CLASSIC_STANDARD) next = withAchievement(next, "under-twelve");
    if (s.mode === "classic" && s.presses <= s.par) next = withAchievement(next, "perfect-circuit");
    if (s.knowingEcho) next = withAchievement(next, "double-back");
  }
  if (Object.keys(next.daily).length >= 7) next = withAchievement(next, "daily-electrician");
  return next;
}

export function recordLight(p: Progress, s: LightSummary): Progress {
  const before = p.light[s.boardId] ?? { solved: 0, best: null, medal: null };
  const light = { ...p.light, [s.boardId]: { solved: before.solved + 1, best: Math.min(before.best ?? Infinity, s.presses), medal: betterMedal(before.medal, medalFor(s.presses, s.par)) } };
  let next = withAchievement({ ...p, light }, "first-light");
  if (s.presses <= s.par) next = withAchievement(next, "par-excellence");
  if (LIGHT_BOARD_SPECS.every((b) => light[b.id]?.solved)) next = withAchievement(next, "full-grid");
  return next;
}

export function recordTerminal(p: Progress, s: TerminalSummary): Progress {
  let next: Progress = { ...p, terminal: { games: p.terminal.games + (s.subscript ? 0 : 1), solved: p.terminal.solved + (s.solved ? 1 : 0), praised: p.terminal.praised + (s.praised ? 1 : 0) } };
  if (s.subscript) next = withAchievement(next, "subscript");
  return next;
}

export type CircuitSummary = { boardId: string; presses: number; par: number; proven: string[] };

/** The keycap for finishing each chapter of Hidden Circuits. */
export const CHAPTER_KEYCAPS: Record<ChapterId, string> = {
  pairs: "paired-up",
  ghost: "ghost-mapper",
  echo: "echo-location",
  rings: "round-trip",
  webs: "web-weaver",
  mixed: "live-wire",
};

const emptyCircuit = (): CircuitRecord => ({ solved: 0, best: null, medal: null, proven: [], pencil: [] });

/** The notebook for one board, saved as it changes so it is there next visit. */
export function saveCircuitNotes(p: Progress, boardId: string, proven: string[], pencil: { from: number; to: number }[]): Progress {
  const before = p.campaign[boardId] ?? emptyCircuit();
  const merged = [...new Set([...before.proven, ...proven])];
  if (merged.length === before.proven.length && JSON.stringify(pencil) === JSON.stringify(before.pencil)) return p;
  return { ...p, campaign: { ...p.campaign, [boardId]: { ...before, proven: merged, pencil } } };
}

export const chapterSolved = (p: Progress, chapter: ChapterId) => boardsOf(chapter).every((b) => p.campaign[b.id]?.solved);

/** Chapter one is open from the start; each later one opens when the last board of the one before is lit. */
export function chapterOpen(p: Progress, chapter: ChapterId): boolean {
  const index = CHAPTERS.findIndex((c) => c.id === chapter);
  if (index <= 0) return true;
  const previous = CHAPTERS[index - 1].boards;
  return !!p.campaign[previous[previous.length - 1].id]?.solved;
}

export const fullyTraced = (p: Progress, boardId: string) => {
  const board = campaignBoards().find((b) => b.id === boardId);
  const record = p.campaign[boardId];
  return !!board && !!record?.solved && hiddenWires(board).every((l) => record.proven.includes(wireKey(l)));
};

export function recordCircuit(p: Progress, s: CircuitSummary): Progress {
  const before = p.campaign[s.boardId] ?? emptyCircuit();
  const record: CircuitRecord = {
    ...before,
    solved: before.solved + 1,
    best: Math.min(before.best ?? Infinity, s.presses),
    medal: betterMedal(before.medal, medalFor(s.presses, s.par)),
    proven: [...new Set([...before.proven, ...s.proven])],
  };
  let next = withAchievement({ ...p, campaign: { ...p.campaign, [s.boardId]: record } }, "first-light");
  for (const chapter of CHAPTERS) if (chapterSolved(next, chapter.id)) next = withAchievement(next, CHAPTER_KEYCAPS[chapter.id]);
  const all = campaignBoards();
  if (all.every((b) => next.campaign[b.id]?.medal === "gold")) next = withAchievement(next, "all-gold");
  if (all.every((b) => fullyTraced(next, b.id))) next = withAchievement(next, "diagram-collector");
  return next;
}
