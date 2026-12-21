import type { Battle, Side } from "./battle";
import type { CommanderId } from "./session";
import { PLAYER, warOver, warWinner, type War } from "./longWar";

/*
 * Achievements as pure checks. The ones a single battle can earn come from
 * `battleAwards`; the rest need progress kept elsewhere (commanders beaten, a
 * finished war, a count of daily wins) and have a small helper each.
 */

export type AwardId =
  | "one-shell"
  | "close-enough"
  | "full-camp"
  | "into-the-wind"
  | "over-the-top"
  | "three-commanders"
  | "war-won"
  | "unbroken"
  | "daily-hill"
  | "nineteen-eighty-two"
  | "own-goal"
  | "misfire";

export type BattleMode = "classic" | "long-war" | "daily" | "1982";

export const FULL_CAMP_MEN = 80;
export const GALE_WIND = 30;
/** The top of the 1982 screen; a shell above it was out of sight for a while. */
export const SCREEN_TOP = 200;
export const DAILY_WINS_FOR_AWARD = 7;

export type BattleReview = { battle: Battle; humans: Side[]; mode: BattleMode };

const maxHeight = (battle: Battle, shotIndex: number) => battle.shots[shotIndex].steps.reduce((top, step) => Math.max(top, step.y), 0);

/** The ids this finished battle earns; none while it is still on. */
export function battleAwards({ battle, humans, mode }: BattleReview): AwardId[] {
  const outcome = battle.outcome;
  if (!outcome) return [];
  const earned: AwardId[] = [];
  const humanWon = humans.includes(outcome.winner);
  const wonByShot = humanWon && (outcome.how === "direct-hit" || outcome.how === "near-miss");
  const lastShot = battle.shots.length - 1;

  if (wonByShot && battle.shots.filter((shot) => shot.side === outcome.winner).length === 1) earned.push("one-shell");
  if (humanWon && outcome.how === "near-miss") earned.push("close-enough");
  if (humanWon && battle.men[outcome.winner] >= FULL_CAMP_MEN) earned.push("full-camp");
  if (wonByShot && Math.abs(battle.shots[lastShot].wind) >= GALE_WIND) earned.push("into-the-wind");
  if (humanWon && outcome.how === "direct-hit" && maxHeight(battle, lastShot) > SCREEN_TOP) earned.push("over-the-top");
  if (mode === "1982") earned.push("nineteen-eighty-two");
  if (outcome.how === "own-base" && humans.includes(outcome.loser)) earned.push("own-goal");
  if (battle.shots.some((shot) => shot.misfire && humans.includes(shot.side))) earned.push("misfire");
  return earned;
}

export type CommandersBeaten = { beaten: CommanderId[]; earned: boolean };

const ALL_COMMANDERS: readonly CommanderId[] = ["cautious", "aggressive", "methodical"];

/** Adds a beaten commander to the set; `earned` is whether all three are now in it. */
export function commanderBeaten(beaten: readonly CommanderId[], id: CommanderId): CommandersBeaten {
  const next = beaten.includes(id) ? [...beaten] : [...beaten, id];
  return { beaten: next, earned: ALL_COMMANDERS.every((commander) => next.includes(commander)) };
}

/** A finished Long War: won at all, and won without losing a single battle. */
export function warAwards(war: War): AwardId[] {
  if (!warOver(war) || warWinner(war) !== PLAYER) return [];
  const lostABattle = war.results.some((result) => result.winner !== PLAYER);
  return lostABattle ? ["war-won"] : ["war-won", "unbroken"];
}

export const dailyAwards = (dailyWins: number): AwardId[] => (dailyWins >= DAILY_WINS_FOR_AWARD ? ["daily-hill"] : []);
