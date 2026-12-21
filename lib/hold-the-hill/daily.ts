import { dailyDate, shareString } from "../kit/daily";
import { kitRandom, type Random } from "./basic";
import { startBattle, type Battle, type Side, type WindChoice } from "./battle";
import { commanderFor, RULES_CLASSIC, type CommanderId } from "./session";
import type { Commander } from "./commander";
import { holdTheHillManifest } from "./manifest";

/*
 * The Daily Hill: one battle a day, the same field, wind and opponent for
 * everyone. The player always holds the left gun and fires first.
 */

export const DAILY_EPOCH = "2026-12-21";
export const DAILY_PLAYER: Side = 0;

const ROTATION: readonly CommanderId[] = ["cautious", "methodical", "aggressive"];
const VARYING_DAILY_LEVEL = 8;

export type DailyHill = {
  key: string;
  number: number;
  seed: string;
  commander: CommanderId;
  wind: WindChoice;
  firstSide: Side;
};

const mod = (value: number, size: number) => ((value % size) + size) % size;

export function dailyHill(date = new Date()): DailyHill {
  const { key, day, number } = dailyDate(date, DAILY_EPOCH);
  return {
    key,
    number,
    seed: `hold-the-hill/daily/${day}`,
    commander: ROTATION[mod(day, ROTATION.length)],
    wind: day % 2 === 0 ? { kind: "varying", level: VARYING_DAILY_LEVEL } : { kind: "fixed" },
    firstSide: DAILY_PLAYER,
  };
}

export type OpenedDaily = { battle: Battle; random: Random; commander: Commander };

export function openDailyHill(hill: DailyHill): OpenedDaily {
  const random = kitRandom(`${hill.seed}/battle`);
  return {
    battle: startBattle(random, RULES_CLASSIC, hill.wind, hill.firstSide),
    random,
    commander: commanderFor(hill.commander, hill.seed),
  };
}

export type ShotMark = "short" | "long" | "near" | "hit";

const SQUARE: Record<ShotMark, string> = { short: "🟦", long: "🟧", near: "🟨", hit: "🟩" };

/** How each of one side's shells fell, in order. */
export function shotMarks(battle: Battle, side: Side): ShotMark[] {
  const enemyBase = battle.field.bases[side === 0 ? 1 : 0];
  const direction = side === 0 ? 1 : -1;
  return battle.shots
    .filter((shot) => shot.side === side)
    .map((shot): ShotMark => {
      if (shot.end.kind === "direct-hit") return "hit";
      if (shot.end.kind === "miss" && shot.end.nearMiss) return "near";
      if (shot.end.kind === "own-base") return "short";
      const x = shot.end.kind === "lost" ? (shot.end.edge === "left" ? 0 : 321) : shot.end.x;
      return direction * (x - enemyBase) < 0 ? "short" : "long";
    });
}

export type DailyResult = { number: number; won: boolean; menLeft: number; marks: ShotMark[] };

export function dailyResult(hill: DailyHill, battle: Battle): DailyResult {
  return {
    number: hill.number,
    won: battle.outcome?.winner === DAILY_PLAYER,
    menLeft: battle.men[DAILY_PLAYER],
    marks: shotMarks(battle, DAILY_PLAYER),
  };
}

/**
 * The text players paste into chats:
 *
 *   Hold the Hill · Daily Hill #3
 *   Won in 5 shots · 63 men left
 *   🟦🟧🟨🟧🟩
 */
export function dailyShare(result: DailyResult): string {
  const shots = result.marks.length;
  const verb = result.won ? "Won in" : "Lost after";
  const score = `${verb} ${shots} ${shots === 1 ? "shot" : "shots"} · ${result.menLeft} men left`;
  return shareString({ title: holdTheHillManifest.title, label: "Daily Hill", number: result.number, score, grid: result.marks.map((mark) => SQUARE[mark]).join("") || undefined });
}
