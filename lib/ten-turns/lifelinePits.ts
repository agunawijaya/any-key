/*
 * The Lifeline campaign: fifteen pits in four chapters, each chapter bringing
 * one new idea. Every pit is proved winnable with the hat still on, and with
 * all three medals at once, by the solver; the stand-in players' escape
 * rates are kept near each chapter's target by scripts/check-ten-turns.ts.
 * A pit's seed was found together with its starting places (see NOTES.md):
 * changing either changes the pit.
 */

import type { Cell } from "./geometry";
import type { LifelinePit, LifelineRabbitPlan, RescuerPlan } from "./lifeline";

export type LifelineChapter = { number: number; title: string; idea: string };

export const LIFELINE_CHAPTERS: LifelineChapter[] = [
  { number: 1, title: "The Rope", idea: "Read the danger tiles and meet the rope" },
  { number: 2, title: "Nerves", idea: "A friend who wobbles and a rope that jumps" },
  { number: 3, title: "The Knight", idea: "An L-shaped leap, a nip, and rocks in the way" },
  { number: 4, title: "Two of Them", idea: "Two kinds of rabbit, covering each other" },
];

const c = (x: number, y: number): Cell => ({ x, y });
const hopper = (start: Cell, extra: Partial<LifelineRabbitPlan> = {}): LifelineRabbitPlan => ({ kind: "hopper", temperament: "plain", start, ...extra });
const knight = (start: Cell, extra: Partial<LifelineRabbitPlan> = {}): LifelineRabbitPlan => ({ kind: "knight", temperament: "plain", start, ...extra });
const longEar = (start: Cell, extra: Partial<LifelineRabbitPlan> = {}): LifelineRabbitPlan => ({ kind: "long-ear", temperament: "plain", start, ...extra });
const friend = (rope: Cell, heading: 1 | -1, extra: Partial<RescuerPlan> = {}): RescuerPlan => ({ rope, heading, pace: 1, stumble: 0, jumpy: false, ...extra });

type Draft = Omit<LifelinePit, "turns" | "rocks"> & Partial<Pick<LifelinePit, "turns" | "rocks">>;
const pit = (draft: Draft): LifelinePit => ({ turns: 10, rocks: [], ...draft });

export const LIFELINE_PITS: LifelinePit[] = [
  /* ---------- 1. The Rope: one Hopper, a calm friend ---------- */
  pit({
    id: "hello-up-there",
    chapter: 1,
    title: "Hello Up There",
    note: "Get to the gold cell and step on: that's the rope. The red tiles are where the rabbit can land next.",
    tutorial: true,
    radius: 4,
    seed: "rope-1-376",
    start: c(-3, 0),
    rabbits: [hopper(c(-1, -3))],
    rescuer: friend(c(3, 2), -1),
  }),
  pit({
    id: "meet-me-there",
    chapter: 1,
    title: "Meet Me There",
    note: "The rope moves a cell every turn. Head for where it will be, not where it is.",
    radius: 4,
    seed: "rope-2-73",
    start: c(4, 0),
    rabbits: [hopper(c(0, 1))],
    rescuer: friend(c(-3, 1), 1),
  }),
  pit({
    id: "the-long-way-round",
    chapter: 1,
    title: "The Long Way Round",
    note: "The rope is over on the far side, and the rabbit is in no hurry to let you pass.",
    radius: 4,
    seed: "rope-3-290",
    start: c(-3, 2),
    rabbits: [hopper(c(3, 2))],
    rescuer: friend(c(-3, -1), 1),
  }),

  /* ---------- 2. Nerves: stumbles, yanks, a quicker friend ---------- */
  pit({
    id: "wobbly-knees",
    chapter: 2,
    title: "Wobbly Knees",
    note: "Your friend stumbles now and then. When the footprints flip, they're about to walk back.",
    radius: 5,
    seed: "nerves-1-158",
    start: c(-1, -3),
    rabbits: [hopper(c(3, 2))],
    rescuer: friend(c(2, 4), 1, { stumble: 0.3 }),
  }),
  pit({
    id: "cold-feet",
    chapter: 2,
    title: "Cold Feet",
    note: "A rabbit landing right next to the rope scares your friend: up it goes, and they back off two cells.",
    radius: 5,
    seed: "nerves-2-364",
    start: c(3, 3),
    rabbits: [hopper(c(-2, 3))],
    rescuer: friend(c(-3, 4), 1, { jumpy: true }),
  }),
  pit({
    id: "butterflies",
    chapter: 2,
    title: "Butterflies",
    note: "Wobbles and scares together. Lead the rabbit away from the rope before you go for it.",
    radius: 5,
    seed: "nerves-3-330",
    start: c(2, 3),
    rabbits: [hopper(c(-1, -2))],
    rescuer: friend(c(-4, -1), -1, { stumble: 0.25, jumpy: true }),
  }),
  pit({
    id: "in-a-hurry",
    chapter: 2,
    title: "In a Hurry",
    note: "Your friend walks two cells a turn. Your hat can take one landing: sometimes it's worth it.",
    radius: 5,
    seed: "nerves-4-312",
    start: c(1, -1),
    rabbits: [hopper(c(-3, 2))],
    rescuer: friend(c(-1, 4), 1, { stumble: 0.2, jumpy: true, pace: 2 }),
  }),

  /* ---------- 3. The Knight: an L-shaped leap, nips, rocks ---------- */
  pit({
    id: "knight-watch",
    chapter: 3,
    title: "Knight Watch",
    note: "The Knight lands in an L. Right next to it is safe, and so is two away in a straight line.",
    radius: 5,
    seed: "knight-1-55",
    start: c(0, 0),
    rabbits: [knight(c(3, 2))],
    rescuer: friend(c(0, -5), 1, { stumble: 0.2, jumpy: true }),
  }),
  pit({
    id: "crouching-knight",
    chapter: 3,
    title: "Crouching Knight",
    note: "When a rabbit crouches, ears flat, its next jump can nip the eight cells round it too.",
    radius: 5,
    seed: "knight-2-391",
    start: c(5, 0),
    rabbits: [knight(c(2, 0), { crouch: 0.35 })],
    rescuer: friend(c(-1, 4), -1, { stumble: 0.2, jumpy: true }),
  }),
  pit({
    id: "stony-ground",
    chapter: 3,
    title: "Stony Ground",
    note: "Rocks: nobody lands on them and nobody walks through them, you included.",
    radius: 5,
    seed: "knight-3-8",
    rocks: [c(-1, 2), c(2, -1), c(-2, -2), c(1, 1)],
    start: c(4, -2),
    rabbits: [knight(c(-3, 0), { crouch: 0.3 })],
    rescuer: friend(c(-4, 2), 1, { stumble: 0.2, jumpy: true }),
  }),
  pit({
    id: "on-guard",
    chapter: 3,
    title: "On Guard",
    note: "This Knight waits between you and where the rope is going. A stumble can leave it on the wrong side.",
    radius: 5,
    seed: "knight-4-413",
    rocks: [c(0, 2), c(1, -2), c(-2, 0), c(3, 1)],
    start: c(1, 1),
    rabbits: [knight(c(-4, 0), { crouch: 0.3, temperament: "stalker" })],
    rescuer: friend(c(-4, -3), -1, { stumble: 0.25, jumpy: true }),
  }),

  /* ---------- 4. Two of Them ---------- */
  pit({
    id: "long-ears",
    chapter: 4,
    title: "Long Ears",
    note: "The Long-ear jumps exactly three in a straight line. With a Hopper beside it, the gaps close.",
    radius: 5,
    seed: "two-1-1",
    start: c(3, 3),
    rabbits: [hopper(c(-1, -2)), longEar(c(4, 0))],
    rescuer: friend(c(-4, 1), 1, { stumble: 0.2, jumpy: true }),
  }),
  pit({
    id: "odd-couple",
    chapter: 4,
    title: "Odd Couple",
    note: "A Hopper that crouches and a Knight: where one can't land, the other can.",
    radius: 5,
    seed: "two-2-471",
    start: c(2, -3),
    rabbits: [hopper(c(-4, -2), { crouch: 0.2 }), knight(c(-4, 1))],
    rescuer: friend(c(4, 1), 1, { stumble: 0.2, jumpy: true }),
  }),
  pit({
    id: "two-minds",
    chapter: 4,
    title: "Two Minds",
    note: "A crouching Knight, and a Long-ear on guard between you and the rope.",
    radius: 5,
    seed: "two-3-281",
    rocks: [c(-2, 2), c(2, -2)],
    start: c(-1, -4),
    rabbits: [knight(c(0, 5), { crouch: 0.25 }), longEar(c(1, -1), { temperament: "stalker" })],
    rescuer: friend(c(3, -4), -1, { stumble: 0.2, jumpy: true }),
  }),
  pit({
    id: "last-light",
    chapter: 4,
    title: "Last Light",
    note: "A Hopper that thinks two turns ahead, and a Knight that crouches. Everything you've learned.",
    radius: 5,
    seed: "two-4-122",
    start: c(0, -5),
    rabbits: [hopper(c(3, 1), { temperament: "clever" }), knight(c(3, -4), { crouch: 0.3 })],
    rescuer: friend(c(-2, -4), 1, { stumble: 0.2, jumpy: true }),
  }),
];

export const lifelinePitById = (id: string) => LIFELINE_PITS.find((p) => p.id === id);
