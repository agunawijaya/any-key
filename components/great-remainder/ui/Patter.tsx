import type { ReactNode } from "react";
import styles from "./ui.module.css";

/** What the magician says, in a card with their name on it. Read aloud to screen readers as it changes. */
export function Patter({ speaker, children }: { speaker: string; children: ReactNode }) {
  return (
    <div className={styles.patter} aria-live="polite">
      <span className={styles.speaker}>{speaker}</span>
      {children}
    </div>
  );
}

export function Line({ children, aside = false }: { children: ReactNode; aside?: boolean }) {
  return <p className={`${styles.line} ${aside ? styles.aside : ""}`}>{children}</p>;
}

/** Dots that show how far through a Reveal the player is. */
export function Steps({ count, at, label }: { count: number; at: number; label: string }) {
  return (
    <ol className={styles.steps} aria-label={`${label}: step ${at + 1} of ${count}`}>
      {Array.from({ length: count }, (_, i) => (
        <li key={i} className={styles.step} data-on={i <= at ? "" : undefined} />
      ))}
    </ol>
  );
}
