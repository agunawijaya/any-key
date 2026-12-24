import { battleAwards, threeCommanders } from "@/lib/five-tanks/awards";
import { clock, hotSeat, isCpu, SIDE_NAMES, type Match } from "@/lib/five-tanks/modes";
import { withAwards, type Progress } from "@/lib/five-tanks/progress";
import type { Side, World } from "@/lib/five-tanks/world";
import styles from "../ui.module.css";

/*
 * What every mode's results have in common: the headline from the point of
 * view of whoever played, the battle's numbers side by side, and the record
 * and keycaps the battle adds to progress.
 */

export function headline(world: World, match: Match): string {
  const winner = world.winner;
  if (winner === null || winner === undefined) return "Both sides lost their last tank";
  if (hotSeat(match)) return `${SIDE_NAMES[winner]} wins, ${world.left[winner]} ${world.left[winner] === 1 ? "tank" : "tanks"} left`;
  return winner === 0 ? (world.left[0] === 5 ? "Flawless: all five tanks home" : "You win the field") : "Your last tank is gone";
}

export function tone(world: World, match: Match): "win" | "loss" | "neutral" {
  if (hotSeat(match) || world.winner === null || world.winner === undefined) return "neutral";
  return world.winner === 0 ? "win" : "loss";
}

/** The battle's numbers, one column for each side. */
export function BattleNumbers({ world }: { world: World }) {
  const rows: [string, (side: Side) => number | string][] = [
    ["Tanks left", (s) => world.left[s]],
    ["Shells fired", (s) => world.stats[s].fired],
    ["Hits", (s) => world.stats[s].hits],
    ["Bank shots", (s) => world.stats[s].bankHits],
    ["Bricks broken", (s) => world.stats[s].bricks],
  ];
  return (
    <>
      <table className={styles.numbers}>
        <thead>
          <tr>
            <th scope="col">
              <span className={styles.visuallyHidden}>What</span>
            </th>
            <th scope="col">{SIDE_NAMES[0]}</th>
            <th scope="col">{SIDE_NAMES[1]}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th scope="row">{label}</th>
              <td>{value(0)}</td>
              <td>{value(1)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={styles.note}>Battle time {clock(world.time)}</p>
    </>
  );
}

/** The counts and keycaps any finished battle adds; the mode adds its own on top. */
export function recordBattle(p: Progress, world: World, match: Match): Progress {
  const humans: Side[] = ([0, 1] as const).filter((side) => !isCpu(match.seats[side]));
  const opponent = match.seats[1];
  const humanWon = world.winner !== null && world.winner !== undefined && humans.includes(world.winner);
  let after: Progress = { ...p, plays: p.plays + 1, wins: p.wins + (humanWon || hotSeat(match) ? 1 : 0) };
  if (isCpu(opponent) && world.winner === 0) {
    const beaten = { ...after.beaten, [opponent.commander]: (after.beaten[opponent.commander] ?? 0) + 1 };
    after = withAwards({ ...after, beaten }, threeCommanders(beaten));
  }
  return withAwards(after, battleAwards({ world, humans, against: isCpu(opponent) ? { commander: opponent.commander, skill: opponent.skill } : undefined }));
}
