"use client";

import { Courier_Prime, VT323 } from "next/font/google";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePlayScreen } from "@/components/kit/shell-context";
import { recordSeventies } from "@/lib/mugwump-co/awards";
import { updateProgress } from "@/lib/mugwump-co/progress";
import { bootTerminal, timeOut, typeLine, type TerminalProgram, type TerminalStep } from "@/lib/mugwump-co/terminal";
import type { HuntSound } from "./sound";
import panel from "./panel.module.css";
import styles from "./Seventies.module.css";

const crt = VT323({ weight: "400", subsets: ["latin"] });
const teletype = Courier_Prime({ weight: "400", subsets: ["latin"] });

/*
 * The 1970s mode: the three programs behind the game, each on a terminal of
 * its own, played turn for turn with every quirk (see lib/mugwump-co/
 * terminal.ts). Mugwump types on a roll of teletype paper, Hurkle glows on a
 * green screen, and Snark sits on the small white screen of a 1977 home
 * computer. Nothing in the programs lets you out; Esc does, here.
 */

type Terminal = { program: TerminalProgram; name: string; year: string; machine: string; blurb: string };

const TERMINALS: Terminal[] = [
  { program: "mugwump", name: "Mugwump", year: "1973", machine: "on a teletype", blurb: "Four hidden, ten turns, distances cut short. It never stops: four more hide at once." },
  { program: "hurkle", name: "Hurkle", year: "1970s", machine: "on a green screen", blurb: "One hurkle, five guesses, a direction after each." },
  { program: "snark", name: "Snark", year: "1977", machine: "on a small home computer", blurb: "A point and a radius: inside, outside or on. No limit on guesses." },
];

export function Seventies({ sound, onBack }: { sound: HuntSound; onBack: () => void }) {
  const [program, setProgram] = useState<TerminalProgram | null>(null);
  if (program) return <TerminalScreen program={program} sound={sound} onBack={() => setProgram(null)} />;
  return (
    <section className={`${panel.panel} ${panel.wide}`} aria-labelledby="mc-seventies">
      <button type="button" className={`${panel.quiet} ${panel.back}`} onClick={onBack}>
        ← Game menu
      </button>
      <h2 id="mc-seventies" className={panel.title}>
        1970s mode
      </h2>
      <p className={panel.lede}>The three programs this game grew from, each on a terminal of its own, turn for turn and quirk for quirk. Every line on the screens is new; what they do is theirs.</p>
      <ul className={styles.cards}>
        {TERMINALS.map((t, i) => (
          <li key={t.program}>
            <button type="button" className={styles.card} data-program={t.program} onClick={() => setProgram(t.program)} data-autofocus={i === 0 ? true : undefined}>
              <span className={`${styles.badge} ${t.program === "mugwump" ? teletype.className : crt.className}`} aria-hidden="true">
                {t.name.toUpperCase()}
              </span>
              <span className={styles.name}>
                {t.name}, {t.year}
              </span>
              <span className={styles.machine}>{t.machine}</span>
              <span className={styles.blurb}>{t.blurb}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TerminalScreen({ program, sound, onBack }: { program: TerminalProgram; sound: HuntSound; onBack: () => void }) {
  const [step, setStep] = useState<TerminalStep>(() => bootTerminal(program, `${Date.now()}`));
  const [lines, setLines] = useState<string[]>(() => step.lines);
  const [input, setInput] = useState("");
  const [paused, setPaused] = useState(false);
  const [started, setStarted] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const terminal = TERMINALS.find((t) => t.program === program)!;

  const apply = useCallback(
    (next: TerminalStep, echo: string | null) => {
      setStep(next);
      setLines((before) => {
        const typed = echo === null ? before : [...before, `${step.state.waiting.prompt}${echo}`];
        return next.clear ? next.lines : [...typed, ...next.lines];
      });
      for (const event of next.events) {
        if (event.kind === "found") updateProgress((p) => recordSeventies(p, program, { turn: event.turn, fresh: event.fresh }));
      }
    },
    [program, step.state.waiting.prompt],
  );

  const reload = useCallback(() => {
    const fresh = bootTerminal(program, `${Date.now()}`);
    setStep(fresh);
    setLines(fresh.lines);
    setInput("");
    setStarted(false);
    setPaused(false);
  }, [program]);

  // A timed question (the snark's) answers itself with nothing when its seconds run out.
  const timeout = step.state.waiting.timeout;
  useEffect(() => {
    if (!timeout || paused) return;
    const id = window.setTimeout(() => apply(timeOut(step.state), ""), timeout * 1000);
    return () => window.clearTimeout(id);
  }, [timeout, paused, step, apply]);

  useEffect(() => {
    screenRef.current?.scrollTo({ top: screenRef.current.scrollHeight });
  }, [lines]);

  useEffect(() => {
    if (!paused) inputRef.current?.focus({ preventScroll: true });
  }, [paused, step]);

  usePlayScreen({
    screen: "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [{ label: "Load the program again", onSelect: reload, startsOver: true }],
    losesProgress: started,
    roundName: `this ${terminal.name} run`,
    onMenu: onBack,
  });

  const submit = (raw: string) => {
    // These terminals type in capitals only, as the machines of the day mostly did.
    const typed = raw.toUpperCase();
    setInput("");
    setStarted(true);
    sound.play("key");
    apply(typeLine(step.state, typed), typed);
  };

  const keyOnly = step.state.waiting.input === "key";
  const font = program === "mugwump" ? teletype.className : crt.className;

  return (
    <div className={styles.wrap} data-program={program}>
      <div className={styles.head}>
        <button type="button" className={styles.back} onClick={onBack}>
          ← The three terminals
        </button>
        <p className={styles.note}>
          {terminal.name}, {terminal.year}, {terminal.machine}. Type at the prompt and press Enter{keyOnly ? " (this question takes one key)" : ""}. The program never ends a hunt by itself: press Esc to stop.
        </p>
      </div>
      <div className={`${styles.screen} ${font}`} onClick={() => inputRef.current?.focus()}>
        <div ref={screenRef} className={styles.scroll} aria-live="polite">
          {lines.map((line, i) => (
            <div key={i} className={styles.row}>
              {line || " "}
            </div>
          ))}
          <label className={styles.prompt}>
            {step.state.waiting.prompt}
            <input
              ref={inputRef}
              className={styles.input}
              value={input}
              maxLength={keyOnly ? 1 : 24}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="characters"
              style={{ width: `${Math.max(0.4, input.length + 0.4)}ch` }}
              aria-label={step.state.waiting.prompt.trim() || "Press Enter"}
              onChange={(event) => {
                const value = event.target.value;
                if (keyOnly && value) submit(value);
                else setInput(value);
              }}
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
              {program === "mugwump" ? "" : "█"}
            </span>
          </label>
        </div>
      </div>
    </div>
  );
}
