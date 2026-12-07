/*
 * The two campaigns as the chapter map shows them: Tactics' twenty pits and
 * Lifeline's fifteen, each pit with what is in it and its medals so far.
 */

import { LIFELINE_PITS } from "@/lib/ten-turns/lifelinePits";
import { PITS } from "@/lib/ten-turns/pits";
import type { Progress } from "@/lib/ten-turns/progress";
import { type MapPit, turnsFact } from "./ChapterMap";
import { CarrotIcon, HatIcon, RabbitIcon, RopeIcon, SpadeIcon, StoneIcon, TileSwatch } from "./icons";

export function tacticsPits(progress: Progress): MapPit[] {
  return PITS.map((plan) => {
    const best = progress.pits[plan.id]?.best;
    return {
      id: plan.id,
      chapter: plan.chapter,
      title: plan.title,
      note: plan.note,
      done: !!best?.survived,
      facts: (
        <>
          {plan.rabbits.map((r, i) => (
            <span key={i} title={r.temperament}>
              <RabbitIcon size={16} />
            </span>
          ))}
          {plan.tools.carrot + plan.patches.length > 0 && <CarrotIcon size={16} />}
          {plan.tools.stone > 0 && <StoneIcon size={16} />}
          {plan.tools.dig > 0 && <SpadeIcon size={16} />}
          {turnsFact(plan.turns)}
        </>
      ),
      medals: [
        { label: "Survived", on: !!best?.survived },
        { label: "Tools to spare", on: !!best?.toolsToSpare },
        { label: "Untouched", on: !!best?.untouched, icon: <HatIcon size={14} /> },
      ],
    };
  });
}

export function lifelinePits(progress: Progress): MapPit[] {
  return LIFELINE_PITS.map((pit) => {
    const best = progress.ropes[pit.id]?.best;
    return {
      id: pit.id,
      chapter: pit.chapter,
      title: pit.title,
      note: pit.note,
      done: !!best?.out,
      facts: (
        <>
          {pit.rabbits.map((r, i) => (
            <span key={i} title={r.kind}>
              <TileSwatch kind={r.kind} size={16} />
            </span>
          ))}
          <RopeIcon size={16} />
          {turnsFact(pit.turns)}
        </>
      ),
      medals: [
        { label: "Out", on: !!best?.out },
        { label: "Quick", on: !!best?.quick },
        { label: "Hat On", on: !!best?.hatOn, icon: <HatIcon size={14} /> },
      ],
    };
  });
}
