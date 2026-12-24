import { castFor, given, type Cast } from "../../author";
import { money } from "../../numbers";
import type { MakeContext, Quantity, Run } from "../../types";
import type { UnitId } from "../../units";
import { capitalise } from "../../words";
import { worldOf } from "../../worlds";

/*
 * What the sequence generators share: the story's cast, how money is held
 * (in cents or pence, with the worked steps in dollars or pounds), and a way
 * to draw numbers until they suit a frame's window.
 */

export type Kit = { ctx: MakeContext; c: Cast; at: string };

export const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), at: capitalise(worldOf(ctx.world).at) });

/** How an amount of money is held and how the steps write it. */
export type Cash = { unit: UnitId; major: UnitId; currency: "dollar" | "pound" };

export const cashOf = (ctx: MakeContext): Cash => (ctx.currency === "pound" ? { unit: "penny", major: "pound", currency: "pound" } : { unit: "cent", major: "dollar", currency: "dollar" });

/** A sum of money as the story states it: whole amounts drop the ".00". */
export const cashRun = (q: Quantity, cash: Cash): Run => given(q, money(Math.round(q.value), cash.currency, true));

/** Draws numbers until `suits` accepts them, so a frame can insist on a window (a fraction well inside a week, a margin worth printing). */
export function drawUntil<T>(draw: () => T, suits: (drawn: T) => boolean, tries = 500): T {
  for (let i = 0; i < tries; i++) {
    const drawn = draw();
    if (suits(drawn)) return drawn;
  }
  throw new Error("drawUntil: no draw suited the window");
}

/** A fraction well away from a whole number, so a rounded-up count does not hang on printing. */
export const wellInside = (x: number, margin = 0.12) => {
  const part = x - Math.floor(x);
  return part > margin && part < 1 - margin;
};
