"use client";

import { ForgetButton } from "@/components/kit/ForgetButton";
import { usePrefs } from "@/components/kit/hooks";
import { setPrefs } from "@/lib/kit/appearance";
import { flipwireManifest } from "@/lib/flipwire/manifest";
import { type Progress, resetProgress, type Settings, updateProgress } from "@/lib/flipwire/progress";
import { STYLES } from "./styles";
import panel from "./panel.module.css";
import styles from "./GameSettings.module.css";

/*
 * The game's settings. Sound and motion belong to the whole collection; they
 * are repeated here because a game is where people look for them.
 */

type Choice<T extends string | boolean> = { value: T; label: string; disabled?: boolean };

function Segmented<T extends string | boolean>({ name, legend, hint, value, choices, onChange }: { name: string; legend: string; hint?: string; value: T; choices: Choice<T>[]; onChange: (v: T) => void }) {
  return (
    <fieldset className={styles.setting}>
      <legend className={styles.legend}>{legend}</legend>
      {hint && <p className={styles.hint}>{hint}</p>}
      <div className={styles.options}>
        {choices.map((c) => (
          <label key={String(c.value)} className={styles.option} data-checked={c.value === value} data-disabled={!!c.disabled}>
            <input type="radio" name={name} checked={c.value === value} disabled={c.disabled} onChange={() => onChange(c.value)} />
            {c.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function GameSettings({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const s = progress.settings;
  const prefs = usePrefs();
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => updateProgress((p) => ({ ...p, settings: { ...p.settings, [key]: value } }));

  return (
    <section className={`${panel.panel} ${styles.settings}`} aria-labelledby="fw-settings">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack}>
        ← Game menu
      </button>
      <h2 id="fw-settings" className={panel.title}>
        Game settings
      </h2>
      <Segmented
        name="style"
        legend="Style"
        hint={STYLES.find((st) => st.id === s.style)?.blurb}
        value={s.style}
        choices={STYLES.map((st) => ({ value: st.id, label: st.Board ? st.name : `${st.name} (coming)`, disabled: !st.Board }))}
        onChange={(v) => set("style", v)}
      />
      <Segmented
        name="auto-mark"
        legend="Notebook"
        hint="What the panel shows for you: nothing (pencil every wire yourself), wires a press has proven, or also the levers you haven't tried."
        value={s.autoMark}
        choices={[
          { value: "off", label: "Draw nothing" },
          { value: "proven", label: "Proven wires" },
          { value: "suggest", label: "Also suggest" },
        ]}
        onChange={(v) => set("autoMark", v)}
      />
      <Segmented
        name="undo"
        legend="Undo"
        hint="In Classic Wiring and Light Boards. The Daily and the 1970s never undo."
        value={s.undo}
        choices={[
          { value: true, label: "Allowed" },
          { value: false, label: "Off" },
        ]}
        onChange={(v) => set("undo", v)}
      />
      <Segmented
        name="motion"
        legend="Motion"
        hint="For the whole collection. Reduced: no sparks or flicker, simple fades."
        value={prefs.motion}
        choices={[
          { value: "system", label: "Like my system" },
          { value: "reduce", label: "Reduced" },
          { value: "full", label: "Full" },
        ]}
        onChange={(motion) => setPrefs({ motion })}
      />
      <Segmented
        name="sound"
        legend="Sound"
        value={prefs.sound}
        choices={[
          { value: true, label: "On" },
          { value: false, label: "Off" },
        ]}
        onChange={(sound) => setPrefs({ sound })}
      />
      <div className={styles.forget}>
        <ForgetButton gameTitle={flipwireManifest.title} onForget={resetProgress} className={panel.quiet} />
      </div>
    </section>
  );
}
