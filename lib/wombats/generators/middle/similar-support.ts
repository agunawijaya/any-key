import { equation, mistake, quantity, step } from "../../author";
import { clean, shown } from "../../numbers";
import type { Diagram, Equation, Mistake, Quantity, Step } from "../../types";
import type { UnitId } from "../../units";

/*
 * What every pair of similar shapes shares: two sides of the small one, the
 * matching two of the large one, and a scale factor that joins them. Three
 * sides are told; the fourth is asked. The factor comes from the sides that
 * are known in both shapes, and is then applied to the side that is known in
 * only one.
 */

export type Side = "smallBase" | "smallHeight" | "largeBase" | "largeHeight";

export type Pair = Record<Side, number>;

export type PairLabels = Record<Side, string>;

const IDS: Record<Side, string> = { smallBase: "sb", smallHeight: "sh", largeBase: "lb", largeHeight: "lh" };

const isHeight = (side: Side) => side.endsWith("Height");
const isLarge = (side: Side) => side.startsWith("large");

/** The side of the same kind, in the other shape: the unknown's partner. */
const partnerOf = (side: Side): Side => (isLarge(side) ? (isHeight(side) ? "smallHeight" : "smallBase") : isHeight(side) ? "largeHeight" : "largeBase");

/** The two sides of the other kind, which are both told and give the factor. */
const factorSides = (unknown: Side): { small: Side; large: Side } => (isHeight(unknown) ? { small: "smallBase", large: "largeBase" } : { small: "smallHeight", large: "largeHeight" });

export type PairCase = {
  pair: Pair;
  unknown: Side;
  factor: number;
  from: { small: Side; large: Side };
  partner: Side;
};

export function pairCase(pair: Pair, unknown: Side): PairCase {
  const from = factorSides(unknown);
  return { pair, unknown, factor: clean(pair[from.large] / pair[from.small]), from, partner: partnerOf(unknown) };
}

/** The four sides as quantities (one asked) and the scale factor between them. */
export function pairQuantities({ pair, unknown, factor }: PairCase, labels: PairLabels, unit: UnitId) {
  const sides = Object.fromEntries((Object.keys(IDS) as Side[]).map((side) => [side, quantity(IDS[side], labels[side], pair[side], unit, side === unknown ? "asked" : "given")])) as Record<Side, Quantity>;
  const scale = quantity("k", "how many times bigger the large one is", factor, "none", "between");
  return { sides, scale, asked: sides[unknown] };
}

export function pairEquations({ unknown, from }: PairCase): Equation[] {
  const [sFrom, lFrom] = [IDS[from.small], IDS[from.large]];
  const [sKind, lKind] = isHeight(unknown) ? [IDS.smallHeight, IDS.largeHeight] : [IDS.smallBase, IDS.largeBase];
  return [
    equation("scale factor = large side ÷ small side, for the sides you know in both", ["k", sFrom, lFrom], (v) => v[sFrom] * v.k - v[lFrom]),
    equation("large side = scale factor × small side, for the side you want", [lKind, "k", sKind], (v) => v[lKind] - v.k * v[sKind]),
  ];
}

/** Two steps: the factor from the sides known in both, then the factor applied to the partner of the unknown. */
export function pairSteps(c: PairCase, unit: UnitId, factorSay: string, applySay: string): Step[] {
  const known = (side: Side) => c.pair[side];
  const largeUnknown = isLarge(c.unknown);
  return [
    step(factorSay, `${shown(known(c.from.large))} ÷ ${shown(known(c.from.small))}`, c.factor, "none", "k"),
    step(applySay, `${shown(known(c.partner))} ${largeUnknown ? "×" : "÷"} ${shown(c.factor)}`, c.pair[c.unknown], unit, IDS[c.unknown]),
  ];
}

/** What the slips call the things in this scene: the two shapes, and the two sides that get flipped. */
export type MistakeWords = {
  shape: string;
  thing: string;
  large: string;
  small: string;
  /** The flipped ratio as the scene would say it, "shadow ÷ height where height ÷ shadow was needed". */
  flip: string;
};

/**
 * The slips the topic is known for: the ratio upside down, adding the gap
 * where the factor should multiply, and matching the wrong pair of sides.
 * The direction slip happens where the factor is applied, which is step 2.
 */
export function pairMistakes(c: PairCase, words: MistakeWords): Mistake[] {
  const sKnown = c.pair[c.from.small];
  const lKnown = c.pair[c.from.large];
  const a = c.pair[c.partner];
  const largeUnknown = isLarge(c.unknown);
  const gap = lKnown - sKnown;
  return [
    mistake(
      largeUnknown ? (a * sKnown) / lKnown : a * (lKnown / sKnown),
      largeUnknown
        ? `That scales the wrong way: the ${words.large} is bigger than the ${words.small}, so multiply by the factor, not divide.`
        : `That scales the wrong way: the ${words.small} is smaller than the ${words.large}, so divide by the factor, not multiply.`,
      1,
    ),
    mistake(largeUnknown ? a + gap : a - gap, `That adds or takes off the gap between the two ${words.thing}. Similar shapes grow by a factor, so it is multiplying and dividing that carries across.`, 1),
    mistake((sKnown * lKnown) / a, `That flips the ratio inside one ${words.shape} (${words.flip}). Compare the sides in the same order in both.`, 1),
  ];
}

type SimilarDiagram = Extract<Diagram, { kind: "similar" }>;

/** The picture of the pair: told sides carry their numbers, the asked one a question mark. */
export function pairDiagram(
  scene: SimilarDiagram["scene"],
  c: PairCase,
  text: (n: number) => string,
  extras: { factor?: { label: string; ref?: string }; objects?: SimilarDiagram["objects"]; aspect?: number } = {},
): Diagram {
  const mark = (side: Side) => ({ label: side === c.unknown ? "?" : text(c.pair[side]), ref: IDS[side] });
  return {
    kind: "similar",
    scene,
    small: { base: mark("smallBase"), height: mark("smallHeight") },
    large: { base: mark("largeBase"), height: mark("largeHeight") },
    ...(extras.factor ? { factor: extras.factor } : {}),
    ...(extras.objects ? { objects: extras.objects } : {}),
    ...(extras.aspect ? { aspect: extras.aspect } : {}),
  };
}
