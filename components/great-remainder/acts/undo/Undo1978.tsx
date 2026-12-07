"use client";

import { useEffect, useRef, useState } from "react";
import { afterStorm, updateProgress } from "@/lib/great-remainder/progress";
import { CHAIN_1978 } from "@/lib/great-remainder/undo";
import { basicPrint, UndoMachine1978, type Happening1978 } from "@/lib/great-remainder/undo-1978";
import { POSES } from "../../art/magician/rig";
import { boltTip, BOLT_ROWS, TeacupOnStool, TypedBolt } from "../../art/Storm1978";
import { UndoMachine } from "../../art/UndoMachine";
import styles from "../../GreatRemainder.module.css";
import { sfx } from "../../sound";
import { clamp01, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import undoStyles from "./undo.module.css";

/*
 * The Undo Machine, 1978 version: the 1978 program's rules typed out on a
 * strip of printer paper, every quirk kept and every word new. The host
 * character the 1978 program wore is gone; the machine speaks for itself,
 * politely. Tell it it was wrong twice and a bolt of typed lightning strikes
 * the teacup on the stool, which minds rather less than you'd think.
 */

const MACHINE = { x: 840, y: 606, scale: 0.78 };
const CUP = { x: 1330, y: 780 };

function linesFor(h: Happening1978): string[] {
  switch (h.kind) {
    case "title":
      return ["THE UNDO MACHINE", "(THE 1978 RULES, AS THEY WERE)", ""];
    case "ready":
      return ["READY FOR A LITTLE TEST OF MY POWERS"];
    case "shrugged":
      return ["NO MATTER. WE SHALL BEGIN ANYWAY."];
    case "instructions":
      return ["", "TAKE A NUMBER. ADD 3, THEN DIVIDE BY 5.", "MULTIPLY BY 8. DIVIDE BY 5 ONCE MORE,", "AND ADD AS MUCH AGAIN. TAKE AWAY 1."];
    case "ask-result":
      return ["WHAT HAVE YOU GOT NOW"];
    case "redo":
      return ["?NOT A NUMBER. TYPE IT AGAIN."];
    case "guess":
      return [`I SAY YOU STARTED WITH ${basicPrint(h.value)}. RIGHT`];
    case "missing-line":
      return ["", `*** LINE ${h.from} SENDS ME TO LINE ${h.to},`, `*** AND THERE IS NO LINE ${h.to}.`, `*** STOPPED AT LINE ${h.from}.`];
    case "ask-start":
      return ["THEN WHAT DID YOU START WITH"];
    case "working": {
      const [f, g, hh, i, j] = h.values.map(basicPrint);
      return ["", "VERY WELL. WATCH:", `${basicPrint(h.start)} AND 3 MAKE ${f}. DIVIDED BY 5, ${g}.`, `TIMES 8, ${hh}. DIVIDED BY 5 WITH 5 ADDED, ${i}.`, `TAKE AWAY 1 AND THERE IS ${j}.`];
    }
    case "believe":
      return ["CONVINCED NOW"];
    case "lightning":
      return ["", "THEN A LITTLE WEATHER, IF YOU PLEASE.", "", ...BOLT_ROWS.map((row) => `${" ".repeat(row.indent)}${row.text}`), ""];
    case "parting":
      return ["THERE. THE TEACUP HAS SEEN WORSE."];
    case "stopped":
      return ["", "END OF PROGRAM."];
  }
}

const asks = (h: Happening1978 | undefined) => !!h && ["ready", "ask-result", "guess", "ask-start", "believe"].includes(h.kind);

function layout(happenings: Happening1978[]) {
  const lines = happenings.flatMap(linesFor);
  const last = happenings.at(-1);
  if (asks(last)) return { done: lines.slice(0, -1), current: lines.at(-1) ?? "", prompt: "? " };
  return { done: lines, current: "", prompt: last?.kind === "redo" ? "? " : "" };
}

export function Undo1978({ ctx, onLeave }: { ctx: ActContext; onLeave: () => void }) {
  // One initialiser for both, so the opening lines are read from the very machine that is kept.
  const [{ machine, opening }, setSession] = useState(() => {
    const fresh = new UndoMachine1978();
    return { machine: fresh, opening: layout(fresh.take()) };
  });
  const [lines, setLines] = useState<string[]>(opening.done);
  const [current, setCurrent] = useState(opening.current);
  const [prompt, setPrompt] = useState(opening.prompt);
  const [input, setInput] = useState("");
  const [beat, setBeat] = useState<{ kind: "idle" | "guess" | "storm"; key: number }>({ kind: "idle", key: 0 });
  const moment = useMoment(beat.key, ctx.running);
  const inputRef = useRef<HTMLInputElement>(null);
  const rollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    rollRef.current?.scrollTo({ top: rollRef.current.scrollHeight });
  }, [lines]);

  function submit() {
    const raw = input;
    setInput("");
    machine.submit(raw);
    const said = machine.take();
    const next = layout(said);
    setLines([...lines, `${current}${prompt}${raw}`, ...next.done]);
    setCurrent(next.current);
    setPrompt(next.prompt);
    if (said.some((h) => h.kind === "guess")) {
      setBeat((b) => ({ kind: "guess", key: b.key + 1 }));
      sfx.gurgle(1.4);
    }
    if (said.some((h) => h.kind === "lightning")) {
      setBeat((b) => ({ kind: "storm", key: b.key + 1 }));
      window.setTimeout(() => sfx.zap(), 700);
      updateProgress(afterStorm);
    }
    if (said.some((h) => h.kind === "missing-line")) sfx.boing();
  }

  function runAgain() {
    const fresh = new UndoMachine1978();
    const next = layout(fresh.take());
    setSession({ machine: fresh, opening: next });
    setLines([...lines, "", "RUN", ...next.done]);
    setCurrent(next.current);
    setPrompt(next.prompt);
    setBeat((b) => ({ kind: "idle", key: b.key + 1 }));
    inputRef.current?.focus();
  }

  const stopped = machine.phase === "stopped";
  const storm = beat.kind === "storm";
  const typed = storm ? clamp01(moment / 0.7) : 0;
  const struck = storm ? clamp01((moment - 0.7) / 1.6) : 0;
  const tip = boltTip();
  const backward = beat.kind === "guess" || storm;

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={POSES.welcome}
      magician={false}
      focus={{ x: 1000, y: 600 }}
      spotRadius={560}
      running={ctx.running}
      label={storm ? "Lightning typed out of the letter X strikes a teacup on a stool, which puffs out a small sooty cloud." : "The Undo Machine, running by the 1978 rules, and a teacup on a stool."}
      ribbon={storm ? "A LITTLE WEATHER" : "THE 1978 RULES"}
      billing="Act three · The Undo Machine · as it ran in 1978"
      upstage={(inks, time) => (
        <UndoMachine
          inks={inks}
          {...MACHINE}
          chain={CHAIN_1978}
          values={CHAIN_1978.map(() => "?").concat("?")}
          run={backward ? { direction: "backward", at: clamp01((beat.kind === "guess" ? moment : 9) / 1.6) * 6 } : { direction: "forward", at: 0 }}
          lever={backward ? 1 : 0}
          time={time}
        />
      )}
      props={(inks, time) => (
        <g transform={`translate(${CUP.x} ${CUP.y})`}>
          <TeacupOnStool inks={inks} struck={struck} time={time} />
        </g>
      )}
      air={(inks) => (storm && moment < 3.2 ? <TypedBolt inks={inks} x={CUP.x - tip.x} y={CUP.y - 34 - tip.y} typed={typed} flash={struck > 0 ? 1 - struck : 0} /> : null)}
    />
  );

  return (
    <Scene theatre={theatre} label="The 1978 version">
      {ctx.header}
      <p className={styles.kicker}>Act three · 1978 version</p>
      <h2 className={styles.heading}>The Undo Machine, 1978</h2>
      <p className={styles.small}>The 1978 program&rsquo;s rules, step for step, in new words. Only YES in capitals counts as yes. Type at the prompt and press Return.</p>

      <div className={undoStyles.roll} ref={rollRef} onClick={() => inputRef.current?.focus()} aria-live="polite">
        {lines.map((line, i) => (
          <div key={i} className={line.startsWith("***") ? undoStyles.error : line.trim().startsWith("X") || line.trim() === "*" ? undoStyles.bolt : undefined}>
            {line || " "}
          </div>
        ))}
        {!stopped && (
          <label className={undoStyles.typing}>
            {current}
            {prompt}
            <input
              ref={inputRef}
              className={undoStyles.input}
              value={input}
              maxLength={16}
              spellCheck={false}
              autoComplete="off"
              autoCapitalize="off"
              autoFocus
              style={{ width: `${Math.max(2, input.length + 1)}ch` }}
              aria-label={current || "Your reply"}
              onChange={(event) => {
                setInput(event.target.value);
                sfx.key();
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  submit();
                }
              }}
            />
            <span className={undoStyles.cursor} aria-hidden>
              █
            </span>
          </label>
        )}
      </div>

      <p className={styles.small}>
        {beat.kind === "guess"
          ? "Behind the scenes it worked (your number + 1 − 5) × 5 ÷ 8 × 5 − 3, in the single-precision arithmetic of the day, and printed six figures."
          : machine.phase === "believe"
            ? "Notice it never checks the end of that chain against the number you first gave it."
            : stopped && storm
              ? "Told it was wrong twice, the 1978 program typed out a bolt of X's and a parting threat. Ours keeps the bolt and aims it at the teacup."
              : stopped && lines.at(-4)?.includes("NO LINE 500")
                ? "True to the 1978 listing: a YES sends it to line 500, which was never written, so it stops right there."
                : "The 1978 instructions were just as unclear about what to add after the second division; the program adds 5."}
      </p>

      <div className={styles.actions}>
        {stopped && (
          <button type="button" className={styles.button} data-primary onClick={runAgain} autoFocus>
            Run it again
          </button>
        )}
        <button type="button" className={styles.button} onClick={onLeave}>
          Back to tonight&rsquo;s show
        </button>
      </div>
    </Scene>
  );
}
