import { dailyDate, shareString } from "../kit/daily";
import { arenaById, type ArenaId } from "./arenas";
import type { CommanderId, Skill } from "./commander";
import { RULES_ARENA, RULES_CLASSIC, TANKS_PER_SIDE, type Rules, type Side, type World } from "./world";

/*
 * The ways to play, as data: who sits at each side, which field, which
 * rules. Classic is the 1982 duel on open ground with modern driving; Arena
 * picks any field, where shells glance off brick; the Campaign is twelve
 * fields against the commanders in turn; the Daily Battle is one field and
 * one commander for everyone today.
 */

export type Seat = { kind: "player" } | { kind: "cpu"; commander: CommanderId; skill: Skill };

export type Mode = "classic" | "arena" | "campaign" | "daily";

export type Match = {
  mode: Mode;
  arena: ArenaId;
  rules: Rules;
  seats: [Seat, Seat];
  seed: string;
  /** Where this battle stands, for the HUD: "Campaign · 3 of 12". */
  label: string;
};

export const isCpu = (seat: Seat): seat is Extract<Seat, { kind: "cpu" }> => seat.kind === "cpu";
export const hotSeat = (match: Pick<Match, "seats">) => !isCpu(match.seats[0]) && !isCpu(match.seats[1]);

export const SIDE_NAMES = ["Olive", "Rust"] as const;

export type Opponent = CommanderId | "friend";

const opponentSeat = (opponent: Opponent, skill: Skill): Seat => (opponent === "friend" ? { kind: "player" } : { kind: "cpu", commander: opponent, skill });

export function classicMatch(opponent: Opponent, skill: Skill, seed: string): Match {
  return { mode: "classic", arena: "flats", rules: RULES_CLASSIC, seats: [{ kind: "player" }, opponentSeat(opponent, skill)], seed, label: "Classic · The Flats" };
}

export function arenaMatch(arena: ArenaId, opponent: Opponent, skill: Skill, seed: string): Match {
  return { mode: "arena", arena, rules: arena === "flats" ? RULES_CLASSIC : RULES_ARENA, seats: [{ kind: "player" }, opponentSeat(opponent, skill)], seed, label: `Arena · ${arenaById(arena).name}` };
}

/* ---------- The Campaign ---------- */

export type Stage = { arena: ArenaId; commander: CommanderId; skill: Skill; brief: string };

export const CAMPAIGN: readonly Stage[] = [
  { arena: "training-ground", commander: "cautious", skill: "rookie", brief: "A quiet field to find your tracks. The enemy is careful and slow to fire." },
  { arena: "hedgerows", commander: "aggressive", skill: "rookie", brief: "It will come for you down the hedges. Meet it at the end of one." },
  { arena: "brickyard", commander: "cautious", skill: "regular", brief: "Every wall here returns a shell. Shoot round the corner it hides behind." },
  { arena: "millpond", commander: "cunning", skill: "rookie", brief: "Shells fly over the pond; tanks go round it. Watch the reeds." },
  { arena: "crossroads", commander: "aggressive", skill: "regular", brief: "Four yards and a crossing. Don't be the one caught in the middle." },
  { arena: "orchard", commander: "cunning", skill: "regular", brief: "Rows of trees to hide in. It knows that too." },
  { arena: "ruins", commander: "cautious", skill: "veteran", brief: "Broken walls and long patience. Make it come to you." },
  { arena: "canal", commander: "aggressive", skill: "regular", brief: "Three bridges. Whoever holds the middle one holds the canal." },
  { arena: "maze-works", commander: "cunning", skill: "regular", brief: "Corridors of brick. Shells come round corners here." },
  { arena: "twin-lakes", commander: "cautious", skill: "veteran", brief: "Two lakes and one way between. It will wait at the neck." },
  { arena: "fortress", commander: "aggressive", skill: "veteran", brief: "It holds the fort and it will sally out. Take a gate." },
  { arena: "last-stand", commander: "cunning", skill: "veteran", brief: "Everything at once, and its best commander. Five tanks. Make them count." },
];

export function campaignMatch(index: number, seed: string): Match {
  const stage = CAMPAIGN[index];
  return {
    mode: "campaign",
    arena: stage.arena,
    rules: RULES_ARENA,
    seats: [{ kind: "player" }, { kind: "cpu", commander: stage.commander, skill: stage.skill }],
    seed,
    label: `Campaign · ${index + 1} of ${CAMPAIGN.length} · ${arenaById(stage.arena).name}`,
  };
}

/** One star for a win, two with three tanks or more left, three without losing one. */
export function starsFor(world: World, side: Side): number {
  if (world.winner !== side) return 0;
  const left = world.left[side];
  return left === TANKS_PER_SIDE ? 3 : left >= 3 ? 2 : 1;
}

/** A stage can be played once the one before it has been won. */
export const stageOpen = (stars: Partial<Record<number, number>>, index: number) => index === 0 || (stars[index - 1] ?? 0) > 0;

/* ---------- The Daily Battle ---------- */

export const DAILY_EPOCH = "2026-12-25";

const DAILY_ARENAS: readonly ArenaId[] = ["brickyard", "millpond", "crossroads", "orchard", "ruins", "canal", "maze-works", "twin-lakes", "fortress", "last-stand", "hedgerows"];
const DAILY_COMMANDERS: readonly CommanderId[] = ["cautious", "cunning", "aggressive"];

export type DailyBattle = { key: string; number: number; seed: string; arena: ArenaId; commander: CommanderId; skill: Skill };

const mod = (value: number, size: number) => ((value % size) + size) % size;

export function dailyBattle(date = new Date()): DailyBattle {
  const { key, day, number } = dailyDate(date, DAILY_EPOCH);
  return {
    key,
    number,
    seed: `five-tanks/daily/${day}`,
    arena: DAILY_ARENAS[mod(day * 7, DAILY_ARENAS.length)],
    commander: DAILY_COMMANDERS[mod(day, DAILY_COMMANDERS.length)],
    // Weekends bring out the veterans.
    skill: date.getDay() === 0 || date.getDay() === 6 ? "veteran" : "regular",
  };
}

export function dailyMatch(daily: DailyBattle): Match {
  return {
    mode: "daily",
    arena: daily.arena,
    rules: RULES_ARENA,
    seats: [{ kind: "player" }, { kind: "cpu", commander: daily.commander, skill: daily.skill }],
    seed: daily.seed,
    label: `Daily Battle #${daily.number} · ${arenaById(daily.arena).name}`,
  };
}

export type DailyResult = { won: boolean; left: number; seconds: number; enemyLeft: number };

/**
 * What players paste into chats:
 *
 *   Five Tanks · Daily Battle #3
 *   Won with 3 tanks left · 2:41
 *   🟩🟩🟩⬛⬛
 */
export function dailyShare(daily: DailyBattle, result: DailyResult): string {
  const time = clock(result.seconds);
  const score = result.won ? `Won with ${result.left} ${result.left === 1 ? "tank" : "tanks"} left · ${time}` : `Lost · ${TANKS_PER_SIDE - result.enemyLeft} of theirs taken · ${time}`;
  const grid = "🟩".repeat(result.left) + "⬛".repeat(TANKS_PER_SIDE - result.left);
  return shareString({ title: "Five Tanks", label: "Daily Battle", number: daily.number, score, grid });
}

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
