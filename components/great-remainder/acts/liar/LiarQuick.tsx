"use client";

import { useState } from "react";
import { CORRECTING, type LiarAnswer, type LiarGiven } from "@/lib/great-remainder/liar";
import { GearMachine } from "../../art/GearMachine";
import styles from "../../GreatRemainder.module.css";
import { NumberAnswer } from "../../ui/NumberAnswer";
import reveal from "../boomerang/reveal.module.css";
import type { QuickProps, QuickQuestion } from "../types";
import liar from "./liar.module.css";

/* The Liar's Gear as a Speed Apprentice question: five answers, one perhaps a fib; who, and the true number. */

function Ask({ given, settings, answered, onReply }: QuickProps) {
  const g = given as LiarGiven;
  const [pick, setPick] = useState<number | null | undefined>(undefined);
  const [reply, setReply] = useState("");
  const send = () => pick !== undefined && reply !== "" && onReply({ liar: pick, number: Number(reply) });
  return (
    <>
      <div className={reveal.callouts} aria-label="What the volunteers say">
        {g.moduli.map((m, i) => (
          <div key={m} className={reveal.callout}>
            <span>by {m}</span>
            <strong>{g.remainders[i]}</strong>
          </div>
        ))}
      </div>
      <fieldset className={liar.pick} disabled={answered}>
        <legend className={styles.small}>Who fibbed?</legend>
        <label className={liar.option}>
          <input type="radio" name="quick-liar" checked={pick === null} onChange={() => setPick(null)} />
          <span>Nobody</span>
        </label>
        {g.moduli.map((m, i) => (
          <label key={m} className={liar.option}>
            <input type="radio" name="quick-liar" checked={pick === i} onChange={() => setPick(i)} />
            <span>by {m}</span>
          </label>
        ))}
      </fieldset>
      <NumberAnswer value={reply} onChange={setReply} onSubmit={send} label="The true number" keypad={settings.entry === "keypad"} disabled={answered} />
      <div className={styles.actions}>
        <button type="button" className={styles.button} data-primary disabled={answered || pick === undefined || reply === ""} onClick={send}>
          Accuse <span className={styles.keyHint}>Enter</span>
        </button>
      </div>
    </>
  );
}

export const liarQuick: QuickQuestion = {
  ask: (props) => <Ask key={JSON.stringify(props.given)} {...props} />,
  stage: (inks) => <GearMachine inks={inks} x={740} y={560} scale={0.44} turns={0} cutaway={0} spares={2} />,
  tell: (answer) => {
    const { liar, number } = answer as LiarAnswer;
    return liar === null ? `nobody fibbed, and it was ${number}` : `the ${CORRECTING[liar]}-gear fibbed, and it was ${number}`;
  },
};
