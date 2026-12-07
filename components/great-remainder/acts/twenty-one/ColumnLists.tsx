import { deal } from "@/lib/great-remainder/twenty-one";
import { CURIOSITIES, CuriosityIcon, curiosityInk } from "../../art/Deck";
import { inksFor } from "../../art/inks";
import styles from "./twenty-one.module.css";

/*
 * The three columns as the playbill prints them: every card by picture and
 * name, so the player can choose and find a card without squinting at the
 * stage, and a screen reader can read the columns out.
 */

const NUMERALS = ["I", "II", "III"];

export function ColumnLists({ pile, dark, chosen = null, onChoose }: { pile: number[]; dark: boolean; chosen?: number | null; onChoose?: (column: number) => void }) {
  const inks = inksFor(dark);
  return (
    <div className={styles.columns}>
      {deal(pile).map((cards, c) => (
        <section key={c} className={styles.column} data-chosen={chosen === c ? "" : undefined} aria-label={`Column ${NUMERALS[c]}`}>
          <h3 className={styles.columnHead}>{NUMERALS[c]}</h3>
          <ul>
            {cards.map((card) => (
              <li key={card}>
                <svg viewBox="-26 -26 52 52" width={22} height={22} aria-hidden>
                  <circle r={25} fill={curiosityInk(inks, card)} />
                  <g transform="scale(0.95)">
                    <CuriosityIcon inks={inks} card={card} />
                  </g>
                </svg>
                {CURIOSITIES[card]}
              </li>
            ))}
          </ul>
          {onChoose && (
            <button type="button" className={styles.pick} onClick={() => onChoose(c)}>
              It&rsquo;s here <span className={styles.key}>{c + 1}</span>
            </button>
          )}
        </section>
      ))}
    </div>
  );
}
