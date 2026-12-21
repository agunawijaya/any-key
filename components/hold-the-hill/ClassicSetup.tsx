"use client";

import type { HillSettings, Progress } from "@/lib/hold-the-hill/progress";
import { updateSettings } from "@/lib/hold-the-hill/progress";
import type { CommanderId } from "@/lib/hold-the-hill/session";
import ui from "./ui.module.css";

/*
 * Before a Classic game: who is at the other gun (one of the three
 * commanders, or a friend at the same keyboard), how many battles, and the
 * wind, steady or wandering from shot to shot by the 1982 program's 1-to-20
 * level. Choices are remembered for next time.
 */

export const COMMANDERS: { id: CommanderId; name: string; note: string }[] = [
  { id: "cautious", name: "Cautious", note: "Lobs high and creeps in" },
  { id: "aggressive", name: "Aggressive", note: "Flat, fast and wild" },
  { id: "methodical", name: "Methodical", note: "Brackets you, then halves it" },
];

type Props = { progress: Progress; onStart: () => void; onBack: () => void };

export function ClassicSetup({ progress, onStart, onBack }: Props) {
  const s = progress.settings;
  const set = (patch: Partial<HillSettings>) => updateSettings(patch);
  return (
    <section className={ui.panel} aria-labelledby="hh-classic">
      <p className={ui.kicker}>Classic · the 1982 duel</p>
      <h2 id="hh-classic" className={ui.title}>
        Who is at the other gun?
      </h2>
      <p className={ui.lede}>Lay your gun by angle and speed, read the wind, and land a shell on theirs before your camp walks away.</p>

      <fieldset className={ui.group}>
        <legend>Opponent</legend>
        <div className={ui.chips}>
          {COMMANDERS.map((c) => (
            <button key={c.id} type="button" className={ui.chip} aria-pressed={s.opponent === c.id} onClick={() => set({ opponent: c.id })}>
              {c.name}
              <small>{c.note}</small>
            </button>
          ))}
          <button type="button" className={ui.chip} aria-pressed={s.opponent === "friend"} onClick={() => set({ opponent: "friend" })}>
            A friend
            <small>Take turns at one keyboard</small>
          </button>
        </div>
      </fieldset>

      <fieldset className={ui.group}>
        <legend>Battles</legend>
        <div className={ui.chips}>
          {([1, 3, 5] as const).map((n) => (
            <button key={n} type="button" className={ui.chip} aria-pressed={s.series === n} onClick={() => set({ series: n })}>
              {n === 1 ? "One battle" : `Best of ${n}`}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className={ui.group}>
        <legend>Wind</legend>
        <div className={ui.chips}>
          <button type="button" className={ui.chip} aria-pressed={s.wind === "steady"} onClick={() => set({ wind: "steady" })}>
            Steady
            <small>One wind for the whole battle</small>
          </button>
          <button type="button" className={ui.chip} aria-pressed={s.wind === "varying"} onClick={() => set({ wind: "varying" })}>
            Varying
            <small>It changes before every shot</small>
          </button>
        </div>
        {s.wind === "varying" && (
          <label className={ui.note}>
            How much it wanders: {s.level} of 20
            <input className={ui.range} type="range" min={1} max={20} value={s.level} onChange={(e) => set({ level: Number(e.target.value) })} />
          </label>
        )}
      </fieldset>

      <div className={ui.row}>
        <button type="button" className={`${ui.button} ${ui.primary}`} onClick={onStart}>
          To the guns
        </button>
        <button type="button" className={ui.button} onClick={onBack}>
          Back
        </button>
      </div>
    </section>
  );
}
