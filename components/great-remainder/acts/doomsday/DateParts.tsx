"use client";

import { dateProblem, MONTHS, WEEKDAYS, type CalendarDate } from "@/lib/great-remainder/doomsday";
import styles from "../../GreatRemainder.module.css";
import { useKeys } from "../../hooks";
import ui from "../../ui/ui.module.css";
import doom from "./doomsday.module.css";
import { problemWords, todaysDate } from "./words";

/*
 * Doomsday's two controls: a date typed in three boxes (day, month, year),
 * and a row of seven weekday buttons. The weekdays carry Conway's numbers,
 * 0 for Sunday to 6 for Saturday, which are also their keys: the method
 * counts in exactly those numbers.
 */

export type DraftDate = { day: string; month: string; year: string };

export const EMPTY_DRAFT: DraftDate = { day: "", month: "", year: "" };

export const draftOf = (date: CalendarDate): DraftDate => ({ day: String(date.day), month: String(date.month), year: String(date.year) });

/** The date a draft spells out, or null while a part is missing. */
export function dateOf(draft: DraftDate): CalendarDate | null {
  if (!draft.day || !draft.month || draft.year.length !== 4) return null;
  return { day: Number(draft.day), month: Number(draft.month), year: Number(draft.year) };
}

/** The date, if it can be worked out; otherwise the reason why not, in words. */
export function checkDraft(draft: DraftDate): { date: CalendarDate } | { problem: string } {
  const date = dateOf(draft);
  const problem = date ? dateProblem(date) : "no-such-day";
  return date && !problem ? { date } : { problem: problemWords(problem, date) };
}

type DateEntryProps = {
  draft: DraftDate;
  onChange: (draft: DraftDate) => void;
  onSubmit: () => void;
  submitLabel: string;
  note: string;
  /** Offer a button that fills in today's date. */
  today?: boolean;
  legend?: string;
};

export function DateEntry({ draft, onChange, onSubmit, submitLabel, note, today = true, legend = "A date from 1600 to 2399" }: DateEntryProps) {
  const set = (part: keyof DraftDate, value: string) => onChange({ ...draft, [part]: value });
  return (
    <form
      className={doom.entry}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <fieldset className={doom.date}>
        <legend className={doom.legend}>{legend}</legend>
        <label className={doom.part}>
          <span>Day</span>
          <input className={`${ui.input} ${doom.day}`} inputMode="numeric" autoComplete="off" autoFocus value={draft.day} aria-invalid={note ? "true" : undefined} onChange={(e) => set("day", e.target.value.replace(/[^0-9]/g, "").slice(0, 2))} />
        </label>
        <label className={doom.part}>
          <span>Month</span>
          <select className={`${ui.input} ${doom.month}`} value={draft.month} aria-invalid={note ? "true" : undefined} onChange={(e) => set("month", e.target.value)}>
            <option value="">Month…</option>
            {MONTHS.map((m, i) => (
              <option key={m} value={String(i + 1)}>
                {m}
              </option>
            ))}
          </select>
        </label>
        <label className={doom.part}>
          <span>Year</span>
          <input className={`${ui.input} ${doom.year}`} inputMode="numeric" autoComplete="off" value={draft.year} aria-invalid={note ? "true" : undefined} onChange={(e) => set("year", e.target.value.replace(/[^0-9]/g, "").slice(0, 4))} />
        </label>
      </fieldset>
      <p className={ui.note} role="status">
        {note}
      </p>
      <div className={styles.actions}>
        <button type="submit" className={styles.button} data-primary disabled={!dateOf(draft)}>
          {submitLabel} <span className={styles.keyHint}>Enter</span>
        </button>
        {today && (
          <button type="button" className={styles.button} onClick={() => onChange(draftOf(todaysDate()))}>
            Today
          </button>
        )}
      </div>
    </form>
  );
}

/** Seven weekday buttons, Sunday first; keys 0 to 6 press them. */
export function WeekdayAnswer({ onPick, disabled = false, picked = null, right = null }: { onPick: (weekday: number) => void; disabled?: boolean; picked?: number | null; right?: number | null }) {
  useKeys((event) => {
    if (/^[0-6]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      onPick(Number(event.key));
    }
  }, !disabled);
  return (
    <div className={doom.weekdays} role="group" aria-label="Which day of the week? Keys 0 (Sunday) to 6 (Saturday)">
      {WEEKDAYS.map((name, day) => (
        <button
          key={name}
          type="button"
          className={doom.weekday}
          disabled={disabled}
          data-picked={picked === day ? "" : undefined}
          data-right={right === day ? "" : undefined}
          aria-keyshortcuts={String(day)}
          aria-label={name}
          onClick={() => onPick(day)}
        >
          <span className={doom.dayNumber} aria-hidden>
            {day}
          </span>
          <span aria-hidden>{name.slice(0, 3)}</span>
        </button>
      ))}
    </div>
  );
}
