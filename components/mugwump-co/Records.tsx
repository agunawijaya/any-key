"use client";

import { useHydrated } from "@/components/kit/hooks";
import { CREATURES } from "@/lib/mugwump-co/creatures";
import { creatureRecord, huntKey, recordOf, type Progress } from "@/lib/mugwump-co/progress";
import { GRID_SIZES } from "@/lib/mugwump-co/sizes";
import panel from "./panel.module.css";
import styles from "./Records.module.css";

/* Every hunt's record: per creature, per grid, calm and shy. */

const time = (s: number | null) => (s === null ? "–" : s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s} s`);

export function Records({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const hydrated = useHydrated();
  return (
    <section className={`${panel.panel} ${panel.roomy} ${styles.records}`} aria-labelledby="mc-records">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack} data-autofocus>
        ← Game menu
      </button>
      <h2 id="mc-records" className={panel.title}>
        Records
      </h2>
      {CREATURES.map((creature) => (
        <table key={creature.id} className={styles.table}>
          <caption>
            {creature.name} Hunt <small>{hydrated ? `${creatureRecord(progress, creature.id).found} found in all` : ""}</small>
          </caption>
          <thead>
            <tr>
              <th scope="col">Grid</th>
              <th scope="col">Hunts</th>
              <th scope="col">Won</th>
              <th scope="col">Fewest tries</th>
              <th scope="col">Quickest</th>
            </tr>
          </thead>
          <tbody>
            {GRID_SIZES.flatMap((g) =>
              [false, true].map((shy) => {
                const r = hydrated ? recordOf(progress, huntKey(creature.id, g.size, shy)) : null;
                return (
                  <tr key={`${g.size}${shy}`}>
                    <th scope="row">
                      {g.size}×{g.size}
                      {shy ? " shy" : ""}
                    </th>
                    <td>{r?.played ?? 0}</td>
                    <td>{r?.won ?? 0}</td>
                    <td>{r?.bestTries ?? "–"}</td>
                    <td>{time(r?.bestSeconds ?? null)}</td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      ))}
    </section>
  );
}
