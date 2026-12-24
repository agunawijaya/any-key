import { PRIMARY } from "./generators/primary";
import { MIDDLE } from "./generators/middle";
import { HIGH } from "./generators/high";
import { UNIVERSITY } from "./generators/university";
import { LEVELS, type Generator, type Level, type Topic } from "./types";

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
  { id: "fractions-decimals", level: "middle", title: "Fractions and decimals", blurb: "Adding, sharing and ordering fractions" },
  { id: "fractions-decimals-percentages", level: "middle", title: "Percentages", blurb: "Discounts, interest, mixtures" },
  { id: "ratio", level: "middle", title: "Ratio and proportion", blurb: "Recipes, maps, speed" },
  { id: "negative-numbers", level: "middle", title: "Negative numbers", blurb: "Temperatures, depths, balances" },
  { id: "equations", level: "middle", title: "Simple equations", blurb: "Finding the unknown" },
  { id: "perimeter-area-volume", level: "middle", title: "Perimeter, area and volume", blurb: "Fences, floors and tanks" },
  { id: "angles", level: "middle", title: "Angles", blurb: "On a line, round a point, in a triangle" },
  { id: "pythagoras", level: "middle", title: "Pythagoras", blurb: "Right-angled triangles" },
  { id: "similar-shapes", level: "middle", title: "Similar shapes and scale", blurb: "Shadows, maps, enlargements" },
  { id: "averages-probability", level: "middle", title: "Averages and probability", blurb: "Means, medians, chances" },
  { id: "unit-conversion", level: "middle", title: "Unit conversion", blurb: "Metres, litres, hours and more" },
  { id: "linear-simultaneous", level: "high", title: "Linear and simultaneous equations", blurb: "Two unknowns, two facts" },
  { id: "quadratics", level: "high", title: "Quadratics", blurb: "Arcs, areas and the formula" },
  { id: "exponentials", level: "high", title: "Growth and decay", blurb: "Interest, bacteria, half-lives" },
  { id: "sequences", level: "high", title: "Sequences", blurb: "Arithmetic and geometric, terms and sums" },
  { id: "trigonometry", level: "high", title: "Trigonometry", blurb: "Heights, bearings, the sine and cosine rules" },
  { id: "circles", level: "high", title: "Circles", blurb: "Arcs, sectors and chords" },
  { id: "solids", level: "high", title: "Surface area and volume", blurb: "Cylinders, cones and spheres" },
  { id: "coordinate-geometry", level: "high", title: "Coordinate geometry", blurb: "Gradients, midpoints, lines" },
  { id: "vectors", level: "high", title: "Vectors", blurb: "Displacements, velocities, resultants" },
  { id: "kinematics", level: "high", title: "Kinematics", blurb: "Speed, acceleration, the equations of motion" },
  { id: "forces", level: "high", title: "Forces", blurb: "Newton's laws, friction, slopes" },
  { id: "energy-power", level: "high", title: "Energy and power", blurb: "Work, energy, power and efficiency" },
  { id: "heat", level: "high", title: "Heat", blurb: "Warming, melting, conduction" },
  { id: "waves", level: "high", title: "Waves", blurb: "Speed, frequency, wavelength" },
  { id: "electricity", level: "high", title: "Electricity", blurb: "Ohm's law, circuits, power" },
  { id: "probability-statistics", level: "high", title: "Probability and statistics", blurb: "Combined events, spread, expectation" },
  { id: "calculus", level: "university", title: "Rates and optimisation", blurb: "Derivatives, best values, related rates" },
  { id: "integration", level: "university", title: "Areas and volumes", blurb: "Integrals, areas, solids of revolution" },
  { id: "differential-equations", level: "university", title: "Differential equations", blurb: "Cooling, decay, populations" },
  { id: "fluid-mechanics", level: "university", title: "Fluid mechanics", blurb: "Pipe flow, continuity, Bernoulli" },
  { id: "heat-transfer", level: "university", title: "Heat transfer", blurb: "Conduction, fins, cooling" },
  { id: "mechanics", level: "university", title: "Mechanics", blurb: "Projectiles with drag, oscillation" },
  { id: "linear-algebra-probability", level: "university", title: "Linear algebra and probability", blurb: "Systems, matrices, distributions" },
];

export const GENERATORS: readonly Generator[] = [...PRIMARY, ...MIDDLE, ...HIGH, ...UNIVERSITY];

const BY_ID = new Map(GENERATORS.map((g) => [g.id, g]));

export const generatorById = (id: string) => BY_ID.get(id);

export const topicsOf = (level: Level) => TOPICS.filter((t) => t.level === level);

export const LEVEL_NAMES: Record<Level, string> = { primary: "Primary", middle: "Middle School", high: "High School", university: "University" };

/** Levels that have at least one generator, in order, for the level pickers. */
export const readyLevels = (): Level[] => LEVELS.filter((level) => GENERATORS.some((g) => g.level === level));

/** Topics that have at least one generator, for the topic picker. */
export const readyTopics = (level: Level) => topicsOf(level).filter((t) => GENERATORS.some((g) => g.topic === t.id));
