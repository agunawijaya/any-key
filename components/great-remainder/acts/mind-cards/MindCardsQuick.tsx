"use client";

import { useState } from "react";
import type { MindCardsGiven } from "@/lib/great-remainder/mind-cards";
import { MindCardSpread } from "../../art/MindCards";
import { NumberAnswer } from "../../ui/NumberAnswer";
import type { QuickProps, QuickQuestion } from "../types";
import { HeadChips } from "./CardSheet";
import { marksFor } from "./MindCardsApprentice";
import { MIND_STAGE } from "./MindCardsShow";

/* Mind Cards as a Speed Apprentice question: the cards pointed at, and their number. */

function Ask({ given, settings, answered, onReply }: QuickProps) {
  const g = given as MindCardsGiven;
  const [reply, setReply] = useState("");
  return (
    <>
      <HeadChips chosen={g.chosen} cards={g.cards} label="The cards the volunteer points at" />
      <NumberAnswer
        autoFocus
        value={reply}
        onChange={setReply}
        onSubmit={() => reply !== "" && onReply(Number(reply))}
        label="Their number"
        keypad={settings.entry === "keypad"}
        disabled={answered}
      />
    </>
  );
}

export const mindCardsQuick: QuickQuestion = {
  ask: (props) => <Ask key={JSON.stringify(props.given)} {...props} />,
  stage: (inks, given) => {
    const g = given as MindCardsGiven;
    const marks = marksFor(g);
    return <MindCardSpread inks={inks} cards={g.cards} marks={marks} flare={marks.map(() => 1)} pour={marks.map(() => 0)} centre={{ x: MIND_STAGE.centre.x, y: 520 }} cardScale={g.cards > 6 ? 0.78 : 0.84} />;
  },
};
