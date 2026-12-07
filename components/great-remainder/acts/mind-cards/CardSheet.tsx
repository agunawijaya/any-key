import type { CSSProperties } from "react";
import { cardHead, cardNumbers, SHOW_CARDS } from "@/lib/great-remainder/mind-cards";
import { inksFor } from "../../art/inks";
import styles from "./mind-cards.module.css";

/*
 * A Mind Card printed in the playbill: the same numbers as the card on
 * stage, large enough to scan for one's own, and readable by a screen
 * reader as a list.
 */

export function CardSheet({ place, cards = SHOW_CARDS, dark, label }: { place: number; cards?: number; dark: boolean; label?: string }) {
  const numbers = cardNumbers(place, cards);
  const columns = numbers.length / 8;
  return (
    <figure className={styles.sheet} style={{ "--suit": inksFor(dark).suits[place], "--columns": columns } as CSSProperties}>
      <figcaption className={styles.sheetHead}>
        <span>{label ?? `The ${cardHead(place)} card`}</span>
        <span className={styles.seal}>{cardHead(place)}</span>
      </figcaption>
      <ul className={`${styles.grid} ${columns > 4 ? styles.dense : ""}`} aria-label={`Numbers on the ${cardHead(place)} card`}>
        {numbers.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </figure>
  );
}

/** The cards an audience pointed at, as chips showing each card's head. */
export function HeadChips({ chosen, cards = SHOW_CARDS, label }: { chosen: number[]; cards?: number; label: string }) {
  const places = Array.from({ length: cards }, (_, i) => cards - 1 - i);
  return (
    <ul className={styles.chips} aria-label={label}>
      {places.map((place) => {
        const on = chosen.includes(place);
        return (
          <li key={place} className={styles.chip} data-off={on ? undefined : ""}>
            <span>{on ? "on it" : "not on"}</span>
            <strong>{cardHead(place)}</strong>
          </li>
        );
      })}
    </ul>
  );
}
