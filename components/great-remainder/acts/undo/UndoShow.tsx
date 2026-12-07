"use client";

import { useState } from "react";
import { CHAIN_1978, isWhole, label, readFraction, runChain, show, undo, type Fraction } from "@/lib/great-remainder/undo";
import { POSES } from "../../art/magician/rig";
import { NumberTitle, ShowTitle } from "../../art/Stage";
import { UndoMachine } from "../../art/UndoMachine";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { clamp01, ease, useAfter, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import ui from "../../ui/ui.module.css";
import { Line, Patter } from "../../ui/Patter";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";
import { Undo1978 } from "./Undo1978";
import undoStyles from "./undo.module.css";

/*
 * Act three, the Show. The player takes a whole number through the 1978
 * chain of six sums, privately, and says only what they end with. The
 * magician throws the lever: the liquid runs uphill through the machine,
 * every valve turns over to the sum that undoes it, and the starting number
 * bobs up out of the funnel.
 */

type Phase = "invite" | "chain" | "result" | "think" | "backward" | "ask" | "cheer" | "recount" | "odd";

export const UNDO_STAGE = { x: 880, y: 606, scale: 0.82 };
const MAGICIAN = { x: 1386, y: 690, scale: 0.72 };
const UNKNOWN = Array.from({ length: CHAIN_1978.length + 1 }, () => "?");

const RIBBONS: Record<Phase, string> = {
  invite: "THINK OF A WHOLE NUMBER",
  chain: "SIX SUMS, IN ORDER",
  result: "WHAT HAVE YOU GOT?",
  think: "THROW THE LEVER!",
  backward: "RUNNING IT BACKWARDS",
  ask: "RUNNING IT BACKWARDS",
  cheer: "UNDONE!",
  recount: "CHECK THE SUMS",
  odd: "A SUM SLIPPED",
};

export function UndoShow({ ctx }: { ctx: ActContext }) {
  const [mode, setMode] = useState<"show" | "1978">("show");
  const [phase, setPhase] = useState<Phase>("invite");
  const [typed, setTyped] = useState("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<Fraction | null>(null);
  const brisk = ctx.settings.pacing === "brisk";
  const forwardFor = brisk ? 2.2 : 3.6;
  const backFor = brisk ? 3 : 5.6;
  const moment = useMoment(phase, ctx.running);
  const start = result ? undo(result, CHAIN_1978) : null;
  const whole = !!start && isWhole(start);
  const values = start ? runChain(start, CHAIN_1978).map(show) : UNKNOWN;
  const name = ctx.magician.label;

  const enter = (to: Phase) => {
    setPhase(to);
    if (to === "chain") sfx.gurgle(forwardFor);
    if (to === "think") sfx.clunk();
    if (to === "backward") {
      sfx.gurgle(backFor);
      CHAIN_1978.forEach((_, k) => sfx.clunk(((k + 0.15) / CHAIN_1978.length) * backFor));
    }
    if (to === "ask" || to === "odd") {
      sfx.cymbal();
      if (to === "ask") sfx.chime();
      if (whole && start) ctx.share({ number: start.n });
      ctx.showSeen();
    }
    if (to === "cheer") sfx.applause();
  };

  const offer = () => {
    const value = readFraction(typed);
    if (!value) {
      setNote("That doesn't look like a number to me. Decimals are fine: 7.2, or 7,2, or even 36/5.");
      sfx.boing();
      return;
    }
    setNote("");
    setResult(value);
    enter("think");
  };

  useAfter(phase === "think" ? phase : null, brisk ? 0.5 : 1, () => enter("backward"));
  useAfter(phase === "backward" ? phase : null, backFor + 0.6, () => enter(whole ? "ask" : "odd"));

  const next: Record<Phase, (() => void) | null> = {
    invite: () => enter("chain"),
    chain: () => enter("result"),
    result: null,
    think: () => enter("backward"),
    backward: () => enter(whole ? "ask" : "odd"),
    ask: null,
    cheer: () => ctx.go("reveal"),
    recount: () => enter("result"),
    odd: () => enter("result"),
  };
  useAdvanceKey(mode === "show" ? next[phase] : null);

  if (mode === "1978") return <Undo1978 ctx={ctx} onLeave={() => setMode("show")} />;

  const run =
    phase === "chain"
      ? { direction: "forward" as const, at: ease(clamp01(moment / forwardFor)) * 6 }
      : phase === "backward"
        ? { direction: "backward" as const, at: clamp01(moment / backFor) * 6 }
        : phase === "ask" || phase === "cheer" || phase === "recount" || phase === "odd"
          ? { direction: "backward" as const, at: 6 }
          : phase === "result" || phase === "think"
            ? { direction: "forward" as const, at: 6 }
            : { direction: "forward" as const, at: 0 };
  const landed = phase === "ask" || phase === "cheer" || phase === "recount" || phase === "odd";
  const lever = phase === "think" ? ease(moment / 0.5) : phase === "backward" || landed ? 1 : 0;
  const pop = landed ? clamp01((phase === "ask" || phase === "odd" ? moment : 9) / 0.9) : 0;
  const pose = { invite: POSES.welcome, chain: POSES.present, result: POSES.concentrate, think: POSES.present, backward: POSES.present, ask: POSES.catchCard, cheer: POSES.bow, recount: POSES.welcome, odd: POSES.welcome }[phase];

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={pose}
      at={MAGICIAN}
      focus={{ x: UNDO_STAGE.x + 40, y: 600 }}
      spotRadius={500}
      running={ctx.running}
      label={landed && start ? `The liquid has run uphill through every valve, and ${show(start)} bobs up out of the funnel.` : `${name} beside the Undo Machine, a board of brass pipes, valves and glass bulbs.`}
      ribbon={phase === "ask" && start ? `YOUR NUMBER WAS ${show(start)}!` : RIBBONS[phase]}
      billing="Act three · The Undo Machine · every sum has an opposite"
      title={(inks) =>
        landed && whole && start ? (
          <>
            <ShowTitle inks={inks} opacity={1 - pop} />
            <NumberTitle inks={inks} text={show(start)} appear={pop} />
          </>
        ) : undefined
      }
      upstage={(inks, time) => (
        <UndoMachine
          inks={inks}
          {...UNDO_STAGE}
          chain={CHAIN_1978}
          values={run.direction === "forward" ? UNKNOWN : values}
          run={run}
          lever={lever}
          time={time}
          popped={landed && start ? { text: show(start), amount: pop } : undefined}
        />
      )}
    />
  );

  return (
    <Scene theatre={theatre} label="The Show">
      {ctx.header}
      <p className={styles.kicker}>Act three · The Show</p>
      <h2 className={styles.heading}>The Undo Machine</h2>
      <Patter speaker={name}>{patter(phase, start, result)}</Patter>

      {(phase === "chain" || phase === "result") && (
        <ol className={undoStyles.chain} aria-label="The six sums">
          <li>Take your number</li>
          {CHAIN_1978.map((step, i) => (
            <li key={i}>
              <span className={undoStyles.op}>{label(step)}</span> {describe(step)}
            </li>
          ))}
        </ol>
      )}

      {phase === "result" && (
        <form
          className={undoStyles.entry}
          onSubmit={(event) => {
            event.preventDefault();
            offer();
          }}
        >
          <label className={undoStyles.field}>
            <span>What did you end with?</span>
            <input
              className={`${ui.input} ${undoStyles.wideInput}`}
              inputMode="decimal"
              autoComplete="off"
              autoFocus
              value={typed}
              aria-invalid={note ? "true" : undefined}
              onChange={(event) => setTyped(event.target.value.slice(0, 12))}
            />
          </label>
          <button type="submit" className={styles.button} data-primary disabled={typed.trim() === ""}>
            That&rsquo;s what I&rsquo;ve got <span className={styles.keyHint}>Enter</span>
          </button>
          <p className={ui.note} role="status">
            {note}
          </p>
        </form>
      )}

      <div className={styles.actions}>
        {phase === "invite" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("chain")}>
            I&rsquo;ve got one <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "chain" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("result")}>
            I&rsquo;ve done the sums <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {(phase === "think" || phase === "backward") && (
          <button type="button" className={styles.button} onClick={() => enter(phase === "think" ? "backward" : whole ? "ask" : "odd")}>
            Skip the flourish <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "ask" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => enter("cheer")} autoFocus>
              Yes, that&rsquo;s it!
            </button>
            <button type="button" className={styles.button} onClick={() => enter("recount")}>
              No&hellip;
            </button>
          </>
        )}
        {phase === "cheer" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => ctx.go("reveal")} autoFocus>
              How did you do that? <span className={styles.keyHint}>Space</span>
            </button>
            <button
              type="button"
              className={styles.button}
              onClick={() => {
                setTyped("");
                setResult(null);
                setPhase("invite");
              }}
            >
              Another number
            </button>
          </>
        )}
        {(phase === "recount" || phase === "odd") && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => enter("result")} autoFocus>
              I&rsquo;ll check my sums <span className={styles.keyHint}>Space</span>
            </button>
            <button type="button" className={styles.button} onClick={() => ctx.go("reveal")}>
              Show me how it works
            </button>
          </>
        )}
      </div>

      {(phase === "invite" || phase === "cheer" || phase === "recount") && (
        <button type="button" className={styles.link} onClick={() => setMode("1978")} style={{ alignSelf: "flex-start" }}>
          Run the 1978 version
        </button>
      )}
    </Scene>
  );
}

function describe(step: (typeof CHAIN_1978)[number]) {
  switch (step.op) {
    case "+":
      return `add ${step.by}`;
    case "-":
      return `take away ${step.by}`;
    case "×":
      return `multiply by ${step.by}`;
    case "÷":
      return `divide by ${step.by}`;
  }
}

function patter(phase: Phase, start: Fraction | null, result: Fraction | null) {
  switch (phase) {
    case "invite":
      return (
        <>
          <Line>Think of a whole number. Any size you like, though between 1 and 100 keeps the sums friendly.</Line>
          <Line>You&rsquo;ll put it through six sums, in private. Paper and a pencil are allowed; so is a calculator. I shan&rsquo;t look.</Line>
        </>
      );
    case "chain":
      return (
        <>
          <Line>Here are the sums, in this order. Watch the machine: your number flows through it, though not even I can see it yet.</Line>
          <Line aside>Most numbers turn into decimals on the way, and that&rsquo;s fine. If you&rsquo;d like every step to stay whole, start with 22, 47, 72 or 97.</Line>
        </>
      );
    case "result":
      return <Line>Done? Then tell me only what you ended with. Decimals are welcome.</Line>;
    case "think":
      return <Line>{result ? `${show(result)}. ` : ""}The lever, please&hellip;</Line>;
    case "backward":
      return <Line>Watch it climb. Every valve turns over to the sum that undoes it, and runs it the other way.</Line>;
    case "ask":
      return <Line>Your number was {start ? show(start) : "…"}! Am I right?</Line>;
    case "cheer":
      return (
        <>
          <Line>A machine that runs uphill! Thank you, thank you.</Line>
          <Line aside>Want to see why it can&rsquo;t miss? The curtain is ready.</Line>
        </>
      );
    case "recount":
      return <Line>Then a sum went astray somewhere. Nobody&rsquo;s fault; there are six of them. Go through them again and tell me what you end with.</Line>;
    case "odd":
      return (
        <>
          <Line>The machine says you started with {start ? show(start) : "…"}. That isn&rsquo;t a whole number, so one of the sums must have slipped.</Line>
          <Line aside>Check each step once more, and give me what you really end with.</Line>
        </>
      );
  }
}
