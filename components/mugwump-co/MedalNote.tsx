import type { Medal } from "@/lib/mugwump-co/safari";
import styles from "./MedalNote.module.css";

/*
 * The medal on a results card: a small lantern medallion in gold, silver or
 * bronze, and what it was for. Hunts against a par (the snark) and safaris
 * both earn them.
 */

const WORDS: Record<NonNullable<Medal>, string> = { gold: "Gold", silver: "Silver", bronze: "Bronze" };

export function MedalNote({ medal, par, used }: { medal: Medal; par: number; used: number }) {
  if (!medal) return <p className={styles.note}>No medal this time. Par is {par}.</p>;
  const how = medal === "gold" ? `at or under par ${par}` : medal === "silver" ? `within three of par ${par}` : `found, ${used - par} over par`;
  return (
    <p className={styles.note} data-medal={medal}>
      <svg className={styles.medal} viewBox="0 0 24 24" aria-hidden="true">
        <path className={styles.ribbon} d="M8 2h3l1 5-3 1zM16 2h-3l-1 5 3 1z" />
        <circle className={styles.disc} cx="12" cy="15" r="7" />
        <path className={styles.flame} d="M12 11c1.6 1.6 2.4 2.8 2.4 4.1a2.4 2.4 0 0 1-4.8 0c0-1.3.8-2.5 2.4-4.1z" />
      </svg>
      <span>
        <strong>{WORDS[medal]}</strong> {how}
      </span>
    </p>
  );
}
