import { castFor, quantity, step, type Cast } from "../../author";
import type { Diagram, Draft, MakeContext, Prop, Quantity, Step } from "../../types";
import type { UnitId } from "../../units";
import { worldOf, type World } from "../../worlds";
import { G, numberAnswer } from "./mechanics-kit";

/*
 * What the High School energy and power generators share: the cast and world
 * of a story, the stated value of g, one worked step with its algebra and
 * slips, and the side view of a track that the energy problems draw.
 */

export type Kit = { ctx: MakeContext; c: Cast; w: World };

export const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx, { smallThing: true }), w: worldOf(ctx.world) });

type Parts = Omit<Draft, "answer">;

/** The usual answer: a decimal within a hundredth, with the decimals the question asks for when it names them. */
export const finish = (parts: Parts, places?: number): Draft => ({ ...parts, answer: { ...numberAnswer(parts.asked), ...(places === undefined ? {} : { places }) } });

export const props = (...kinds: Prop["kind"][]): Prop[] => kinds.map((kind) => ({ kind }));

export const gravity = (): Quantity => quantity("g", "acceleration of gravity", G, "ms2");

/** One worked step with its algebra and the arithmetic slips a student really writes. */
export function worked(say: string, show: string, work: string, value: number, unit: UnitId, finds: string, wrong: [string, string][]): Step {
  return { ...step(say, work, value, unit, finds), show, wrong };
}

/** The money unit a story counts in. */
export const majorUnit = (ctx: MakeContext): "dollar" | "pound" => (ctx.currency === "pound" ? "pound" : "dollar");

type TrackDiagram = Extract<Diagram, { kind: "track" }>;

type TrackPoint = TrackDiagram["points"][number];

/**
 * A smooth drop or climb between two heights over `run` metres, drawn as six
 * points on a cosine curve, with an optional flat stretch at the low end so
 * the body has somewhere to be going fast.
 */
export function slopeProfile(start: number, end: number, run: number, labels: { start?: TrackPoint["label"]; startRef?: string; end?: string; endRef?: string }, flatAfter = 0): TrackPoint[] {
  const points: TrackPoint[] = [0, 0.2, 0.4, 0.6, 0.8, 1].map((f) => ({ x: run * f, height: start + (end - start) * ((1 - Math.cos(Math.PI * f)) / 2) }));
  points[0] = { ...points[0], ...(labels.start ? { label: labels.start } : {}), ...(labels.startRef ? { ref: labels.startRef } : {}) };
  points[5] = { ...points[5], ...(labels.end ? { label: labels.end } : {}), ...(labels.endRef ? { ref: labels.endRef } : {}) };
  if (flatAfter > 0) points.push({ x: run + flatAfter, height: end });
  return points;
}
