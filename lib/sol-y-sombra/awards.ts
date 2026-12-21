import { afterEvent, type EventReport, type Outcome } from "./career";
import type { Contest } from "./contest";
import type { Corrida } from "./corrida";
import type { Course } from "./course";
import { crowdScore, type DailyAfternoon } from "./daily";
import type { OriginalEvent } from "./original";
import type { PlayStyleId } from "./playStyles";
import { emptyRecords, withAchievement, type Progress } from "./progress";
import type { SeasonEvent } from "./season";

/*
 * What a finished afternoon adds to the records, and the keycaps it earns.
 * Pure: the screens call these inside `updateProgress`.
 */

/** Records and keycaps after a Classic corrida, once the crowd has decided. */
export function afterCorrida(p: Progress, corrida: Corrida, style: PlayStyleId, carriedOn: boolean): Progress {
  const verdict = corrida.decide();
  const passes = corrida.history.filter((h) => h.kind === "pass");
  const before = p.records[style] ?? emptyRecords();
  const tiers = [...before.tiers] as [number, number, number, number];
  tiers[verdict.tier] += 1;
  const endings = { ...before.endings };
  if (corrida.ending) endings[corrida.ending] += 1;
  const records = {
    ...before,
    corridas: before.corridas + 1,
    endings,
    tiers,
    passes: before.passes + passes.length,
    closeCalls: before.closeCalls + passes.filter((h) => h.outcome === "close").length,
    gorings: before.gorings + corrida.gorings,
    bestTotal: Math.max(before.bestTotal, verdict.total),
    mostPasses: Math.max(before.mostPasses, passes.length),
  };
  let next: Progress = { ...p, records: { ...p.records, [style]: records } };
  next = withAchievement(next, "first-paseo");
  if (passes.length >= 7 && corrida.attempts > 0) next = withAchievement(next, "seven-passes");
  if (passes.length >= 5 && passes.every((h) => h.move === "veronica") && corrida.ending === "rested") next = withAchievement(next, "all-veronicas");
  if (passes.some((h) => h.outcome === "close")) next = withAchievement(next, "close-call");
  if (carriedOn) next = withAchievement(next, "back-on-your-feet");
  if (verdict.tier >= 2) next = withAchievement(next, "lap-of-honour");
  if (verdict.tier === 3) next = withAchievement(next, "on-their-shoulders");
  return next;
}

/**
 * The 1970s terminal's tally after an afternoon there. Killing the bull
 * with both crews doing an awful job earns the secret keycap: the program's
 * instructions say good crews help you, its arithmetic says the opposite.
 */
export function afterTerminal(p: Progress, events: OriginalEvent[]): Progress {
  const killed = events.some((e) => e.kind === "killed");
  const awarded = events.some((e) => e.kind === "award" && e.tier > 0);
  const crews = events.filter((e): e is Extract<OriginalEvent, { kind: "crew" }> => e.kind === "crew");
  let next: Progress = {
    ...p,
    terminal: { games: p.terminal.games + 1, kills: p.terminal.kills + (killed ? 1 : 0), awards: p.terminal.awards + (awarded ? 1 : 0) },
  };
  if (killed && crews.length === 2 && crews.every((c) => c.rating === 5)) next = withAchievement(next, "the-inversion");
  return next;
}

/** Records and keycaps after a Course Camarguaise. */
export function afterCourse(p: Progress, course: Course, style: PlayStyleId): Progress {
  const verdict = course.decide();
  const before = p.records[style] ?? emptyRecords();
  const r = before.course;
  const tiers = [...r.tiers] as [number, number, number, number];
  tiers[verdict.tier] += 1;
  const tally = {
    courses: r.courses + 1,
    tiers,
    attributes: r.attributes + course.taken,
    bestPoints: Math.max(r.bestPoints, course.points),
    coups: r.coups + course.coups,
    leaps: r.leaps + (course.leapt ? 1 : 0),
    honoured: r.honoured + (course.honoured ? 1 : 0),
  };
  let next: Progress = { ...p, records: { ...p.records, [style]: { ...before, course: tally } } };
  const cocarde = course.history.find((h) => h.target === "cocarde" && h.outcome !== "missed");
  if (course.attributes[0].takenOn !== null) next = withAchievement(next, "first-cocarde");
  if (cocarde?.outcome === "snatched" && cocarde.coup) next = withAchievement(next, "over-the-barrier");
  if (course.coups >= 3) next = withAchievement(next, "coup-de-barriere");
  if (course.honoured) next = withAchievement(next, "home-to-the-band");
  if (course.leapt) next = withAchievement(next, "bull-over-the-boards");
  return next;
}

/** Records and keycaps after a turn in the Recortes. */
export function afterContest(p: Progress, contest: Contest, style: PlayStyleId): Progress {
  const verdict = contest.decide();
  const before = p.records[style] ?? emptyRecords();
  const r = before.recortes;
  const tiers = [...r.tiers] as [number, number, number, number];
  tiers[verdict.tier] += 1;
  const clean = contest.history.filter((h) => h.outcome !== "caught");
  const recortes = {
    turns: r.turns + 1,
    tiers,
    moves: r.moves + contest.moves,
    close: r.close + clean.filter((h) => h.outcome === "close").length,
    vaults: r.vaults + clean.filter((h) => h.move === "vault").length,
    bestScore: Math.max(r.bestScore, contest.score),
  };
  let next: Progress = { ...p, records: { ...p.records, [style]: { ...before, recortes } } };
  if (clean.some((h) => h.move === "quiebro" && h.outcome === "close")) next = withAchievement(next, "hand-breadth");
  if (clean.some((h) => h.move === "vault")) next = withAchievement(next, "full-vault");
  return next;
}

/** Where an afternoon was played from: a free afternoon, a Career event, or the Daily. */
export type PlayContext = { mode: "free" } | { mode: "career"; event: SeasonEvent } | { mode: "daily"; daily: DailyAfternoon };

/**
 * What any finished afternoon adds beyond its tradition's records: the
 * Career event's result, the Daily's (the first of the day counts), and
 * the keycaps that span traditions. Returns the Career's report as well.
 */
export function afterOutcome(
  p: Progress,
  outcome: Outcome,
  context: PlayContext,
  style: PlayStyleId,
  extras: { seed: string; date: string; rivals: { result: number }[]; dailyLine?: string },
): { progress: Progress; report: EventReport | null } {
  let next = p;
  let report: EventReport | null = null;
  if (context.mode === "career") {
    const done = afterEvent(p.career, context.event, outcome, style, extras.rivals, extras.date);
    next = { ...next, career: done.career };
    report = done.report;
  }
  if (context.mode === "daily" && !(context.daily.key in next.dailies)) {
    next = { ...next, dailies: { ...next.dailies, [context.daily.key]: { tradition: outcome.tradition, tier: outcome.tier, crowd: crowdScore(outcome.total), line: extras.dailyLine ?? "" } } };
  }
  const all = Object.values(next.records);
  const played = (pick: (r: NonNullable<(typeof all)[number]>) => number) => all.some((r) => !!r && pick(r) > 0);
  if (played((r) => r.corridas) && played((r) => r.course.courses) && played((r) => r.recortes.turns)) next = withAchievement(next, "three-traditions");
  if (next.career.champion) next = withAchievement(next, "season-champion");
  if (Object.keys(next.career.posters).length >= 10) next = withAchievement(next, "poster-wall");
  if (Object.keys(next.dailies).length >= 7) next = withAchievement(next, "daily-aficionado");
  return { progress: next, report };
}
