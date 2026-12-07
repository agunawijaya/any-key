"use client";

import { useHydrated } from "@/components/kit/hooks";
import { CREATURES } from "@/lib/mugwump-co/creatures";
import { creatureRecord, huntKey, recordOf, safariRecord, type Progress } from "@/lib/mugwump-co/progress";
import { SAFARI_LEVELS } from "@/lib/mugwump-co/safari";
import { GRID_SIZES } from "@/lib/mugwump-co/sizes";
import panel from "./panel.module.css";
import styles from "./Records.module.css";

/*
 * Every record: each creature's hunts (per grid, calm and shy, listing the
 * classic grid always and the others once played), the safaris with their
 * medals, the Daily Hunts and the 1970s terminals.
 */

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
                if ((g.size !== 10 || shy) && !r?.played) return null;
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
      <SafariTables progress={progress} hydrated={hydrated} />
    </section>
  );
}

function SafariTables({ progress, hydrated }: { progress: Progress; hydrated: boolean }) {
  const dailies = hydrated ? Object.values(progress.daily) : [];
  const won = dailies.filter((d) => d.won);
  const best = won.length ? Math.min(...won.map((d) => d.used)) : null;
  return (
    <>
      <table className={styles.table}>
        <caption>Mixed Safari</caption>
        <thead>
          <tr>
            <th scope="col">Size</th>
            <th scope="col">Safaris</th>
            <th scope="col">Won</th>
            <th scope="col">Fewest actions</th>
            <th scope="col">Medals</th>
          </tr>
        </thead>
        <tbody>
          {SAFARI_LEVELS.map((level) => {
            const r = hydrated ? safariRecord(progress, level.id) : null;
            return (
              <tr key={level.id}>
                <th scope="row">{level.name}</th>
                <td>{r?.played ?? 0}</td>
                <td>{r?.won ?? 0}</td>
                <td>{r?.bestActions ?? "–"}</td>
                <td>{r ? `${r.medals.gold} gold, ${r.medals.silver} silver, ${r.medals.bronze} bronze` : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <table className={styles.table}>
        <caption>Daily Hunts and the 1970s</caption>
        <tbody>
          <tr>
            <th scope="row">Daily Hunts</th>
            <td>{dailies.length} played</td>
            <td>{won.length} won</td>
            <td>{best ? `best ${best} actions` : "–"}</td>
          </tr>
          <tr>
            <th scope="row">1970s terminals</th>
            <td colSpan={3}>{hydrated && progress.seventies.length ? `A find on ${progress.seventies.join(", ")}` : "No finds yet"}</td>
          </tr>
        </tbody>
      </table>
    </>
  );
}
