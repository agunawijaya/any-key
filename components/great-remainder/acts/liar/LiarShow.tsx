"use client";

import { useState } from "react";
import { remaindersOf } from "@/lib/great-remainder/arithmetic";
import { CORRECTING, readGears, type Reading } from "@/lib/great-remainder/liar";
import { GearMachine } from "../../art/GearMachine";
import { POSES } from "../../art/magician/rig";
import { Card, CardFan } from "../../art/Props";
import styles from "../../GreatRemainder.module.css";
import { useAdvanceKey } from "../../hooks";
import { sfx } from "../../sound";
import { useAfter, useMoment } from "../../theatre/motion";
import { Theatre } from "../../theatre/Theatre";
import { Line, Patter } from "../../ui/Patter";
import { RemainderEntry } from "../../ui/RemainderEntry";
import { Scene } from "../../ui/Scene";
import type { ActContext } from "../types";

/*
 * Act seven, the Show: the finale. Five volunteers each hold a gear (by 3,
 * 5, 7, 11 and 13) and one of them may lie. The machine whirrs; then every
 * gear stops dead, the gear that was lied to glows red, the magician spins
 * round and points into the house, and the crowd gasps.
 */

type Phase = "invite" | "dials" | "think" | "verdict" | "cheer" | "puzzled";

export const LIAR_MACHINE = { x: 690, y: 560, scale: 0.48 };
const MAGICIAN = { x: 1330, y: 690, scale: 0.68 };

export function LiarShow({ ctx }: { ctx: ActContext }) {
  const [phase, setPhase] = useState<Phase>("invite");
  const [values, setValues] = useState(() => CORRECTING.map(() => 0));
  const reading = readGears(values, CORRECTING);
  const number = reading.kind === "honest" || reading.kind === "caught" ? reading.number : null;
  const liarCycle = reading.kind === "caught" ? CORRECTING[reading.gear] : null;
  const thinkFor = ctx.settings.pacing === "brisk" ? 1 : 2.4;
  const moment = useMoment(phase, ctx.running);
  const name = ctx.magician.label;

  const enter = (to: Phase) => {
    setPhase(to);
    if (to === "think") sfx.drumRoll(thinkFor);
    if (to === "verdict") {
      sfx.cymbal();
      if (reading.kind === "caught") sfx.gasp();
      ctx.share({ number: number ?? undefined, liar: reading.kind === "caught" ? reading.gear : null });
      ctx.showSeen();
    }
    if (to === "cheer") sfx.applause();
  };

  useAfter(phase === "think" ? phase : null, thinkFor, () => enter("verdict"));

  const next: Record<Phase, (() => void) | null> = {
    invite: () => enter("dials"),
    dials: () => enter("think"),
    think: () => enter("verdict"),
    verdict: null,
    cheer: () => ctx.go("reveal"),
    puzzled: () => enter("dials"),
  };
  useAdvanceKey(next[phase]);

  const after = phase === "verdict" || phase === "cheer" || phase === "puzzled";
  const caught = after && reading.kind === "caught";
  const turns = phase === "think" ? moment * 9 : after && number !== null ? number : 0;
  const claims = phase === "invite" ? undefined : Object.fromEntries(CORRECTING.map((m, i) => [m, values[i]]));
  const pose = { invite: POSES.welcome, dials: POSES.present, think: POSES.concentrate, verdict: caught ? POSES.accuse : POSES.catchCard, cheer: POSES.bow, puzzled: POSES.welcome }[phase];

  const theatre = (
    <Theatre
      dark={ctx.dark}
      variant={ctx.magician}
      pose={pose}
      at={MAGICIAN}
      mirror={caught}
      focus={caught ? { x: 1100, y: 560 } : { x: 900, y: 560 }}
      spotRadius={caught ? 640 : 560}
      running={ctx.running}
      label={caught ? `Every gear has stopped. The ${liarCycle}-gear glows red, and ${name} points into the audience.` : `${name} beside the gear machine with its two spare gears.`}
      ribbon={
        phase === "verdict" ? (caught ? "CAUGHT YOU!" : number !== null ? `YOUR NUMBER WAS ${number}!` : "A TANGLE OF FIBS") : phase === "think" ? "THE GEARS ARE LISTENING" : "ONE OF YOU MAY LIE"
      }
      billing="Act seven · The Liar's Gear · the grand finale"
      upstage={(inks) => <GearMachine inks={inks} {...LIAR_MACHINE} turns={turns} cutaway={1} spares={2} claims={claims} glowing={caught ? liarCycle : null} />}
      inLeft={phase === "invite" || phase === "dials" ? (inks) => <CardFan inks={inks} /> : undefined}
      raisedLeft={
        after && !caught && number !== null
          ? (inks) => (
              <g transform="scale(1.3)">
                <Card inks={inks} face number={String(number)} tilt={8} />
              </g>
            )
          : undefined
      }
    />
  );

  return (
    <Scene theatre={theatre} label="The Show">
      {ctx.header}
      <p className={styles.kicker}>Act seven · The Show</p>
      <h2 className={styles.heading}>The Liar&rsquo;s Gear</h2>
      <Patter speaker={name}>{patter(phase, reading, values)}</Patter>

      {phase === "dials" && (
        <RemainderEntry
          divisors={[...CORRECTING]}
          values={values}
          onChange={setValues}
          onSubmit={() => enter("think")}
          entry={ctx.settings.entry}
          dark={ctx.dark}
          label={(d) => `Volunteer with the ${d}-gear: remainder when divided by ${d}`}
        />
      )}

      <div className={styles.actions}>
        {phase === "invite" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("dials")}>
            I&rsquo;ve got a number <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "dials" && (
          <button type="button" className={styles.button} data-primary onClick={() => enter("think")}>
            The volunteers are ready <span className={styles.keyHint}>Enter</span>
          </button>
        )}
        {phase === "think" && (
          <button type="button" className={styles.button} onClick={() => enter("verdict")}>
            Skip the flourish <span className={styles.keyHint}>Space</span>
          </button>
        )}
        {phase === "verdict" && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => enter("cheer")} autoFocus>
              {reading.kind === "muddle" ? "Fair enough" : "Spot on!"}
            </button>
            {reading.kind !== "muddle" && (
              <button type="button" className={styles.button} onClick={() => enter("puzzled")}>
                Not quite&hellip;
              </button>
            )}
          </>
        )}
        {(phase === "cheer" || phase === "puzzled") && (
          <>
            <button type="button" className={styles.button} data-primary onClick={() => ctx.go("reveal")} autoFocus>
              How did you know? <span className={styles.keyHint}>{phase === "cheer" ? "Space" : ""}</span>
            </button>
            <button type="button" className={styles.button} onClick={() => enter(phase === "puzzled" ? "dials" : "invite")}>
              {phase === "puzzled" ? "Set the dials again" : "Once more"}
            </button>
          </>
        )}
      </div>
    </Scene>
  );
}

function patter(phase: Phase, reading: Reading, values: number[]) {
  switch (phase) {
    case "invite":
      return (
        <>
          <Line>For my finale I need five volunteers. Each of you takes a gear: by 3, by 5, by 7, by 11 and by 13.</Line>
          <Line>Think of a number from 1 to 104. And here is the twist: one of you may lie to me.</Line>
        </>
      );
    case "dials":
      return (
        <>
          <Line>Set every dial to your number&rsquo;s remainder. Then, if you dare, change one of them. Just one. A little fib.</Line>
          <Line aside>Or tell the whole truth. I&rsquo;ll know that too.</Line>
        </>
      );
    case "think":
      return <Line>Silence! The gears are listening for a fib&hellip;</Line>;
    case "verdict":
      if (reading.kind === "caught") {
        const m = CORRECTING[reading.gear];
        const truth = remaindersOf(reading.number, [m])[0];
        return (
          <>
            <Line>
              Caught you! The volunteer with the {m}-gear said {values[reading.gear]}, but your number leaves {truth}.
            </Line>
            <Line>Your number is {reading.number}. Am I right?</Line>
          </>
        );
      }
      if (reading.kind === "honest") return <Line>Not one fib in the house! Your number is {reading.number}. Am I right?</Line>;
      return (
        <>
          <Line>Two fibs?! The gears are in a tangle. That&rsquo;s against the rules: one lie, and only one.</Line>
        </>
      );
    case "cheer":
      return (
        <>
          <Line>And that is the Liar&rsquo;s Gear! Two spare gears, and no fib gets past them.</Line>
          <Line>Shall I show you how the spare gears do it?</Line>
        </>
      );
    case "puzzled":
      return (
        <>
          <Line>Then more than one dial fibbed, or a remainder slipped. The rule is one lie only, and with that the gears never miss.</Line>
        </>
      );
  }
}
