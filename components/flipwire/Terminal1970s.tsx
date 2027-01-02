"use client";

import { VT323 } from "next/font/google";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { recordTerminal } from "@/lib/flipwire/awards";
import { updateProgress } from "@/lib/flipwire/progress";
import { Desk1970s, PROMPTS } from "./terminal";
import styles from "./Terminal1970s.module.css";

const vt = VT323({ weight: "400", subsets: ["latin"] });

/*
 * 1970s mode: the original program's rules on a green screen, press for
 * press and quirk for quirk. Every word on the screen is new.
 */

export function Terminal1970s({ onMenu }: { onMenu: () => void }) {
  const shell = useShell();
  const [desk] = useState(() => new Desk1970s());
  const [, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);
  const [input, setInput] = useState("");
  const [paused, setPaused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    screenRef.current?.scrollTo({ top: screenRef.current.scrollHeight });
  });

  useEffect(() => {
    if (!paused) inputRef.current?.focus({ preventScroll: true });
  }, [paused, desk.mode]);

  usePlayScreen({
    screen: "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [
      {
        label: "Start a new 1970s line",
        onSelect: () => {
          desk.restart();
          setPaused(false);
          refresh();
        },
        startsOver: true,
      },
    ],
    losesProgress: desk.started,
    roundName: "this 1970s line",
    onMenu,
  });

  const submit = (raw: string) => {
    setInput("");
    const event = desk.submit(raw);
    if (event.solved) updateProgress((p) => recordTerminal(p, { solved: true, praised: event.solved!.praised, subscript: false }));
    if (event.subscript) updateProgress((p) => recordTerminal(p, { solved: false, praised: false, subscript: true }));
    refresh();
  };

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <button type="button" className={styles.back} onClick={shell.toMenu}>
          ← Game menu
        </button>
        <p className={styles.note}>
          The 1978 program&rsquo;s rules, formulas and quirks, press for press: the slot it never prints, the second wiring on a repeat, the count a reset can&rsquo;t clear.
          Every word on the screen is new.
        </p>
      </div>
      <div className={`${styles.crt} ${vt.className}`} onClick={() => inputRef.current?.focus()}>
        <div ref={screenRef} className={styles.screen} aria-live="polite">
          {desk.lines.map((line, i) => (
            <div key={i} className={styles.line}>
              {line || " "}
            </div>
          ))}
          <label className={styles.prompt}>
            {PROMPTS[desk.mode]}
            <input
              ref={inputRef}
              className={styles.input}
              value={input}
              maxLength={12}
              spellCheck={false}
              autoComplete="off"
              style={{ width: `${Math.max(0.2, input.length)}ch` }}
              aria-label={PROMPTS[desk.mode].trim()}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  submit(input);
                } else if (event.key === "Escape") {
                  event.preventDefault();
                  setPaused(true);
                }
              }}
            />
            <span className={styles.cursor} aria-hidden="true">
              _
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}
