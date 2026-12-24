import { between, castFor, type Cast } from "../../author";
import { GRAVITY } from "../../data/materials";
import { forReader } from "../../tidy";
import { shown } from "../../numbers";
import type { Answer, Draft, MakeContext, Mistake, Prop, Quantity, Tolerance } from "../../types";
import { worldOf, type World } from "../../worlds";
import { sensibleMistakes } from "../middle/sensible-mistakes";
import type { Rng } from "../../../kit/rng";

/*
 * What the High School trigonometry, vectors, kinematics and forces
 * generators share: angle conversion, numbers written the way a worked step
 * prints them, the usual answer, and a way to draw round-ish numbers from a
 * seeded stream.
 */

export const G = GRAVITY;

export const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

export const toDegrees = (radians: number) => (radians * 180) / Math.PI;

/** A number as a worked step writes it: two decimals, or three figures below one. */
export const num = (n: number) => String(forReader(n));

/** A degree figure for a step's arithmetic: "35°". */
export const degreesText = (n: number) => `${num(n)}°`;

export const NEAREST_PERCENT: Tolerance = { kind: "relative", share: 0.01 };

/** The usual answer at these levels: a decimal within a hundredth, in the asked quantity's unit. */
export const numberAnswer = (asked: Quantity): Answer => ({ kind: "number", value: asked.value, unit: asked.unit, form: "decimal", tolerance: NEAREST_PERCENT, units: [] });

/** A value on a grid of `step`, between `min` and `max`: round figures a story would quote. */
export function onGrid(rng: Rng, min: number, max: number, step: number): number {
  const steps = between(rng, Math.round(min / step), Math.round(max / step));
  return Number((steps * step).toFixed(6));
}

/**
 * The slips a player could really make for this answer. A slip that lands
 * within a few percent of the right answer would be marked right anyway
 * (and can't be told apart from it), so it isn't offered as a mistake.
 */
export const mistakesFor = (answer: number, list: Mistake[]): Mistake[] => sensibleMistakes(answer, list.filter((m) => Math.abs(m.value - answer) > 0.03 * Math.abs(answer)));

/**
 * "a" or "an" for a number that opens a phrase: an 8, an 18, an 11.5, but a 1800
 * or a 110, going by how the figure is spoken.
 */
export function aOrAn(q: Quantity, capital = false): string {
  const spoken = /^(8|11(?!\d)|18(?!\d))/.test(shown(q.value));
  const word = spoken ? "an" : "a";
  return capital ? word.toUpperCase().slice(0, 1) + word.slice(1) : word;
}

/** What a generator's frames start from: the context, the cast and the world. */
export type Kit = { ctx: MakeContext; c: Cast; w: World };

export const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx, { smallThing: true }), w: worldOf(ctx.world) });

/** A draft without its answer, which `finish` adds from the asked quantity. */
export type Parts = Omit<Draft, "answer">;

export const finish = (parts: Parts): Draft => ({ ...parts, answer: numberAnswer(parts.asked) });

export const props = (...kinds: Prop["kind"][]): Prop[] => kinds.map((kind) => ({ kind }));

/**
 * The local person with their role, ready for the start of a sentence. A role
 * that only repeats the place ("in charge of the station", told on the space
 * station) is left out.
 */
export function introduce(c: Cast, w: World): string {
  const repeatsPlace = /station/.test(c.local.role) && /station/.test(w.at);
  return repeatsPlace ? c.local.name : `${c.local.name}, ${c.local.role},`;
}
