import type { CommanderId, Skill } from "./commander";
import { CAMPAIGN } from "./modes";
import { TANKS_PER_SIDE, type Side, type World } from "./world";

/*
 * Keycaps as pure checks. A finished battle earns what it earns from
 * `battleAwards`; the ones that need a record kept across battles (three
 * commanders beaten, the whole Campaign, seven dailies) have a helper each.
 */

export type AwardId =
  | "flawless-five"
  | "bank-shot"
  | "last-one-standing"
  | "stop-the-world"
  | "three-commanders"
  | "veteran-down"
  | "campaign-won"
  | "campaign-stars"
  | "daily-seven"
  | "brick-by-brick"
  | "own-goal"
  | "shell-to-shell";

export const BRICKS_FOR_AWARD = 20;
export const DAILY_WINS_FOR_AWARD = 7;

export type BattleReview = {
  world: World;
  /** The sides a person drove. */
  humans: Side[];
  /** The computer's skill when one sat opposite, for Veteran Down. */
  against?: { commander: CommanderId; skill: Skill };
};

/** What a finished battle earns the people who played it; nothing while it is still on. */
export function battleAwards({ world, humans, against }: BattleReview): AwardId[] {
  if (world.winner === undefined) return [];
  const earned: AwardId[] = [];
  const winner = world.winner;
  const humanWon = winner !== null && humans.includes(winner);
  if (humanWon && world.left[winner] === TANKS_PER_SIDE) earned.push("flawless-five");
  if (humanWon && world.left[winner] === 1) earned.push("last-one-standing");
  if (humans.some((side) => world.stats[side].bankHits > 0)) earned.push("bank-shot");
  if (humans.some((side) => world.stats[side].bricks >= BRICKS_FOR_AWARD)) earned.push("brick-by-brick");
  if (humans.some((side) => world.stats[side].ownHits > 0)) earned.push("own-goal");
  if (world.shellsMet > 0) earned.push("shell-to-shell");
  if (humanWon && against?.skill === "veteran") earned.push("veteran-down");
  return earned;
}

const ALL_COMMANDERS: readonly CommanderId[] = ["cautious", "aggressive", "cunning"];

export const threeCommanders = (beaten: Partial<Record<CommanderId, number>>): AwardId[] => (ALL_COMMANDERS.every((id) => (beaten[id] ?? 0) > 0) ? ["three-commanders"] : []);

export function campaignAwards(stars: Partial<Record<number, number>>): AwardId[] {
  const earned: AwardId[] = [];
  if (CAMPAIGN.every((_, i) => (stars[i] ?? 0) > 0)) earned.push("campaign-won");
  if (CAMPAIGN.every((_, i) => (stars[i] ?? 0) === 3)) earned.push("campaign-stars");
  return earned;
}

export const dailyAwards = (wins: number): AwardId[] => (wins >= DAILY_WINS_FOR_AWARD ? ["daily-seven"] : []);
