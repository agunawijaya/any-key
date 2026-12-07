"use client";

import { ForgetButton } from "@/components/kit/ForgetButton";
import { usePrefs, useReducedMotion } from "@/components/kit/hooks";
import { setPrefs, type MotionPref } from "@/lib/kit/appearance";
import { changeSettings, resetProgress, type DartSettings, type Progress } from "@/lib/dart-dare/progress";
import { RIVAL_ORDER, RIVALS } from "@/lib/dart-dare/rivals";
import { MEDAL_NAMES, SPRINT_PARS } from "@/lib/dart-dare/sprint";
import { useRef } from "react";
import { useAutofocus } from "./hooks";
import { MedalIcon } from "./icons";
import { RivalFace } from "./RivalFace";
import { DemoView } from "./SceneView";
import { MEDAL_COLOURS } from "./Setup";
import { VENUES } from "./venues";
import panel from "./panel.module.css";
import styles from "./Records.module.css";

/*
 * Records and settings on one screen: what you have thrown, how the rivals
 * fared against you, the Sprint ladder; and the game's own settings beside
 * them. Light and dark and the master volume are the collection's, in the
 * top bar; motion is the collection's too, offered here for convenience.
 */

type Choice<T extends string | boolean> = { value: T; label: string };

function Segmented<T extends string | boolean>({ name, legend, hint, value, choices, onChange }: { name: string; legend: string; hint?: string; value: T; choices: Choice<T>[]; onChange: (v: T) => void }) {
  return (
    <fieldset className={styles.setting}>
      <legend className={styles.legend}>{legend}</legend>
      {hint && <p className={styles.hint}>{hint}</p>}
      <div className={styles.options}>
        {choices.map((c) => (
          <label key={String(c.value)} className={styles.option} data-checked={c.value === value}>
            <input type="radio" name={name} checked={c.value === value} onChange={() => onChange(c.value)} />
            {c.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const ON_OFF: Choice<boolean>[] = [
  { value: true, label: "On" },
  { value: false, label: "Off" },
];

const pct = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "–");

export function Records({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const prefs = usePrefs();
  const reducedMotion = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  useAutofocus(section);
  const s = progress.settings;
  const set = (patch: Partial<DartSettings>) => changeSettings(patch);
  const darts = progress.darts;
  const thrown = Object.values(darts).reduce((a, b) => a + b, 0);
  const average = thrown ? (darts["40"] * 40 + darts["30"] * 30 + darts["20"] * 20 + darts["10"] * 10) / thrown : 0;

  return (
    <div className={panel.screen}>
      <DemoView seed="records" venue={s.venue} reducedMotion={reducedMotion} className={panel.canvas} label="The booth, quiet between games." />
      <section ref={section} className={`${panel.panel} ${styles.sheet}`} aria-labelledby="records-title">
        <button type="button" className={panel.back} onClick={onBack} data-autofocus>
          ← Game menu
        </button>
        <p className={panel.kicker}>Dart Dare</p>
        <h2 id="records-title" className={panel.title}>
          Records and settings
        </h2>

        <div className={styles.columns}>
          <div>
            <h3 className={panel.sectionTitle}>Your darts</h3>
            <dl className={styles.stats}>
              <div>
                <dt>Games</dt>
                <dd>{progress.plays}</dd>
              </div>
              <div>
                <dt>Won</dt>
                <dd>{progress.wins}</dd>
              </div>
              <div>
                <dt>Darts</dt>
                <dd>{thrown}</dd>
              </div>
              <div>
                <dt>Average</dt>
                <dd>{thrown ? average.toFixed(1) : "–"}</dd>
              </div>
            </dl>
            <ul className={styles.rings} aria-label="Where your darts landed">
              {(["40", "30", "20", "10", "0"] as const).map((p) => (
                <li key={p}>
                  <span>{p === "0" ? "Miss" : p}</span>
                  <span className={styles.ringBar}>
                    <span style={{ width: thrown ? `${(darts[p] / thrown) * 100}%` : 0 }} data-ring={p} />
                  </span>
                  <span>{pct(darts[p], thrown)}</span>
                </li>
              ))}
            </ul>

            <h3 className={panel.sectionTitle}>Rivals</h3>
            <ul className={styles.rivals}>
              {RIVAL_ORDER.map((id) => {
                const r = progress.rivals[id];
                return (
                  <li key={id}>
                    <RivalFace id={id} size={34} />
                    <span>{RIVALS[id].name}</span>
                    <span>{r ? `beaten ${r.beaten} of ${r.played}` : "not met yet"}</span>
                  </li>
                );
              })}
            </ul>

            <h3 className={panel.sectionTitle}>Sprint ladder</h3>
            <ol className={styles.ladder}>
              {SPRINT_PARS.map((par, i) => {
                const medal = progress.sprint.medals[i];
                return (
                  <li key={par} title={medal ? MEDAL_NAMES[medal] : "Not made yet"}>
                    {medal ? <MedalIcon size={26} colour={MEDAL_COLOURS[medal]} /> : <span className={styles.noMedal} />}
                    <small>par {par}</small>
                  </li>
                );
              })}
            </ol>
            <p className={styles.small}>
              Daily Dares thrown: {Object.keys(progress.daily).length} · 1978 games finished: {progress.original.games}
              {progress.original.largest ? ` (largest: ${progress.original.largest} players)` : ""}
            </p>
          </div>

          <div>
            <h3 className={panel.sectionTitle}>Settings</h3>
            <Segmented
              name="venue"
              legend="Venue"
              hint="Where you throw. Every venue has the same board and the same chances, and you can change it mid-game from the pause menu."
              value={s.venue}
              choices={VENUES.map((v) => ({ value: v.id, label: v.name }))}
              onChange={(venue) => set({ venue })}
            />
            <Segmented
              name="venue1978"
              legend="1978 mode venue"
              hint="Where the 1978 terminal's darts land. It starts in the rec room."
              value={s.venue1978}
              choices={VENUES.map((v) => ({ value: v.id, label: v.name }))}
              onChange={(venue1978) => set({ venue1978 })}
            />
            <Segmented
              name="meter"
              legend="Meter"
              hint={s.meter === "pro" ? "Pro: stop once for power (low or high), once more for aim. Same chances at average timing." : "One click stops the needle. The closer to the mark, the better."}
              value={s.meter}
              choices={[
                { value: "one-click", label: "One-click" },
                { value: "pro", label: "Pro two-click" },
              ]}
              onChange={(meter) => set({ meter })}
            />
            <Segmented name="steady" legend="Steady hands" hint="The meter stops itself with average timing: you only choose the throw, exactly as in 1978." value={s.steady} choices={ON_OFF} onChange={(steady) => set({ steady })} />
            <Segmented name="turbo" legend="Turbo rivals" hint="Rivals throw quickly from the oche, without the flight camera." value={s.turbo} choices={ON_OFF} onChange={(turbo) => set({ turbo })} />
            <Segmented
              name="camera"
              legend="Flight camera"
              hint="Follow rides beside the dart in slow motion; fixed watches from the oche."
              value={s.follow}
              choices={[
                { value: true, label: "Follow" },
                { value: false, label: "Fixed" },
              ]}
              onChange={(follow) => set({ follow })}
            />
            <Segmented<MotionPref>
              name="motion"
              legend="Motion"
              hint="Reduced: no slow-motion follow, no shake, no fireworks, slower needles (the zones shrink to match). For every game in the collection."
              value={prefs.motion}
              choices={[
                { value: "system", label: "As the system" },
                { value: "reduce", label: "Reduced" },
                { value: "full", label: "Full" },
              ]}
              onChange={(motion) => setPrefs({ motion })}
            />
            <p className={styles.small}>Sound and light or dark live in the top bar.</p>
            <ForgetButton className={panel.secondary} gameTitle="Dart Dare" keeps="Your records, medals and settings go too." onForget={resetProgress} />
          </div>
        </div>
      </section>
    </div>
  );
}
