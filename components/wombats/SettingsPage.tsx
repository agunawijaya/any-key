"use client";

import type { ReactNode } from "react";
import { updateProgress, type HelpSetting, type Progress, type Settings } from "@/lib/wombats/progress";
import styles from "./Menu.module.css";

/*
 * The book's own settings: how much help is offered, whether the answer's
 * tolerance is printed on the question, units and money, and Primary's
 * largest number (the 1981 program's own question). Appearance, sound and
 * motion are the collection's, in the top bar. Preferences only: nothing
 * here unlocks anything.
 */

type Choice<T> = { value: T; label: string };

function Row<T extends string | number | boolean>({ legend, note, value, choices, onChange }: { legend: string; note?: ReactNode; value: T; choices: Choice<T>[]; onChange: (v: T) => void }) {
  return (
    <fieldset className={styles.setting}>
      <legend>{legend}</legend>
      <div className={styles.choicesRow}>
        {choices.map((c) => (
          <label key={String(c.value)} data-on={value === c.value}>
            <input type="radio" name={legend} checked={value === c.value} onChange={() => onChange(c.value)} />
            {c.label}
          </label>
        ))}
      </div>
      {note && <p className={styles.settingNote}>{note}</p>}
    </fieldset>
  );
}

const HELP: Choice<HelpSetting>[] = [
  { value: "offered", label: "Offered" },
  { value: "on-request", label: "On request" },
  { value: "off", label: "Off" },
];

export function SettingsPage({ progress, onBack }: { progress: Progress; onBack: () => void }) {
  const s = progress.settings;
  const set = (patch: Partial<Settings>) => updateProgress((p) => ({ ...p, settings: { ...p.settings, ...patch } }));
  return (
    <>
      <div className={styles.contents}>
        <h2 className={styles.contentsHead}>Help</h2>
        <Row legend="Hints" value={s.hints} choices={HELP} onChange={(hints) => set({ hints })} note="A nudge at a time, never the answer." />
        <Row
          legend="The guided walk"
          value={s.walk}
          choices={HELP}
          onChange={(walk) => set({ walk })}
          note={s.walk === "offered" ? "Offered on every page, and after three wrong tries, as the 1981 program did." : s.walk === "on-request" ? "Only when you ask for it (W)." : "Never offered in Story Time; Practice still has it on request."}
        />
        <Row legend="Show how close counts" value={s.showTolerance} choices={[{ value: true, label: "Show" }, { value: false, label: "Hide" }]} onChange={(showTolerance) => set({ showTolerance })} />
      </div>
      <div className={styles.contents}>
        <h2 className={styles.contentsHead}>Numbers</h2>
        <Row
          legend="Primary's largest number"
          value={s.numberSize}
          choices={[
            { value: 9, label: "Up to 9" },
            { value: 99, label: "Up to 99" },
            { value: 443, label: "Up to 443" },
          ]}
          onChange={(numberSize) => set({ numberSize })}
          note="443 was the 1981 program's own limit."
        />
        <Row legend="Units" value={s.units} choices={[{ value: "metric", label: "Metric" }, { value: "imperial", label: "Imperial too" }]} onChange={(units) => set({ units })} note="Imperial adds feet, pounds and pints where Primary and Middle School measure." />
        <Row legend="Money" value={s.currency} choices={[{ value: "dollar", label: "Dollars and cents" }, { value: "pound", label: "Pounds and pence" }]} onChange={(currency) => set({ currency })} />
        <div className={styles.actions}>
          <button type="button" className={styles.pen} onClick={onBack}>
            Back to the contents
          </button>
        </div>
      </div>
    </>
  );
}
