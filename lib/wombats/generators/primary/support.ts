import { distinctMistakes, quantityText } from "../../author";
import type { Mistake, Prop, PropKind, Quantity } from "../../types";

/*
 * Small helpers the Primary topic files share: props for the story's picture
 * and the filter that keeps a mistake to numbers a player could really type.
 */

/** A prop with a note drawn on it, taken from a number the story gives (never the answer). */
export const propWith = (kind: PropKind, given?: Quantity, text?: string): Prop => ({ kind, label: text ?? (given ? quantityText(given) : undefined) });

/** The prop that stands for a container of the story's world, for those the picture can draw. */
const CONTAINER_PROPS: [RegExp, PropKind][] = [
  [/crate|box|trunk/, "shipping-crate"],
  [/cupboard|locker/, "cupboard"],
  [/bag|basket/, "shopping-bag"],
  [/sack/, "soil-sacks"],
  [/plate/, "plate"],
  [/skip/, "skip"],
];

export const containerProp = (container: string): PropKind | undefined => CONTAINER_PROPS.find(([word]) => word.test(container))?.[1];

/** The same, for a prop that needs no note. */
export const plainProp = (kind: PropKind): Prop => ({ kind });

/** How far off a typed answer can be and still be a mistake someone would make, before it reads as a slip of units. */
const PLAUSIBLE_RATIO = 40;

/**
 * Whether a child could plausibly type `wrong` for an answer of `answer`: the
 * same sign, within a factor of forty, or an exact power of ten away (a unit slip).
 */
export function couldBeTyped(wrong: number, answer: number): boolean {
  if (answer >= 0 && wrong < 0) return false;
  const m = Math.abs(wrong);
  const a = Math.abs(answer);
  if (m < 1e-9 || a < 1e-9) return m < 1e-9 ? a <= PLAUSIBLE_RATIO : m <= PLAUSIBLE_RATIO;
  const ratio = m > a ? m / a : a / m;
  if (ratio <= PLAUSIBLE_RATIO) return true;
  const power = Math.log10(ratio);
  return Math.abs(power - Math.round(power)) < 0.01;
}

/**
 * Distinct mistakes that sit near the answer. A slip such as "the price
 * again" is a fine diagnosis when the price is close to the change and a
 * strange one when it is two hundred times bigger, so the far ones are dropped.
 */
export function nearMistakes(answer: number, list: Mistake[]): Mistake[] {
  return distinctMistakes(
    answer,
    list.filter((m) => couldBeTyped(m.value, answer)),
  );
}
