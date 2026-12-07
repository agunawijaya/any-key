"use client";

import { ForgetButton } from "@/components/kit/ForgetButton";
import { usePrefs } from "@/components/kit/hooks";
import { setPrefs } from "@/lib/kit/appearance";
import { mugwumpCoManifest } from "@/lib/mugwump-co/manifest";
import { resetProgress, updateProgress, type Progress, type Settings } from "@/lib/mugwump-co/progress";
import { GRID_SIZES } from "@/lib/mugwump-co/sizes";
import { WORLDS } from "./worlds";
import panel from "./panel.module.css";
import styles from "./GameSettings.module.css";

/*
 * The game's settings. Sound, appearance and motion belong to the whole
 * collection; they are repeated here because a game is where people look.
 */

type Choice<T extends string | number | boolean> = { value: T; label: string; disabled?: boolean };

function Segmented<T extends string | number | boolean>({ name, legend, hint, value, choices, onChange }: { name: string; legend: string; hint?: string; value: T; choices: Choice<T>[]; onChange: (v: T) => void }) {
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

/** The game's own settings. Opened from the menu it goes back there; opened over a hunt it goes back to the hunt. */
export function GameSettings({ progress, onBack, backLabel = "← Game menu" }: { progress: Progress; onBack: () => void; backLabel?: string }) {
  const s = progress.settings;
  const prefs = usePrefs();
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => updateProgress((p) => ({ ...p, settings: { ...p.settings, [key]: value } }));

  return (
    <section className={`${panel.panel} ${panel.wide} ${styles.settings}`} aria-labelledby="mc-settings">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack} data-autofocus>
        {backLabel}
      </button>
      <h2 id="mc-settings" className={panel.title}>
        Game settings
      </h2>
      <div className={styles.columns}>
        <div>
          <Segmented name="mc-world" legend="World" hint="How the hunting ground looks and sounds. The rules are the same everywhere." value={s.world} choices={WORLDS.map((w) => ({ value: w.id, label: w.name, disabled: !w.create }))} onChange={(v) => set("world", v)} />
          <Segmented
            name="mc-assist"
            legend="Fireflies"
            hint="They gather over the squares a mugwump could still be in, once the ripples narrow it down."
            value={s.assist}
            choices={[
              { value: "on", label: "Always" },
              { value: "request", label: "While I hold F" },
              { value: "off", label: "Never" },
            ]}
            onChange={(v) => set("assist", v)}
          />
          <Segmented name="mc-size" legend="Grid" value={s.size} choices={GRID_SIZES.map((g) => ({ value: g.size, label: `${g.name}, ${g.size}×${g.size}` }))} onChange={(v) => set("size", v)} />
          <Segmented
            name="mc-shy"
            legend="Shy creatures"
            hint="Those still hiding may slip into a next-door square after every third try. Never in the classic hunt."
            value={s.shy}
            choices={[
              { value: false, label: "Stay put" },
              { value: true, label: "Shy" },
            ]}
            onChange={(v) => set("shy", v)}
          />
        </div>
        <div>
          <Segmented
            name="mc-coords"
            legend="Coordinates on the map"
            value={s.coordinates}
            choices={[
              { value: true, label: "Show" },
              { value: false, label: "Hide" },
            ]}
            onChange={(v) => set("coordinates", v)}
          />
          <Segmented
            name="mc-speed"
            legend="Animation speed"
            value={s.speed}
            choices={[
              { value: "relaxed", label: "Relaxed" },
              { value: "normal", label: "Normal" },
              { value: "brisk", label: "Brisk" },
            ]}
            onChange={(v) => set("speed", v)}
          />
          <Segmented
            name="mc-motion"
            legend="Motion"
            hint="Reduced: ripples, the vane and the sketches fade in instead of moving."
            value={prefs.motion}
            choices={[
              { value: "system", label: "As my device" },
              { value: "reduce", label: "Reduced" },
              { value: "full", label: "Full" },
            ]}
            onChange={(v) => setPrefs({ motion: v })}
          />
          <Segmented
            name="mc-sound"
            legend="Sound"
            value={prefs.sound}
            choices={[
              { value: true, label: "On" },
              { value: false, label: "Off" },
            ]}
            onChange={(v) => setPrefs({ sound: v })}
          />
        </div>
      </div>
      <div className={styles.forget}>
        <ForgetButton gameTitle={mugwumpCoManifest.title} onForget={resetProgress} className={panel.quiet} keeps="Your settings for the collection stay." />
      </div>
    </section>
  );
}
