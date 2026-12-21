import { kitRandom, type Random } from "./basic";
import { nextFirstSide, startBattle, type Battle, type Outcome, type Side, type WindChoice } from "./battle";
import { commanderFor, RULES_CLASSIC, type CommanderId } from "./session";
import type { Commander } from "./commander";

/*
 * The Long War: nine battles in three seasons against the computer. Strength
 * carries from one battle to the next, so a lost battle hurts but does not end
 * the war; a company that cannot field twelve men does. Everything here is plain
 * data and the randomness comes from the war's seed and the battle's number,
 * so a war saved between battles resumes exactly where it left off.
 */

export const PLAYER: Side = 0;
export const COMPUTER: Side = 1;

export type Season = "spring" | "summer" | "autumn";

export const SEASONS: readonly Season[] = ["spring", "summer", "autumn"];
export const BATTLES_PER_SEASON = 3;
export const TOTAL_BATTLES = SEASONS.length * BATTLES_PER_SEASON;

export const MAX_MEN = 101;
export const SEASON_REINFORCEMENTS = 25;
export const VOLUNTEERS_FOR_WINNER = 5;
/** A company with fewer men than this at the start of a battle is broken for good. */
export const MIN_MEN_TO_FIGHT = 12;
export const GUN_CREW = 4;

type SeasonRules = { opponent: CommanderId; wind: WindChoice };

const SEASON_RULES: Record<Season, SeasonRules> = {
  spring: { opponent: "cautious", wind: { kind: "varying", level: 6, scale: 0.6 } },
  summer: { opponent: "methodical", wind: { kind: "fixed", scale: 0.4 } },
  autumn: { opponent: "aggressive", wind: { kind: "varying", level: 14, scale: 1 } },
};

/** What one finished battle added to the war, per side. */
export type BattleResult = {
  season: Season;
  winner: Side;
  how: Outcome["how"];
  casualties: [number, number];
  deserted: [number, number];
  shots: [number, number];
};

export type WarEnd = { reason: "campaign-complete" } | { reason: "company-broken"; broken: Side };

export type War = {
  seed: string;
  /** Battles already fought; the next one is this index, from 0. */
  fought: number;
  /** Men each company will bring to the next battle. */
  men: [number, number];
  /** Who fires first in the next battle. */
  firstSide: Side;
  results: BattleResult[];
  end: WarEnd | null;
};

export type Totals = { battlesWon: number; casualties: number; deserters: number; shots: number };

export type SeasonSummary = { season: Season; battles: number; totals: [Totals, Totals] };

/** The battle the war is waiting to have fought, described without being built. */
export type BattleBrief = {
  index: number;
  season: Season;
  opponent: CommanderId;
  wind: WindChoice;
  men: [number, number];
  firstSide: Side;
};

export type OpenedBattle = { battle: Battle; random: Random; commander: Commander; brief: BattleBrief };

const other = (side: Side): Side => (side === 0 ? 1 : 0);
const reinforce = (men: number, count: number) => Math.min(MAX_MEN, men + count);

export const seasonOf = (war: War): Season => SEASONS[Math.min(SEASONS.length - 1, Math.floor(war.fought / BATTLES_PER_SEASON))];

const startsSeason = (battleIndex: number) => battleIndex % BATTLES_PER_SEASON === 0;

/** Ends the war if either company would take the field too weak to fight. */
function checkBroken(war: War): War {
  if (war.end || war.fought >= TOTAL_BATTLES) return war;
  const weak = ([0, 1] as const).filter((side) => war.men[side] < MIN_MEN_TO_FIGHT);
  if (weak.length === 0) return war;
  const broken = weak.length === 2 ? (war.men[0] <= war.men[1] ? 0 : 1) : weak[0];
  return { ...war, end: { reason: "company-broken", broken } };
}

export function startWar(seed: string): War {
  const war: War = { seed, fought: 0, men: [MAX_MEN, MAX_MEN], firstSide: PLAYER, results: [], end: null };
  return checkBroken({ ...war, men: [reinforce(war.men[0], SEASON_REINFORCEMENTS), reinforce(war.men[1], SEASON_REINFORCEMENTS)] });
}

export function currentBattle(war: War): BattleBrief {
  const season = seasonOf(war);
  const { opponent, wind } = SEASON_RULES[season];
  return { index: war.fought, season, opponent, wind, men: war.men, firstSide: war.firstSide };
}

/** Builds the battle to fight, its random stream and the commander behind the computer's gun. */
export function openBattle(war: War): OpenedBattle {
  const brief = currentBattle(war);
  const random = kitRandom(`${war.seed}/battle/${brief.index}`);
  const battle = startBattle(random, RULES_CLASSIC, brief.wind, brief.firstSide, [0, 0], brief.men);
  return { battle, random, commander: commanderFor(brief.opponent, `${war.seed}/${brief.index}`), brief };
}

/** A direct hit on a gun kills its crew and a quarter of the men who are left; the gun is replaced from the depot. */
export function afterDirectHit(men: number): number {
  const rest = Math.max(0, men - GUN_CREW);
  return rest - Math.floor(rest / 4);
}

/**
 * What a company carries out of a battle. The winner is untouched; a company
 * beaten by a direct hit, its own shell or a misfire is hit as above; one broken
 * by a near miss keeps the survivors it has.
 */
function carriedMen(battle: Battle, outcome: Outcome, side: Side): number {
  if (side === outcome.winner || outcome.how === "near-miss") return battle.men[side];
  return afterDirectHit(battle.men[side]);
}

/** A battle closes by counting the loser's whole remaining company as lost; the war counts only the men it does not carry on. */
function realCasualties(battle: Battle, outcome: Outcome, carried: [number, number]): [number, number] {
  const counted: [number, number] = [battle.casualties[0], battle.casualties[1]];
  counted[outcome.loser] -= carried[outcome.loser];
  return counted;
}

function resultOf(war: War, battle: Battle, outcome: Outcome, casualties: [number, number]): BattleResult {
  const shotsBy = (side: Side) => battle.shots.filter((shot) => shot.side === side).length;
  return { season: seasonOf(war), winner: outcome.winner, how: outcome.how, casualties, deserted: battle.deserted, shots: [shotsBy(0), shotsBy(1)] };
}

/** Folds a finished battle into the war: totals, carried strength, volunteers, the next season's reinforcements and the end check. */
export function recordWarBattle(war: War, finished: Battle): War {
  const outcome = finished.outcome;
  if (!outcome || war.end || war.fought >= TOTAL_BATTLES) return war;

  const carried: [number, number] = [carriedMen(finished, outcome, 0), carriedMen(finished, outcome, 1)];
  const result = resultOf(war, finished, outcome, realCasualties(finished, outcome, carried));
  carried[outcome.winner] = reinforce(carried[outcome.winner], VOLUNTEERS_FOR_WINNER);

  const fought = war.fought + 1;
  if (fought < TOTAL_BATTLES && startsSeason(fought)) {
    carried[0] = reinforce(carried[0], SEASON_REINFORCEMENTS);
    carried[1] = reinforce(carried[1], SEASON_REINFORCEMENTS);
  }
  const next: War = {
    ...war,
    fought,
    men: carried,
    firstSide: nextFirstSide(outcome),
    results: [...war.results, result],
    end: fought >= TOTAL_BATTLES ? { reason: "campaign-complete" } : null,
  };
  return checkBroken(next);
}

export const warOver = (war: War): boolean => war.end !== null;

const emptyTotals = (): Totals => ({ battlesWon: 0, casualties: 0, deserters: 0, shots: 0 });

function totalsOf(results: BattleResult[]): [Totals, Totals] {
  const totals: [Totals, Totals] = [emptyTotals(), emptyTotals()];
  for (const result of results) {
    totals[result.winner].battlesWon += 1;
    for (const side of [0, 1] as const) {
      totals[side].casualties += result.casualties[side];
      totals[side].deserters += result.deserted[side];
      totals[side].shots += result.shots[side];
    }
  }
  return totals;
}

export const warTotals = (war: War): [Totals, Totals] => totalsOf(war.results);

export function seasonSummaries(war: War): SeasonSummary[] {
  return SEASONS.map((season) => {
    const results = war.results.filter((result) => result.season === season);
    return { season, battles: results.length, totals: totalsOf(results) };
  }).filter((summary) => summary.battles > 0);
}

/** "draw" is possible only when the battles and the casualties both tie. */
export type WarWinner = Side | "draw";

/** Null while the war goes on. A broken company loses; otherwise most battles won, then fewest casualties. */
export function warWinner(war: War): WarWinner | null {
  if (!war.end) return null;
  if (war.end.reason === "company-broken") return other(war.end.broken);
  const [mine, theirs] = warTotals(war);
  if (mine.battlesWon !== theirs.battlesWon) return mine.battlesWon > theirs.battlesWon ? 0 : 1;
  if (mine.casualties !== theirs.casualties) return mine.casualties < theirs.casualties ? 0 : 1;
  return "draw";
}
