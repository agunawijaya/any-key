/*
 * The bookkeeping of the Daily: which date has been played, and what to do
 * with a game that is not the first of its day. Plain functions on the saved
 * log so the rules can be tested without a browser.
 */

/** One day's Daily. `open` is set from the first move until the game finishes; an entry left open was abandoned and stays a loss. */
export type DailyEntry = { won: boolean; share: string; open?: boolean };

export type DailyLog = Record<string, DailyEntry>;

/** Any game on a date that already has an entry is practice: only the first started game of the day counts. */
export const isDailyPractice = (log: DailyLog, key: string) => key in log;

/** The first move of the day's first game: from here the Daily counts, so leaving or reloading cannot buy another try. */
export function startDaily(log: DailyLog, key: string): DailyLog {
  return key in log ? log : { ...log, [key]: { won: false, share: "", open: true } };
}

/** The last stick of the game that counts. Practice games, and dates already settled, leave the log alone. */
export function finishDaily(log: DailyLog, key: string, practice: boolean, result: { won: boolean; share: string }): DailyLog {
  if (practice || !log[key]?.open) return log;
  return { ...log, [key]: result };
}
