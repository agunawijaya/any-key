"use client";

import { useState } from "react";
import { DEALS, deal, gather, MIDDLE_SLOT, type Pile, type Slot } from "@/lib/great-remainder/twenty-one";
import { sfx } from "../../sound";
import { clamp01, useAfter, useMoment } from "../../theatre/motion";

/*
 * The deal, the choice and the gather, three times over, as the Show, the
 * Apprentice and Perform all run it. The hook keeps every pile the deck has
 * been in, so the finale and the Reveal can say where the card travelled.
 */

export type DealPhase = "dealing" | "choose" | "gathering" | "done";

export type CardDeal = {
  /** Every pile so far: the first order, then one after each gather. */
  piles: Pile[];
  /** The pile on the table or in the columns right now. */
  pile: Pile;
  /** Which deal this is, 0 to 2. */
  round: number;
  phase: DealPhase;
  /** Cards dealt, counting the one in the air as a fraction. */
  dealt: number;
  /** 0 to 1 while the columns fly back into the pile. */
  gathered: number;
  /** The column last pointed at, lit on its banner. */
  lit: number | null;
  /** The column the card is in goes into the pile at `slot` (the middle unless the apprentice says otherwise). */
  choose: (column: number, slot?: Slot) => void;
  restart: (pile: Pile) => void;
};

/** `active` false keeps the cards in the pile: the deal starts when it turns true. */
export function useCardDeal({ start, running, brisk, active = true }: { start: Pile; running: boolean; brisk: boolean; active?: boolean }): CardDeal {
  const [state, setState] = useState<{ piles: Pile[]; round: number; phase: DealPhase; lit: number | null; next: Pile | null }>({ piles: [start], round: 0, phase: "dealing", lit: null, next: null });
  const perCard = brisk ? 0.07 : 0.13;
  const gatherFor = brisk ? 0.8 : 1.4;
  const size = start.length;
  const key = `${state.piles.length}-${state.round}-${state.phase}-${active}`;
  const moment = useMoment(key, running);

  useAfter(active && state.phase === "dealing" ? key : null, (size + 3) * perCard + 0.15, () => setState((s) => ({ ...s, phase: "choose" })));
  useAfter(state.phase === "gathering" ? key : null, gatherFor, () => {
    const last = state.round >= DEALS - 1;
    if (!last) sfx.riffle((size + 3) * perCard);
    setState({ piles: [...state.piles, state.next as Pile], round: last ? state.round : state.round + 1, phase: last ? "done" : "dealing", lit: null, next: null });
  });

  const pile = state.phase === "done" ? state.piles[state.piles.length - 1] : state.piles[state.round];
  return {
    piles: state.piles,
    pile,
    round: state.round,
    phase: state.phase,
    dealt: !active ? 0 : state.phase === "dealing" ? moment / perCard : size + 3,
    gathered: state.phase === "gathering" ? clamp01(moment / gatherFor) : state.phase === "done" ? 1 : 0,
    lit: state.lit,
    choose: (column, slot = MIDDLE_SLOT) => {
      if (state.phase !== "choose") return;
      sfx.riffle(gatherFor * 0.8);
      setState({ ...state, phase: "gathering", lit: column, next: gather(deal(state.piles[state.round]), column, slot) });
    },
    restart: (fresh) => {
      sfx.riffle((size + 3) * perCard);
      setState({ piles: [fresh], round: 0, phase: "dealing", lit: null, next: null });
    },
  };
}
