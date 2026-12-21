import { kitRandom, type Random } from "./basic";
import { startBattle, type Battle, type Side, type WindChoice } from "./battle";
import { commanderById, type Commander } from "./commander";
import { RULES_1982, type Rules } from "./rules";

/*
 * Who sits at each gun and the rules a Classic battle is fought under. The
 * modern modes keep the 1982 arithmetic, its swapped degree constant
 * included, and drop only the hang: a wind that will not leave zero no
 * longer freezes the game.
 */

export type CommanderId = "cautious" | "aggressive" | "methodical";

export type Seat = { kind: "player" } | { kind: "cpu"; commander: CommanderId };

export type ClassicSetup = { seed: string; seats: [Seat, Seat]; wind: WindChoice };

export const RULES_CLASSIC: Rules = { ...RULES_1982, name: "classic", stallOnZeroWind: false };

export type Opened = { battle: Battle; random: Random };

/** The first battle of a Classic game: a coin from the seed decides who fires first. */
export function openClassic(setup: ClassicSetup): Opened {
  const random = kitRandom(`${setup.seed}/battle`);
  const firstSide: Side = random.next() < 0.5 ? 0 : 1;
  return { battle: startBattle(random, RULES_CLASSIC, setup.wind, firstSide), random };
}

/** The commander behind a CPU seat; its personal quirks and slips come from the seed. */
export function commanderFor(id: CommanderId, seed: string): Commander {
  return commanderById(id, kitRandom(`${seed}/${id}`));
}

export const isCpu = (seat: Seat): seat is { kind: "cpu"; commander: CommanderId } => seat.kind === "cpu";
