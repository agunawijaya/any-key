import { ahead, turn, type Heading, type Lean, type Rolling } from "@/lib/pane-and-simple/table";
import styles from "./Play.module.css";

const DEGREES = (d: Heading) => (d[0] ? d[0] * 90 : d[1] > 0 ? 180 : 0);

/** Turns the arrows on the two keys to where each would send the marble right now. */
export function pointKeys(root: HTMLElement | null, marble: Rolling) {
  if (!root) return;
  const { d } = ahead(marble);
  for (const key of root.querySelectorAll<HTMLElement>("[data-lean]")) key.style.setProperty("--way", `${DEGREES(turn(d, key.dataset.lean as Lean))}deg`);
}

/** One of the two keys: the lean on a coloured cap, and an arrow for the way it sends the marble. */
export function LeanKey({ lean, onPress, pressed }: { lean: Lean; onPress: () => void; pressed: boolean }) {
  return (
    <button
      type="button"
      className={styles.key}
      data-lean={lean}
      data-down={pressed || undefined}
      aria-label={lean === "/" ? "Stand a pane leaning like a slash" : "Stand a pane leaning like a backslash"}
      onPointerDown={onPress}
      // A click without a pointer comes from the keyboard or a screen reader.
      onClick={(event) => event.detail === 0 && onPress()}
    >
      <b>{lean}</b>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 20V5M5 11l7-7 7 7" />
      </svg>
    </button>
  );
}

const BUD = "M12 21v-6M12 15c-5-1-7-5-6-11 3 1 5 3 6 5 1-2 3-4 6-5 1 6-1 10-6 11Z";

/** A row of small tulips: lit, still to come, or lost. */
export function Tally({ states, label }: { states: ("lit" | "lost" | "open")[]; label: string }) {
  return (
    <p className={styles.tally} role="img" aria-label={label}>
      {states.map((state, i) => (
        <svg key={i} viewBox="0 0 24 24" data-state={state}>
          <path d={BUD} />
        </svg>
      ))}
    </p>
  );
}
