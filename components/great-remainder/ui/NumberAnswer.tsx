"use client";

import { forwardRef } from "react";
import styles from "./ui.module.css";

/*
 * A number the player names: a box that takes digits, and, for the keypad
 * entry style or touch screens, ten keys and a rub-out under it.
 */

type Props = {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  label: string;
  /** Most digits the answer can have. */
  digits?: number;
  keypad?: boolean;
  disabled?: boolean;
  /** Take the focus when the box appears, so the player can type at once. */
  autoFocus?: boolean;
};

export const NumberAnswer = forwardRef<HTMLInputElement, Props>(function NumberAnswer({ value, onChange, onSubmit, label, digits = 3, keypad = false, disabled = false, autoFocus = false }, ref) {
  const press = (key: string) => {
    if (key === "back") onChange(value.slice(0, -1));
    else if (key === "ok") onSubmit();
    else if (value.length < digits) onChange(value + key);
  };
  return (
    <div>
      <input
        ref={ref}
        className={`${styles.input} ${styles.wide}`}
        inputMode="numeric"
        autoComplete="off"
        value={value}
        disabled={disabled}
        autoFocus={autoFocus}
        aria-label={label}
        onChange={(event) => onChange(event.target.value.replace(/[^0-9]/g, "").slice(0, digits))}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            onSubmit();
          }
        }}
      />
      {keypad && (
        <div className={styles.keypad} role="group" aria-label="Keypad" style={{ marginTop: 10 }}>
          {["7", "8", "9", "4", "5", "6", "1", "2", "3", "back", "0", "ok"].map((key) => (
            <button key={key} type="button" className={styles.key} disabled={disabled} onClick={() => press(key)} aria-label={key === "back" ? "Rub out" : key === "ok" ? "Say it" : key}>
              {key === "back" ? "←" : key === "ok" ? "OK" : key}
            </button>
          ))}
        </div>
      )}
    </div>
  );
});
