"use client";

import { useEffect, useState, type ReactNode } from "react";
import styles from "./Book.module.css";

/*
 * The open book on the table: covers, two pages and the spine. Turning to a
 * new spread swings a blank sheet over the spine, the way the Hall's book
 * turns its pages: the sheet carries nothing, so nothing on it has to be
 * measured or redrawn mid-turn, and the new pages fade in underneath.
 */

const TURN_MS = 620;

export function Book({ turnKey, children, label }: { turnKey: string | number; children: ReactNode; label: string }) {
  const [turning, setTurning] = useState(false);
  const [lastKey, setLastKey] = useState(turnKey);

  // A new spread starts the sheet's swing; the sheet clears itself when it lands.
  if (turnKey !== lastKey) {
    setLastKey(turnKey);
    setTurning(true);
  }

  useEffect(() => {
    if (!turning) return;
    const timer = window.setTimeout(() => setTurning(false), TURN_MS);
    return () => window.clearTimeout(timer);
  }, [turning]);

  return (
    <div className={styles.table}>
      <div className={styles.lamp} aria-hidden />
      <article className={styles.book} aria-label={label} data-turning={turning}>
        <div className={styles.cover} aria-hidden />
        <div className={styles.spread}>{children}</div>
        <div className={styles.spine} aria-hidden />
        {turning && <div className={styles.sheet} aria-hidden />}
      </article>
    </div>
  );
}
