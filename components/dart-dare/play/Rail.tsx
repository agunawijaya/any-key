import { standings, TARGET, type MatchState } from "@/lib/dart-dare/match";
import { RivalFace } from "../RivalFace";
import styles from "./Game.module.css";

/*
 * The standings rail: every seat in throwing order, its score as a bar
 * towards 200, a mark for the seats that have thrown this round and a
 * rank. Bars ease to their new length so a round reads as a race.
 */

export function Rail({ match, compact }: { match: MatchState; compact?: boolean }) {
  const ranked = standings(match);
  const target = match.target;
  return (
    <ol className={styles.rail} aria-label="Standings" data-compact={compact || undefined}>
      {match.config.seats.map((seat, i) => {
        const score = match.scores[i];
        const rank = ranked.indexOf(i) + 1;
        const thrown = match.winners ? true : i < match.turn;
        const current = !match.winners && i === match.turn;
        return (
          <li key={i} className={styles.railRow} data-current={current || undefined} style={{ "--seat": seat.colour } as React.CSSProperties}>
            <span className={styles.railMark} aria-hidden>
              {seat.kind === "cpu" ? <RivalFace id={seat.rival} size={compact ? 24 : 30} /> : <span className={styles.railDot} />}
            </span>
            <span className={styles.railName}>
              {seat.name}
              <span className={styles.srOnly}>
                {`, ${score} points, ${rank === 1 ? "leading" : `place ${rank}`}${current ? ", throwing now" : thrown ? ", has thrown this round" : ""}`}
              </span>
            </span>
            <span className={styles.railScore} aria-hidden>
              {score}
            </span>
            <span className={styles.railBar} aria-hidden>
              <span style={{ width: `${Math.min(100, (score / target) * 100)}%` }} />
            </span>
            <span className={styles.railThrown} aria-hidden data-done={thrown || undefined} />
          </li>
        );
      })}
      <li className={styles.railFoot} aria-hidden>
        {TARGET === target ? "First to 200 · the round always finishes" : `First to ${target}`}
      </li>
    </ol>
  );
}
