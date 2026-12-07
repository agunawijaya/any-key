"use client";

import { useHydrated } from "@/components/kit/hooks";
import { CREATURES } from "@/lib/mugwump-co/creatures";
import { journalEntry } from "@/lib/mugwump-co/journal";
import { huntKey, recordOf, updateProgress, type Progress, type Settings } from "@/lib/mugwump-co/progress";
import { GRID_SIZES } from "@/lib/mugwump-co/sizes";
import { CreatureSketch } from "./CreatureSketch";
import type { HuntSetup } from "./HuntScreen";
import panel from "./panel.module.css";
import styles from "./CreaturePick.module.css";

/*
 * Which creature to hunt, and on which grid. The grid and the shy variant
 * are the same settings as in Game settings, here where the choice is made.
 */

type Props = { progress: Progress; onPick: (setup: HuntSetup) => void; onBack: () => void };

const COMING = [{ id: "snark", name: "Snark", line: "A ring of lantern light: inside, outside or on it?" }];

export function CreaturePick({ progress, onPick, onBack }: Props) {
  const hydrated = useHydrated();
  const { size, shy } = progress.settings;
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => updateProgress((p) => ({ ...p, settings: { ...p.settings, [key]: value } }));

  return (
    <section className={`${panel.panel} ${panel.wide} ${styles.pick}`} aria-labelledby="mc-pick">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack}>
        ← Game menu
      </button>
      <h2 id="mc-pick" className={panel.title}>
        What are we hunting?
      </h2>
      <ul className={styles.cards}>
        {CREATURES.map((creature, i) => {
          const entry = journalEntry(creature.id);
          const record = recordOf(progress, huntKey(creature.id, size, shy));
          const count = creature.count(size);
          return (
            <li key={creature.id}>
              <button type="button" className={styles.card} onClick={() => onPick({ creature: creature.id, size, shy })} data-autofocus={i === 0 ? true : undefined}>
                <CreatureSketch creature={creature.id} width={220} height={150} label={`A sketch of the ${creature.name.toLowerCase()}`} />
                <span className={styles.name}>
                  {count > 1 ? `${count} ${creature.plural}` : `1 ${creature.name.toLowerCase()}`}
                </span>
                <span className={styles.line}>{entry?.method}</span>
                <span className={styles.meta}>
                  {creature.tries(size)} tries · {size} by {size}
                  {hydrated && record.bestTries ? ` · best ${record.bestTries}` : ""}
                </span>
              </button>
            </li>
          );
        })}
        {COMING.map((c) => (
          <li key={c.id}>
            <div className={`${styles.card} ${styles.coming}`} aria-disabled="true">
              <CreatureSketch creature={c.id} width={220} height={150} label="A blank page: not yet drawn" />
              <span className={styles.name}>{c.name}</span>
              <span className={styles.line}>{c.line}</span>
              <span className={styles.meta}>Coming soon</span>
            </div>
          </li>
        ))}
      </ul>

      <div className={styles.options}>
        <fieldset className={styles.option}>
          <legend>Grid</legend>
          {GRID_SIZES.map((g) => (
            <label key={g.size} data-checked={g.size === size}>
              <input type="radio" name="mc-size" checked={g.size === size} onChange={() => set("size", g.size)} />
              {g.name} <small>{g.size}×{g.size}</small>
            </label>
          ))}
        </fieldset>
        <fieldset className={styles.option}>
          <legend>Creatures</legend>
          <label data-checked={!shy}>
            <input type="radio" name="mc-shy" checked={!shy} onChange={() => set("shy", false)} />
            Stay put <small>as in the 1970s</small>
          </label>
          <label data-checked={shy}>
            <input type="radio" name="mc-shy" checked={shy} onChange={() => set("shy", true)} />
            Shy <small>may slip a square every third try</small>
          </label>
        </fieldset>
      </div>
    </section>
  );
}
