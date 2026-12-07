import { ORIGINAL_ODDS, STYLE_NAMES, THROW_STYLES, type ThrowStyle } from "@/lib/dart-dare/odds";
import { RingChart } from "../RingChart";
import styles from "./Game.module.css";

/*
 * The three throws, each with its chances drawn as a little target and the
 * honest line under it: they all average 18. Keys 1 to 3 or a click.
 */

export const FEEL: Record<ThrowStyle, string> = {
  fast: "Bullseye or nothing",
  controlled: "Almost always on the board",
  underarm: "Anything can happen",
};

export function ThrowCards({ onPick, chosen, disabled }: { onPick: (style: ThrowStyle) => void; chosen?: ThrowStyle; disabled?: boolean }) {
  return (
    <div className={styles.cards} role="group" aria-label="Choose your throw">
      {THROW_STYLES.map((style, i) => {
        const odds = ORIGINAL_ODDS[style];
        return (
          <button
            key={style}
            type="button"
            className={styles.card}
            data-chosen={chosen === style || undefined}
            onClick={() => onPick(style)}
            disabled={disabled}
            aria-keyshortcuts={String(i + 1)}
            aria-label={`${i + 1} ${STYLE_NAMES[style]}: ${FEEL[style]}. Gold ${odds[40]}%, miss ${odds[0]}%, average 18`}
          >
            <span className={styles.cardKey} aria-hidden>
              {i + 1}
            </span>
            <RingChart style={style} size={58} />
            <span className={styles.cardName}>{STYLE_NAMES[style]}</span>
            <span className={styles.cardFeel}>{FEEL[style]}</span>
            <span className={styles.cardOdds}>
              gold {odds[40]}% · miss {odds[0]}%
            </span>
            <span className={styles.cardAvg}>average 18</span>
          </button>
        );
      })}
    </div>
  );
}
