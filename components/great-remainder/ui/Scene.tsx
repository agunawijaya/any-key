"use client";

import type { ReactNode } from "react";
import { useHydrated } from "@/components/kit/hooks";
import styles from "../GreatRemainder.module.css";

/**
 * Every screen's layout: the live theatre, and beside it the playbill with the
 * words and the controls. The theatre is drawn in the browser only: its
 * curves are computed with sines and cosines, whose last digit can differ
 * between the server and the browser.
 */
export function Scene({ theatre, children, label, overlay }: { theatre: ReactNode; children: ReactNode; label: string; overlay?: ReactNode }) {
  const hydrated = useHydrated();
  return (
    <div className={styles.scene}>
      <div className={styles.theatre}>
        {hydrated && theatre}
        {hydrated && overlay && <div className={styles.overlay}>{overlay}</div>}
      </div>
      <section className={styles.playbill} aria-label={label}>
        {children}
      </section>
    </div>
  );
}
