"use client";

import { ForgetButton } from "@/components/kit/ForgetButton";
import { usePlayScreen } from "@/components/kit/shell-context";
import { ACTS } from "@/lib/great-remainder/acts";
import { DUEL_RULES } from "@/lib/great-remainder/duel";
import { resetProgress, updateProgress, type EntryStyle, type HintLevel, type Pacing, type Progress, type Settings } from "@/lib/great-remainder/progress";
import { POSES } from "./art/magician/rig";
import styles from "./GreatRemainder.module.css";
import { useDark, useEscBack, useMagician, useStageVisible } from "./hooks";
import records from "./records.module.css";
import { Theatre } from "./theatre/Theatre";
import { Scene } from "./ui/Scene";

/*
 * Records and settings: what the player has seen, learned and won, and how
 * the show should run for them (hints, number entry, pacing, magician).
 */

const HINTS: { id: HintLevel; name: string; text: string }[] = [
  { id: "gears", name: "Gears on show", text: "The machine stands open in every lesson. Easiest; doesn't count towards mastery." },
  { id: "on-request", name: "On request", text: "Peek at the gears when you need them." },
  { id: "off", name: "Off", text: "No machine, no whispers. For the true magician." },
];
const ENTRY: { id: EntryStyle; name: string; text: string }[] = [
  { id: "dials", name: "Brass dials", text: "Turn them by dragging, scrolling, arrow keys or digits." },
  { id: "keypad", name: "Keypad", text: "Type the numbers into boxes, with keys on screen." },
];
const PACING: { id: Pacing; name: string; text: string }[] = [
  { id: "full", name: "Full show", text: "Drum rolls, flights and every flourish." },
  { id: "brisk", name: "Brisk", text: "The same show, quicker." },
];

export function Records({ progress, onBack, onCast }: { progress: Progress; onBack: () => void; onCast: () => void }) {
  const dark = useDark();
  const magician = useMagician();
  const running = useStageVisible();
  usePlayScreen(null);
  useEscBack(onBack);
  const set = (patch: Partial<Settings>) => updateProgress((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
  const solved = Object.values(progress.daily).filter((d) => d.solved);

  const theatre = (
    <Theatre
      dark={dark}
      variant={magician}
      pose={POSES.bow}
      curtain={0.35}
      running={running}
      label={`${magician.label} takes a bow in front of the curtain.`}
      ribbon="THE PROGRAMME"
      billing="Records of past performances · house rules"
    />
  );

  return (
    <Scene theatre={theatre} label="Records and settings">
      <button type="button" className={styles.button} onClick={onBack} style={{ alignSelf: "flex-start" }}>
        ← Game menu <span className={styles.keyHint}>Esc</span>
      </button>
      <h2 className={styles.heading}>Records and settings</h2>

      <section className={records.block} aria-labelledby="gr-records">
        <h3 id="gr-records" className={records.title}>
          Records
        </h3>
        <dl className={records.list}>
          {ACTS.filter((a) => a.ready).map((act) => {
            const p = progress.acts[act.id];
            return (
              <div key={act.id}>
                <dt>{act.title}</dt>
                <dd>{p.mastered ? "Mastered" : p.showSeen ? `${p.lessonsPassed.length} lessons · ${p.cleanPerformances} clean performances` : "Not seen yet"}</dd>
              </div>
            );
          })}
          <div>
            <dt>Mind Duel</dt>
            <dd>
              {progress.duel.won} of {progress.duel.played} won · best streak {progress.duel.bestStreak}
              {progress.duel.grandWins ? ` · ${progress.duel.grandWins} at ${DUEL_RULES.grand.title}` : ""}
            </dd>
          </div>
          <div>
            <dt>Daily Riddles</dt>
            <dd>
              {solved.length} solved{solved.length ? ` · best ${Math.min(...solved.map((d) => d.tries))} ${Math.min(...solved.map((d) => d.tries)) === 1 ? "try" : "tries"}` : ""}
            </dd>
          </div>
          <div>
            <dt>Speed Apprentice</dt>
            <dd>
              {progress.speed.rounds ? `Best ${progress.speed.bests["warm-up"]} · ${progress.speed.bests.nimble} · ${progress.speed.bests.lightning} (warm-up, nimble, lightning) · longest run ${progress.speed.bestStreak}` : "No rounds yet"}
            </dd>
          </div>
          <div>
            <dt>Perform</dt>
            <dd>{progress.perform.reveals ? `${progress.perform.reveals} tricks shown to an audience` : "No audience yet"}</dd>
          </div>
          <div>
            <dt>1978 mode</dt>
            <dd>
              {progress.original.rounds} rounds{progress.original.negatives ? ` · ${progress.original.negatives} below zero` : ""}
              {progress.storms ? ` · ${progress.storms} ${progress.storms === 1 ? "storm" : "storms"} in a teacup` : ""}
            </dd>
          </div>
        </dl>
      </section>

      <section className={records.block} aria-labelledby="gr-settings">
        <h3 id="gr-settings" className={records.title}>
          Settings
        </h3>
        <div className={records.row}>
          <span>Magician: {magician.label}</span>
          <button type="button" className={styles.link} onClick={onCast}>
            Change
          </button>
        </div>
        <Choice legend="Hints" name="gr-hints" options={HINTS} value={progress.settings.hints} onChange={(hints) => set({ hints })} />
        <Choice legend="Number entry" name="gr-entry" options={ENTRY} value={progress.settings.entry} onChange={(entry) => set({ entry })} />
        <Choice legend="Show pacing" name="gr-pacing" options={PACING} value={progress.settings.pacing} onChange={(pacing) => set({ pacing })} />
        <p className={styles.small}>Sound, appearance and reduced motion are in the top bar and the pause menu&rsquo;s Settings.</p>
        <ForgetButton gameTitle="The Great Remainder" onForget={resetProgress} className={styles.button} />
      </section>
    </Scene>
  );
}

function Choice<T extends string>({
  legend,
  name,
  options,
  value,
  onChange,
}: {
  legend: string;
  name: string;
  options: { id: T; name: string; text: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className={records.choice}>
      <legend>{legend}</legend>
      {options.map((o) => (
        <label key={o.id} className={records.option}>
          <input type="radio" name={name} checked={value === o.id} onChange={() => onChange(o.id)} />
          <span>
            <strong>{o.name}</strong>
            <small>{o.text}</small>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
