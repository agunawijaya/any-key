"use client";

import { Courier_Prime } from "next/font/google";
import { useEffect, useRef, useState } from "react";
import { usePlayScreen, useShell } from "@/components/kit/shell-context";
import { answer1978, Original1978, THINKING_LOOP, type Happening } from "@/lib/great-remainder/original";
import { afterOriginalRound, updateProgress } from "@/lib/great-remainder/progress";
import { sfx } from "./sound";
import styles from "./Teletype1978.module.css";

const courier = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"] });

/*
 * 1978 mode: the original program's rules, turn for turn and quirk for
 * quirk, typed out on a teletype's paper roll. Every word is new. Beside the
 * roll, a card says what BASIC keeps quiet about: the empty counting loop,
 * the sum and the 105s it takes away.
 */

/** How long the 1500-turn loop is played as. A guess: see NOTES.md. */
const THINKING_SECONDS = 1.5;

function linesFor(h: Happening): string[] {
  switch (h.kind) {
    case "title":
      return ["THE BOOMERANG PUZZLE", "(THE 1978 RULES, AS THEY WERE)", ""];
    case "invite":
      return ["", "THINK OF A WHOLE NUMBER FROM 1 TO 100."];
    case "ask":
      return [`WHAT IS LEFT OVER WHEN YOU DIVIDE IT BY ${h.divisor}`];
    case "redo":
      return ["?NOT A NUMBER. TYPE IT AGAIN."];
    case "thinking":
      return ["", "HOLD ON, I AM THINKING..."];
    case "answer":
      return ["", `I SAY YOUR NUMBER WAS ${basicNumber(h.value)}. AM I RIGHT`];
    case "confused":
      return [`'${h.reply}'? I ONLY KNOW TWO WORDS: 'YES' AND 'NO'.`];
    case "delighted":
      return ["TA-DA! NOT BAD FOR A BOX OF WIRES."];
    case "blamed":
      return ["THEN YOUR SUMS MUST BE WRONG. CHECK THEM."];
    case "again":
      return ["", "ONCE MORE."];
  }
}

/** Numbers as a 1978 BASIC printed them: at most six significant digits. */
const basicNumber = (n: number) => String(Number(n.toPrecision(6)));

/**
 * Where the next reply is typed. After a question BASIC prints "? " on the
 * same line and waits there; after a complaint it waits on a fresh line.
 */
function layout(happenings: Happening[]): { done: string[]; current: string; prompt: string } {
  const lines = happenings.flatMap(linesFor);
  const last = happenings.at(-1);
  if (last && (last.kind === "ask" || last.kind === "answer")) return { done: lines.slice(0, -1), current: lines.at(-1) ?? "", prompt: "? " };
  return { done: lines, current: "", prompt: last?.kind === "confused" || last?.kind === "redo" ? "? " : "" };
}

export function Teletype1978({ onExit }: { onExit: () => void }) {
  const shell = useShell();
  const [{ program, opening }] = useState(() => {
    const fresh = new Original1978();
    return { program: fresh, opening: layout(fresh.take()) };
  });
  const [lines, setLines] = useState<string[]>(opening.done);
  const [current, setCurrent] = useState(opening.current);
  const [prompt, setPrompt] = useState(opening.prompt);
  const [thinking, setThinking] = useState(false);
  const [input, setInput] = useState("");
  const [paused, setPaused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const paperRef = useRef<HTMLDivElement>(null);
  const round = program.current;

  usePlayScreen({
    screen: "play",
    paused,
    onPause: () => setPaused(true),
    onResume: () => setPaused(false),
    items: [],
    onMenu: onExit,
  });

  useEffect(() => {
    paperRef.current?.scrollTo({ top: paperRef.current.scrollHeight });
  }, [lines, thinking]);

  useEffect(() => {
    if (!paused && !thinking) inputRef.current?.focus({ preventScroll: true });
  }, [paused, thinking]);

  function print(happenings: Happening[], echo: string) {
    const typed = [...lines, `${current}${prompt}${echo}`];
    const at = happenings.findIndex((h) => h.kind === "thinking");
    if (at < 0) {
      const next = layout(happenings);
      setLines([...typed, ...next.done]);
      setCurrent(next.current);
      setPrompt(next.prompt);
      return;
    }
    // Everything after "thinking" waits for the empty loop to finish.
    setLines([...typed, ...happenings.slice(0, at + 1).flatMap(linesFor)]);
    setCurrent("");
    setPrompt("");
    setThinking(true);
    const rest = happenings.slice(at + 1);
    window.setTimeout(() => {
      const next = layout(rest);
      setThinking(false);
      setLines((now) => [...now, ...next.done]);
      setCurrent(next.current);
      setPrompt(next.prompt);
      const answer = rest.find((h): h is Extract<Happening, { kind: "answer" }> => h.kind === "answer");
      if (answer) updateProgress((p) => afterOriginalRound(p, answer.value));
    }, THINKING_SECONDS * 1000);
  }

  function submit() {
    if (thinking) return;
    const raw = input;
    setInput("");
    program.submit(raw);
    print(program.take(), raw);
  }

  const shown = round && program.phase === "confirm" ? round : program.rounds.at(-1);
  const sum = shown ? 70 * shown.remainders[0] + 21 * shown.remainders[1] + 15 * shown.remainders[2] : null;

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <button type="button" className={styles.back} onClick={shell.toMenu}>
          ← Game menu
        </button>
        <p className={styles.note}>
          The 1978 program&rsquo;s rules, step for step: its range, its sums, its blind spots and its manners. Every word on the roll is new. Like the original, it never stops by itself; press Esc to
          leave.
        </p>
      </div>

      <div className={styles.machine}>
        <div className={`${styles.paper} ${courier.className}`} ref={paperRef} onClick={() => inputRef.current?.focus()}>
          <div className={styles.roll} aria-live="polite">
            {lines.map((line, i) => (
              <div key={i} className={styles.line}>
                {line || " "}
              </div>
            ))}
            {thinking ? (
              <div className={styles.line} aria-label="Thinking">
                <span className={styles.dots}>. . .</span>
              </div>
            ) : (
              <label className={styles.typing}>
                {current}
                {prompt}
                <input
                  ref={inputRef}
                  className={styles.input}
                  value={input}
                  maxLength={20}
                  spellCheck={false}
                  autoComplete="off"
                  autoCapitalize="off"
                  style={{ width: `${Math.max(1, input.length + 1)}ch` }}
                  aria-label={program.phase === "confirm" ? "Am I right? Type YES or NO" : `Remainder when divided by ${program.divisor}`}
                  onChange={(event) => {
                    setInput(event.target.value);
                    sfx.key();
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      submit();
                    } else if (event.key === "Escape") {
                      // The one way out the 1978 program never had.
                      event.preventDefault();
                      setPaused(true);
                    }
                  }}
                />
                <span className={styles.cursor} aria-hidden>
                  █
                </span>
              </label>
            )}
          </div>
        </div>
        <div className={styles.platen} aria-hidden />
      </div>

      <aside className={styles.backstage} aria-label="What BASIC doesn't show">
        <h2>What BASIC doesn&rsquo;t show</h2>
        {thinking ? (
          <p>Right now it is counting from 1 to {THINKING_LOOP.toLocaleString("en")} and doing nothing else. The answer is already worked out; the pause is pure showmanship.</p>
        ) : shown && sum !== null ? (
          <>
            <p>
              70 × {shown.remainders[0]} + 21 × {shown.remainders[1]} + 15 × {shown.remainders[2]} = {basicNumber(sum)}
              {shown.subtractions ? `, then 105 taken away ${shown.subtractions} ${shown.subtractions === 1 ? "time" : "times"}` : ", and nothing taken away"} →{" "}
              {basicNumber(answer1978(shown.remainders[0], shown.remainders[1], shown.remainders[2]).value)}.
            </p>
            {shown.impossible && <p>Some of those remainders could never come from dividing. BASIC took them anyway.</p>}
            {shown.answer === 105 && <p>Exactly 105: the program only takes 105 away while the total is more than 105, so this one slips through.</p>}
            {shown.answer < 0 && <p>A negative total is never touched, so the &ldquo;number&rdquo; comes out below zero.</p>}
          </>
        ) : (
          <p>Type a remainder and press Return. Anything that looks like a number is accepted, sensible or not.</p>
        )}
        <p className={styles.facts}>Range 1 to 100 (though 0 to 104 works) · only YES and NO in capitals · no way out but Esc</p>
      </aside>
    </div>
  );
}
