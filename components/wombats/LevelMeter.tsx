"use client";

import { RUNGS } from "@/lib/wombats/ladder";
import styles from "./LevelMeter.module.css";

/*
 * The ladder, shown honestly: a bookmark ribbon down the side of the book
 * with a rung for each step, the current one lit, and in adaptive play how
 * close the next climb is. The placement says it is finding your level.
 */
export function LevelMeter({ rung, placement, streak }: { rung: number; placement: boolean; streak: number }) {
  return (
    <aside className={styles.meter} aria-label={`Level: ${RUNGS[rung].name}`}>
      <p className={styles.head}>{placement ? "Finding your level" : "Level"}</p>
      <ol className={styles.rungs}>
        {[...RUNGS].reverse().map((r, i) => {
          const index = RUNGS.length - 1 - i;
          return (
            <li key={r.name} data-on={index === rung} data-below={index < rung}>
              {r.name}
            </li>
          );
        })}
      </ol>
      {!placement && (
        <p className={styles.streak} aria-label={`${streak} right in a row`}>
          {[0, 1, 2].map((i) => (
            <span key={i} data-lit={i < streak} />
          ))}
        </p>
      )}
    </aside>
  );
}
