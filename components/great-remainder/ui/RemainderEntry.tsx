"use client";

import { useEffect, useRef, useState } from "react";
import { checkDial } from "@/lib/great-remainder/boomerang";
import { inksFor } from "../art/inks";
import { Dial } from "../art/Props";
import { sfx } from "../sound";
import styles from "./ui.module.css";

/*
 * Where the player tells the magician their remainders: brass dials that turn
 * by drag, scroll, arrow keys or typed digits, or plain boxes for players who
 * prefer typing (Settings → number entry). A dial only holds remainders its
 * divisor can leave; asking it for more gets a wink, not an error.
 */

export type EntryStyle = "dials" | "keypad";

type Props = {
  divisors: number[];
  values: number[];
  onChange: (values: number[]) => void;
  /** Enter on any dial. */
  onSubmit?: () => void;
  entry: EntryStyle;
  dark: boolean;
  /** What each dial is called for screen readers: "remainder when divided by 3". */
  label?: (divisor: number) => string;
};

const refusal = (value: number, divisor: number) => {
  const check = checkDial(value, divisor);
  if (check.ok) return "";
  return check.reason === "too-big" ? `Dividing by ${divisor} never leaves more than ${divisor - 1}. Nice try!` : "Remainders are whole numbers from zero up.";
};

export function RemainderEntry({ divisors, values, onChange, onSubmit, entry, dark, label = (d) => `Remainder when divided by ${d}` }: Props) {
  const [note, setNote] = useState("");
  const set = (i: number, value: number) => onChange(values.map((v, j) => (j === i ? value : v)));
  const refuse = (value: number, divisor: number) => {
    setNote(refusal(value, divisor));
    sfx.boing();
  };
  return (
    <div>
      {entry === "dials" ? (
        <div className={styles.dials}>
          {divisors.map((d, i) => (
            <DialControl
              key={d}
              divisor={d}
              value={values[i]}
              dark={dark}
              label={label(d)}
              onSet={(v) => {
                setNote("");
                set(i, v);
              }}
              onRefuse={(v) => refuse(v, d)}
              onSubmit={onSubmit}
            />
          ))}
        </div>
      ) : (
        <div className={styles.fields}>
          {divisors.map((d, i) => (
            <TypedRemainder
              key={d}
              divisor={d}
              value={values[i]}
              label={label(d)}
              onSet={(v) => {
                setNote("");
                set(i, v);
              }}
              onRefuse={(v) => refuse(v, d)}
              onSubmit={onSubmit}
            />
          ))}
        </div>
      )}
      <p className={styles.note} role="status">
        {note}
      </p>
    </div>
  );
}

type ControlProps = { divisor: number; value: number; label: string; onSet: (value: number) => void; onRefuse: (value: number) => void; onSubmit?: () => void };

function DialControl({ divisor, value, label, dark, onSet, onRefuse, onSubmit }: ControlProps & { dark: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });
  const drag = useRef<{ y: number; start: number } | null>(null);
  const [wink, setWink] = useState(false);
  useEffect(() => {
    if (!wink) return;
    const done = setTimeout(() => setWink(false), 450);
    return () => clearTimeout(done);
  }, [wink]);
  const step = (by: number) => {
    onSet((((value + by) % divisor) + divisor) % divisor);
    sfx.tick(divisor);
  };
  const tryValue = (v: number) => {
    if (v >= 0 && v < divisor) {
      onSet(v);
      sfx.tick(divisor);
    } else {
      onRefuse(v);
      setWink(true);
    }
  };

  // The wheel turns the dial instead of scrolling the page, so it needs a listener that may cancel.
  const latest = useRef(step);
  useEffect(() => {
    latest.current = step;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      latest.current(event.deltaY > 0 ? -1 : 1);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <div
      ref={ref}
      className={styles.dial}
      role="spinbutton"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={divisor - 1}
      aria-valuenow={value}
      data-wink={wink ? "" : undefined}
      onKeyDown={(event) => {
        if (event.key === "ArrowUp" || event.key === "ArrowRight") step(1);
        else if (event.key === "ArrowDown" || event.key === "ArrowLeft") step(-1);
        else if (event.key === "Home") tryValue(0);
        else if (event.key === "End") tryValue(divisor - 1);
        else if (event.key === "Enter") onSubmit?.();
        else if (/^[0-9]$/.test(event.key)) {
          // Two-digit dials (11, 13) take a second digit typed straight after the first.
          const now = performance.now();
          const text = divisor > 10 && now - typed.current.at < 900 ? typed.current.text + event.key : event.key;
          typed.current = { text: text.length >= 2 ? "" : text, at: now };
          tryValue(Number(text));
        } else if (event.key === "-") {
          onRefuse(-1);
          setWink(true);
        } else return;
        event.preventDefault();
      }}
      onPointerDown={(event) => {
        if ((event.target as HTMLElement).closest("button")) return;
        drag.current = { y: event.clientY, start: value };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        if (!drag.current) return;
        const steps = Math.round((drag.current.y - event.clientY) / 22);
        const next = (((drag.current.start + steps) % divisor) + divisor) % divisor;
        if (next !== value) {
          onSet(next);
          sfx.tick(divisor);
        }
      }}
      onPointerUp={() => {
        drag.current = null;
      }}
    >
      <svg viewBox="-72 -82 144 184" aria-hidden>
        <Dial inks={inksFor(dark)} x={0} y={0} divisor={divisor} value={value} />
      </svg>
      <span className={styles.dialArrows}>
        <button type="button" className={styles.dialArrow} tabIndex={-1} aria-hidden onClick={() => step(-1)}>
          −
        </button>
        <button type="button" className={styles.dialArrow} tabIndex={-1} aria-hidden onClick={() => step(1)}>
          +
        </button>
      </span>
    </div>
  );
}

function TypedRemainder({ divisor, value, label, onSet, onRefuse, onSubmit }: ControlProps) {
  const [text, setText] = useState(String(value));
  const [bad, setBad] = useState(false);
  return (
    <label className={styles.field}>
      <span>÷ {divisor}</span>
      <input
        className={styles.input}
        inputMode="numeric"
        value={text}
        aria-label={label}
        aria-invalid={bad}
        onChange={(event) => {
          const raw = event.target.value.replace(/[^0-9-]/g, "").slice(0, 3);
          setText(raw);
          if (raw === "" || raw === "-") return;
          const v = Number(raw);
          const ok = v >= 0 && v < divisor;
          setBad(!ok);
          if (ok) onSet(v);
          else onRefuse(v);
        }}
        onFocus={(event) => event.target.select()}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !bad) onSubmit?.();
        }}
      />
    </label>
  );
}
