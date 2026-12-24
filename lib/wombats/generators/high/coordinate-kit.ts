import { clean } from "../../numbers";
import type { Answer } from "../../types";
import type { UnitId } from "../../units";
import { reads } from "./linear-simultaneous";

/*
 * What the coordinate-geometry generators share: how a point, a line and an
 * answer are written, and the window a map diagram is drawn in. Every
 * generator here keeps its numbers on a short list (halves, fives, gradients
 * with a terminating decimal) so that each step prints exactly what the
 * generator held, and a student copying the working lands on the answer.
 */

/** "(12, 8.5)" as a reader sees it. */
export const pointText = (x: number, y: number) => `(${reads(x)}, ${reads(y)})`;

/** A number rounded for a plotted expression: enough figures to draw a straight line, none of the noise. */
const plotted = (n: number) => String(Number(n.toPrecision(8)));

/** "y = 0.5x + 2", "y = −2x + 11", "y = x − 3": a line as a story or a step writes it. */
export function lineText(m: number, c: number): string {
  const slope = m === 1 ? "x" : m === -1 ? "−x" : `${reads(m)}x`;
  return `y = ${slope}${intercept(c)}`;
}

function intercept(c: number): string {
  if (c === 0) return "";
  return c < 0 ? ` − ${reads(-c)}` : ` + ${reads(c)}`;
}

/** The same line as an expression in x for a graph's curve. */
export function lineExpr(m: number, c: number): string {
  const slope = `${plotted(m)}x`.replace("-", "−");
  return c === 0 ? slope : c < 0 ? `${slope} − ${plotted(-c)}` : `${slope} + ${plotted(c)}`;
}

/**
 * True when a number sits on the edge between two roundings (6.875 to two
 * decimals), where the printed value and the one the generator holds could
 * round different ways. Generators redraw rather than print such a number.
 */
export function onRoundingEdge(n: number): boolean {
  if (n === 0) return false;
  const scale = Math.abs(n) >= 1 ? 100 : 10 ** (2 - Math.floor(Math.log10(Math.abs(n))));
  const fraction = Math.abs(n) * scale - Math.floor(Math.abs(n) * scale);
  return Math.abs(fraction - 0.5) < 1e-6;
}

/** A number answer marked within one percent; `signed` lets the player type a minus sign. */
export function lengthAnswer(value: number, unit: UnitId, opts: { signed?: boolean; places?: number; money?: boolean } = {}): Answer {
  return {
    kind: "number",
    value,
    unit,
    form: opts.money ? "money" : opts.signed ? "signed" : "decimal",
    tolerance: { kind: "relative", share: 0.01 },
    units: [],
    ...(opts.places === undefined ? {} : { places: opts.places }),
  };
}

type Spot = { x: number; y: number };

/** Width and height of the plotted area on the page, so a window can keep both axes at one scale. */
const PLOT_WIDTH = 404;
const PLOT_HEIGHT = 176;

export type Window = { x: { from: number; to: number }; y: { from: number; to: number } };

/**
 * The window a map is drawn in: around the points that matter, with room
 * round them, and both axes at one scale so a right angle looks like one and
 * a distance looks like itself. Never reaches below zero.
 */
export function windowAround(spots: Spot[], opts: { reachOrigin?: boolean } = {}): Window {
  const all = opts.reachOrigin ? [...spots, { x: 0, y: 0 }] : spots;
  const [loX, hiX] = [Math.min(...all.map((s) => s.x)), Math.max(...all.map((s) => s.x))];
  const [loY, hiY] = [Math.min(...all.map((s) => s.y)), Math.max(...all.map((s) => s.y))];
  const spanX = Math.max(hiX - loX, 1e-6) * 1.55;
  const spanY = Math.max(hiY - loY, 1e-6) * 1.55;
  const perPixel = Math.max(spanX / PLOT_WIDTH, spanY / PLOT_HEIGHT);
  const [width, height] = [perPixel * PLOT_WIDTH, perPixel * PLOT_HEIGHT];
  const fromX = Math.max(0, (loX + hiX) / 2 - width / 2);
  const fromY = Math.max(0, (loY + hiY) / 2 - height / 2);
  const tidy = (n: number) => clean(Number(n.toPrecision(4)), 4);
  return { x: { from: tidy(fromX), to: tidy(fromX + width) }, y: { from: tidy(fromY), to: tidy(fromY + height) } };
}

/** A graph's two axes, named for the story. */
export const axes = (window: Window, xLabel: string, yLabel: string) => ({
  x: { ...window.x, label: xLabel },
  y: { ...window.y, label: yLabel },
});
