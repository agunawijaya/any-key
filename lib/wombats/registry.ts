import { PRIMARY } from "./generators/primary";
import { MIDDLE } from "./generators/middle";
import type { Generator, Level, Topic } from "./types";

/*
 * Every generator, and the topics they belong to. Each topic file under
 * `generators/<level>/` exports its generators; the level's index gathers
 * them. Adding a generator is adding it to its topic file.
 */

export const TOPICS: readonly Topic[] = [
  { id: "four-operations", level: "primary", title: "The four operations", blurb: "Adding, taking away, groups of, sharing out" },
  { id: "place-value", level: "primary", title: "Place value", blurb: "Hundreds, tens and ones; rounding" },
  { id: "money", level: "primary", title: "Money and change", blurb: "Paying, change, prices" },
  { id: "time", level: "primary", title: "Time and timetables", blurb: "Clocks, durations, timetables" },
  { id: "fractions-simple", level: "primary", title: "Simple fractions", blurb: "Halves, thirds, quarters of an amount" },
  { id: "measuring", level: "primary", title: "Measuring", blurb: "Length, mass and capacity" },
  { id: "sharing-grouping", level: "primary", title: "Sharing and grouping", blurb: "Equal shares, groups and what's left over" },
  { id: "patterns", level: "primary", title: "Patterns", blurb: "Number patterns and what comes next" },
  { id: "fractions-decimals-percentages", level: "middle", title: "Fractions, decimals, percentages", blurb: "Discounts, interest, mixtures" },
  { id: "ratio", level: "middle", title: "Ratio and proportion", blurb: "Recipes, maps, speed" },
  { id: "negative-numbers", level: "middle", title: "Negative numbers", blurb: "Temperatures, depths, balances" },
  { id: "equations", level: "middle", title: "Simple equations", blurb: "Finding the unknown" },
  { id: "perimeter-area-volume", level: "middle", title: "Perimeter, area and volume", blurb: "Fences, floors and tanks" },
  { id: "angles", level: "middle", title: "Angles", blurb: "On a line, round a point, in a triangle" },
  { id: "pythagoras", level: "middle", title: "Pythagoras", blurb: "Right-angled triangles" },
  { id: "averages-probability", level: "middle", title: "Averages and probability", blurb: "Means, medians, chances" },
  { id: "unit-conversion", level: "middle", title: "Unit conversion", blurb: "Metres, litres, hours and more" },
];

export const GENERATORS: readonly Generator[] = [...PRIMARY, ...MIDDLE];

const BY_ID = new Map(GENERATORS.map((g) => [g.id, g]));

export const generatorById = (id: string) => BY_ID.get(id);

export const topicsOf = (level: Level) => TOPICS.filter((t) => t.level === level);

/** Topics that have at least one generator, for the topic picker. */
export const readyTopics = (level: Level) => topicsOf(level).filter((t) => GENERATORS.some((g) => g.topic === t.id));
