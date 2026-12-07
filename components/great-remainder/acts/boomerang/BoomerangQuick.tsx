"use client";

import { useState } from "react";
import type { BoomerangGiven } from "@/lib/great-remainder/boomerang";
import { Dial } from "../../art/Props";
import { NumberAnswer } from "../../ui/NumberAnswer";
import type { QuickProps, QuickQuestion } from "../types";
import reveal from "./reveal.module.css";

/* Boomerang as a Speed Apprentice question: three remainders called out, one number back. */

function Ask({ given, settings, answered, onReply }: QuickProps) {
  const g = given as BoomerangGiven;
  const [reply, setReply] = useState("");
  return (
    <>
      <div className={reveal.callouts} aria-label="What the audience says">
        {g.divisors.map((d, i) => (
          <div key={d} className={reveal.callout}>
            <span>by {d}</span>
            <strong>{g.remainders[i]}</strong>
          </div>
        ))}
      </div>
      <NumberAnswer autoFocus value={reply} onChange={setReply} onSubmit={() => reply !== "" && onReply(Number(reply))} label="Their number" keypad={settings.entry === "keypad"} disabled={answered} />
    </>
  );
}

export const boomerangQuick: QuickQuestion = {
  ask: (props) => <Ask key={JSON.stringify(props.given)} {...props} />,
  stage: (inks, given) => {
    const g = given as BoomerangGiven;
    const left = 860 - ((g.divisors.length - 1) * 170) / 2;
    return (
      <g>
        {g.divisors.map((d, i) => (
          <Dial key={d} inks={inks} x={left + i * 170} y={640} divisor={d} value={g.remainders[i]} size={1.3} />
        ))}
      </g>
    );
  },
};
