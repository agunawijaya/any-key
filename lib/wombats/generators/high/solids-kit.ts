import type { Rng } from "../../../kit/rng";
import { given, quantity, step } from "../../author";
import type { Diagram, Mark, Mistake, Quantity, Run, Step } from "../../types";
import type { UnitId } from "../../units";
import { measureText } from "./circles-kit";
import { num, onGrid } from "./mechanics-kit";

/*
 * What the solids generators share: a round thing measured by its radius or
 * by how far it is across, the way a step writes either, the "wrong" lines
 * and slips that go with it, and the solid diagram.
 */

export { carried, finish, kitFor, props, type Kit } from "./circles-kit";
export { aOrAn, introduce, mistakesFor, num, onGrid } from "./mechanics-kit";

/* ---------- A round thing, measured one of two ways ---------- */

export type Measured = { q: Quantity; kind: "radius" | "diameter"; radius: number };

type MeasuredOptions = {
  /** Gives a second round thing its own ids: "ball" makes "ballRadius" and "ballDiameter". */
  prefix?: string;
  min: number;
  max: number;
  step: number;
  unit: UnitId;
  radiusLabel: string;
  diameterLabel: string;
};

/** A round thing whose radius lies on a grid; half the time the story gives the distance across instead. */
export function measured(rng: Rng, o: MeasuredOptions): Measured {
  const kind = rng.float() < 0.5 ? "radius" : "diameter";
  const radius = onGrid(rng, o.min, o.max, o.step);
  const idOf = (name: string) => (o.prefix ? `${o.prefix}${name[0].toUpperCase()}${name.slice(1)}` : name);
  if (kind === "radius") return { q: quantity(idOf("radius"), o.radiusLabel, radius, o.unit), kind, radius };
  return { q: quantity(idOf("diameter"), o.diameterLabel, radius * 2, o.unit), kind, radius };
}

/** The radius as an equation sees it, whichever the story gave. */
export const radiusIn = (m: Measured, v: Record<string, number>) => (m.kind === "radius" ? v[m.q.id] : v[m.q.id] / 2);

/** The radius as a step writes it: the figure itself, or half the distance across in brackets. */
export const radiusText = (m: Measured) => (m.kind === "radius" ? num(m.q.value) : `(${num(m.q.value)} ÷ 2)`);

/** What a student who forgets to halve writes in the radius's place. */
export const acrossText = (m: Measured) => num(m.q.value);

/** "has a radius of 1.2 m" or "is 2.4 m across". */
export const sizeRuns = (m: Measured): Run[] => (m.kind === "radius" ? ["has a radius of ", given(m.q)] : ["is ", given(m.q), " across"]);

/** Half a sentence for a round thing that isn't the subject: "with a radius of 1.2 m" or "2.4 m across". */
export const sizeWith = (m: Measured): Run[] => (m.kind === "radius" ? ["with a radius of ", given(m.q)] : [given(m.q), " across"]);

/** The step's opening for the radius: nothing when it was given, a reminder to halve when the distance across was. */
export const halveNote = (m: Measured) => (m.kind === "diameter" ? " The radius is half the distance across." : "");

/* ---------- Steps and slips ---------- */

export type Wrong = [work: string, why: string];

export const wrongs = (...list: (Wrong | false | undefined)[]): Wrong[] => list.filter((w): w is Wrong => Boolean(w));

export const DIAMETER_AS_RADIUS = "That uses the distance across as the radius. The radius is half of it.";

/** A step with its algebra and its wrong ways to put the numbers in. */
export const worked = (say: string, work: string, value: number, unit: UnitId, finds: string, extra: { show?: string; wrong?: Wrong[] } = {}): Step => ({ ...step(say, work, value, unit, finds), ...extra });

/** The slip of using the distance across as the radius, which only a diameter story can make. */
export const acrossSlip = (m: Measured, withRadius: (radius: number) => number, why: string, stepIndex: number): Mistake[] =>
  m.kind === "diameter" ? [{ value: withRadius(m.q.value), why, step: stepIndex }] : [];

/* ---------- The diagram ---------- */

export type Shape = Extract<Diagram, { kind: "solid" }>["shape"];

/** A length on the diagram, with the quantity it shows. */
export const lengthMark = (q: Quantity): Mark => ({ label: measureText(q.value, q.unit), ref: q.id });

/** A length given as a quantity (its value shows) or as a ready mark ("?" for a length still to find). */
const markOf = (length: Quantity | Mark): Mark => ("value" in length ? lengthMark(length) : length);

/** The solid with its radius or distance across and whatever else the story measures. */
export function solidDiagram(shape: Shape, round: Measured | undefined, rest: { height?: Quantity | Mark; slant?: Quantity | Mark; topHeight?: Quantity | Mark; asked?: Mark; radius?: Mark; inverted?: boolean; level?: { share: number; label: string; ref?: string }; note?: Mark } = {}): Diagram {
  return {
    kind: "solid",
    shape,
    ...(round ? (round.kind === "radius" ? { radius: lengthMark(round.q) } : { diameter: lengthMark(round.q) }) : rest.radius ? { radius: rest.radius } : {}),
    ...(rest.height ? { height: markOf(rest.height) } : {}),
    ...(rest.slant ? { slant: markOf(rest.slant) } : {}),
    ...(rest.topHeight ? { topHeight: markOf(rest.topHeight) } : {}),
    ...(rest.asked ? { asked: rest.asked } : {}),
    ...(rest.inverted ? { inverted: true } : {}),
    ...(rest.level ? { level: rest.level } : {}),
    ...(rest.note ? { note: rest.note } : {}),
  };
}
