"use client";

import { useHydrated } from "@/components/kit/hooks";
import { goalMetAt, reputationOf } from "@/lib/sol-y-sombra/career";
import { PLAY_STYLES } from "@/lib/sol-y-sombra/playStyles";
import type { CourseRecords, Progress, RecortesRecords } from "@/lib/sol-y-sombra/progress";
import { SEASON } from "@/lib/sol-y-sombra/season";
import { TRADITIONS } from "@/lib/sol-y-sombra/traditions";
import { TIERS } from "@/lib/sol-y-sombra/verdict";
import panel from "./panel.module.css";
import styles from "./Records.module.css";

/* What this browser remembers of the player's afternoons, one play style at a time, each tradition on its own; and the season and the Dailies. */

export function Records({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const hydrated = useHydrated();
  const style = progress.settings.playStyle;
  const r = progress.records[style];
  return (
    <section className={`${panel.panel} ${styles.records}`} aria-labelledby="sys-records">
      <p className={panel.kicker}>Kept in this browser · {PLAY_STYLES[style].name}</p>
      <h2 id="sys-records" className={panel.heading}>
        Records
      </h2>
      {hydrated && !r && <p className={panel.lede}>No afternoons yet. The record starts with the first one the crowd judges.</p>}
      {hydrated && r && r.corridas > 0 && <h3 className={styles.section}>Corrida</h3>}
      {hydrated && r && r.corridas > 0 && (
        <>
          <dl className={styles.facts}>
            <div>
              <dt>Afternoons</dt>
              <dd>{r.corridas}</dd>
            </div>
            <div>
              <dt>Passes</dt>
              <dd>{r.passes}</dd>
            </div>
            <div>
              <dt>Close calls</dt>
              <dd>{r.closeCalls}</dd>
            </div>
            <div>
              <dt>Gorings</dt>
              <dd>{r.gorings}</dd>
            </div>
            <div>
              <dt>Most passes before the finish</dt>
              <dd>{r.mostPasses}</dd>
            </div>
            <div>
              <dt>The warmest crowd</dt>
              <dd>{r.bestTotal.toFixed(1)}</dd>
            </div>
          </dl>
          <table className={styles.table}>
            <caption>What the crowd gave</caption>
            <tbody>
              {([3, 2, 1, 0] as const).map((t) => (
                <tr key={t}>
                  <th scope="row">{TIERS[t].name}</th>
                  <td>{r.tiers[t]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <table className={styles.table}>
            <caption>How the afternoons ended</caption>
            <tbody>
              <tr>
                <th scope="row">The bull rested</th>
                <td>{r.endings.rested}</td>
              </tr>
              <tr>
                <th scope="row">Retired after a goring</th>
                <td>{r.endings.retired}</td>
              </tr>
              <tr>
                <th scope="row">Carried to the infirmary</th>
                <td>{r.endings.infirmary}</td>
              </tr>
              <tr>
                <th scope="row">The bull went back to the pens</th>
                <td>{r.endings.returned}</td>
              </tr>
            </tbody>
          </table>
        </>
      )}
      {hydrated && r && r.course.courses > 0 && <CourseFacts r={r.course} />}
      {hydrated && r && r.recortes.turns > 0 && <RecortesFacts r={r.recortes} />}
      {hydrated && (
        <p className={styles.terminal}>
          Career: {reputationOf(progress.career)} reputation, {SEASON.filter((e) => goalMetAt(progress.career, e.id)).length} of {SEASON.length} goals met,{" "}
          {Object.keys(progress.career.posters).length} posters on the wall{progress.career.champion ? ", season champion" : ""}. Dailies played:{" "}
          {Object.keys(progress.dailies).length}.
        </p>
      )}
      {hydrated && (
        <p className={styles.terminal}>
          1970s mode: {progress.terminal.games} {progress.terminal.games === 1 ? "afternoon" : "afternoons"} at the terminal, {progress.terminal.kills}{" "}
          {progress.terminal.kills === 1 ? "bull" : "bulls"} killed, {progress.terminal.awards} {progress.terminal.awards === 1 ? "award" : "awards"} from its
          crowd.
        </p>
      )}
      <div className={panel.row}>
        <button type="button" className={panel.secondary} onClick={onBack} data-autofocus>
          Back to the game menu
        </button>
      </div>
    </section>
  );
}

function Tiers({ tiers, names }: { tiers: [number, number, number, number]; names: Record<0 | 1 | 2 | 3, { name: string }> }) {
  return (
    <table className={styles.table}>
      <caption>What the crowd gave</caption>
      <tbody>
        {([3, 2, 1, 0] as const).map((t) => (
          <tr key={t}>
            <th scope="row">{names[t].name}</th>
            <td>{tiers[t]}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function Fact({ name, value }: { name: string; value: string | number }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function CourseFacts({ r }: { r: CourseRecords }) {
  return (
    <>
      <h3 className={styles.section}>Course Camarguaise</h3>
      <dl className={styles.facts}>
        <Fact name="Courses" value={r.courses} />
        <Fact name="Attributes taken" value={r.attributes} />
        <Fact name="Best prize points" value={r.bestPoints} />
        <Fact name="Into the boards" value={r.coups} />
        <Fact name="Over the barrier" value={r.leaps} />
        <Fact name="Home to the band" value={r.honoured} />
      </dl>
      <Tiers tiers={r.tiers} names={TRADITIONS["course-camarguaise"].tiers} />
    </>
  );
}

function RecortesFacts({ r }: { r: RecortesRecords }) {
  return (
    <>
      <h3 className={styles.section}>Recortes</h3>
      <dl className={styles.facts}>
        <Fact name="Turns" value={r.turns} />
        <Fact name="Moves" value={r.moves} />
        <Fact name="Close ones" value={r.close} />
        <Fact name="Full vaults" value={r.vaults} />
        <Fact name="Best jury total" value={r.bestScore.toFixed(1)} />
      </dl>
      <Tiers tiers={r.tiers} names={TRADITIONS.recortes.tiers} />
    </>
  );
}
