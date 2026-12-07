"use client";

import { useState } from "react";
import { show, type UndoGiven } from "@/lib/great-remainder/undo";
import { ValveRow } from "../../art/UndoMachine";
import { NumberAnswer } from "../../ui/NumberAnswer";
import type { QuickProps, QuickQuestion } from "../types";
import { ChainCall } from "./UndoApprentice";

/* The Undo Machine as a Speed Apprentice question: a chain and where it ended; where did it start? */

function Ask({ given, settings, answered, onReply }: QuickProps) {
  const g = given as UndoGiven;
  const [reply, setReply] = useState("");
  return (
    <>
      <ChainCall given={g} />
      <NumberAnswer autoFocus value={reply} onChange={setReply} onSubmit={() => reply !== "" && onReply(Number(reply))} label="Where it started" keypad={settings.entry === "keypad"} disabled={answered} />
    </>
  );
}

export const undoQuick: QuickQuestion = {
  ask: (props) => <Ask key={JSON.stringify(props.given)} {...props} />,
  stage: (inks, given) => {
    const g = given as UndoGiven;
    const scale = Math.min(0.9, 680 / ((g.chain.length + 1) * 150 + 140));
    return <ValveRow inks={inks} x={900} y={600} scale={scale} chain={g.chain} start="?" end={show(g.result)} turned={0} home={0} time={0} />;
  },
};
