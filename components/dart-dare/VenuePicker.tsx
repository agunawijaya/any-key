"use client";

import { Dialog } from "@/components/kit/Dialog";
import { changeSettings } from "@/lib/dart-dare/progress";
import { LanternIcon, MonitorIcon, OrbitIcon } from "./icons";
import { VENUES } from "./venues";
import styles from "./VenuePicker.module.css";

/*
 * Pick where to throw in the middle of a game. Only the picture changes: the
 * board, the darts already in it and every chance stay exactly as they were.
 * 1978 mode keeps its own pick, so changing the game's venue never moves
 * the terminal out of its rec room.
 */

const ICONS: Record<string, (p: { size?: number }) => React.ReactNode> = {
  "lantern-festival": LanternIcon,
  "rec-room": MonitorIcon,
  "space-station": OrbitIcon,
};

type Props = {
  /** Which pick this changes: the games' venue or 1978 mode's. */
  setting: "venue" | "venue1978";
  current: string;
  onClose: () => void;
};

export function VenuePicker({ setting, current, onClose }: Props) {
  return (
    <Dialog title="Venue" kicker={setting === "venue1978" ? "1978 mode" : "Dart Dare"} onClose={onClose}>
      <fieldset className={styles.choices}>
        <legend className={styles.legend}>Where to throw. The board and the chances are the same everywhere.</legend>
        {VENUES.map((v) => {
          const Icon = ICONS[v.id] ?? LanternIcon;
          return (
            <label key={v.id} className={styles.choice} data-checked={v.id === current}>
              <input type="radio" name={`dart-dare-${setting}`} checked={v.id === current} onChange={() => changeSettings(setting === "venue" ? { venue: v.id } : { venue1978: v.id })} data-autofocus={v.id === current || undefined} />
              <span className={styles.icon}>
                <Icon size={26} />
              </span>
              <span>
                <b>{v.name}</b>
                <small>{v.blurb}</small>
              </span>
            </label>
          );
        })}
      </fieldset>
      <div className={styles.actions}>
        <button type="button" className={styles.done} onClick={onClose}>
          Back to the game
        </button>
      </div>
    </Dialog>
  );
}
