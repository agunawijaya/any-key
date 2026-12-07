/*
 * The room the switchboard hangs in. By day, a plastered workshop wall in
 * window light above dark wainscot panelling; by night, the same wall lost in
 * the dark except where the lamps throw their amber.
 */

import styles from "./Backdrop.module.css";

/** `warmth` 0..1: how much of the panel is lit, which warms the wall by night. */
export function BrassBackdrop({ warmth }: { warmth: number }) {
  return (
    <div className={styles.room} aria-hidden="true" style={{ "--warmth": warmth } as React.CSSProperties}>
      <div className={styles.wall} />
      <div className={styles.window} />
      <div className={styles.wainscot} />
      <div className={styles.lampLight} />
      <div className={styles.vignette} />
    </div>
  );
}
