"use client";

import { useState } from "react";
import type { Always1089Given } from "@/lib/great-remainder/always-1089";
import { Blackboard } from "../../art/Blackboard";
import { NumberAnswer } from "../../ui/NumberAnswer";
import type { QuickProps, QuickQuestion } from "../types";
import { CalledNumber } from "./Always1089Apprentice";
import { WorkingBoard } from "./boards";

/* Always 1089 as a Speed Apprentice question: a number called out; where will the sums end, or what will the subtraction leave? */

function Ask({ given, settings, answered, onReply }: QuickProps) {
  const g = given as Always1089Given;
  const [reply, setReply] = useState("");
  return (
    <>
      <CalledNumber given={g} />
      <NumberAnswer autoFocus value={reply} onChange={setReply} onSubmit={() => reply !== "" && onReply(Number(reply))} label={g.ask === "difference" ? "The difference" : "Where the sums end"} digits={5} keypad={settings.entry === "keypad"} disabled={answered} />
    </>
  );
}

export const always1089Quick: QuickQuestion = {
  ask: (props) => <Ask key={JSON.stringify(props.given)} {...props} />,
  stage: (inks, given) => (
    <Blackboard inks={inks} x={860} y={540} scale={0.66}>
      <WorkingBoard inks={inks} given={given as Always1089Given} solved={false} hint={false} />
    </Blackboard>
  ),
};
