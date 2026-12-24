import type { Rng } from "../../../kit/rng";
import { castFor, equation, quantity, type Cast } from "../../author";
import { evaluate, shown } from "../../numbers";
import { forReader } from "../../tidy";
import type { Diagram, Draft, Equation, MakeContext, Mark, Prop, Quantity, Step } from "../../types";
import { withUnit, type UnitId } from "../../units";
import { worldOf, type World } from "../../worlds";
import { numberAnswer, num, toRadians } from "./mechanics-kit";

/*
 * What the circle generators share: the cast of a story, the way a round
 * thing is measured (by its radius or by how far it is across), the
 * circumference step that arcs, sectors and wheels all begin with, and the
 * circle diagram with its slice.
 */

export type Kit = { ctx: MakeContext; c: Cast; w: World };

export const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

type Parts = Omit<Draft, "answer">;

export const finish = (parts: Parts): Draft => ({ ...parts, answer: numberAnswer(parts.asked) });

export const props = (...kinds: Prop["kind"][]): Prop[] => kinds.map((kind) => ({ kind }));

/**
 * The number a later step must use for an earlier step's result: what its printed
 * working comes to, written the way the reader sees it.
 */
export const carried = (work: string) => forReader(evaluate(work));

/** A measured value as a diagram label: "18 cm", "72°", "1.9 rad". */
export const measureText = (value: number, unit: UnitId) => withUnit(shown(value), unit, value);

/** A slice's angle in degrees, whether the story gave degrees or radians. */
export const degreesOf = (angle: Quantity) => (angle.unit === "rad" ? (angle.value * 180) / Math.PI : angle.value);

/* ---------- A round thing, measured one of two ways ---------- */

/** How a story measures a round thing: from the centre to the edge, or all the way across. */
export type Round = { q: Quantity; kind: "radius" | "diameter"; radius: number };

/**
 * A round thing whose radius lies in [min, max] on a grid; half the time the
 * story gives the diameter instead, which is twice a radius on that grid.
 */
export function roundThing(rng: Rng, opts: { min: number; max: number; step: number; unit: UnitId; radiusLabel: string; diameterLabel: string; forceKind?: Round["kind"] }): Round {
  const kind = opts.forceKind ?? (rng.float() < 0.5 ? "radius" : "diameter");
  const steps = rng.int(Math.round(opts.min / opts.step), Math.round(opts.max / opts.step));
  const radius = Number((steps * opts.step).toFixed(6));
  if (kind === "radius") return { q: quantity("radius", opts.radiusLabel, radius, opts.unit), kind, radius };
  return { q: quantity("diameter", opts.diameterLabel, radius * 2, opts.unit), kind, radius };
}

/** The circumference, from the radius or the diameter: the quantity, its equation and its worked step. */
export function circumferenceOf(r: Round, unit: UnitId): { circ: Quantity; equation: Equation; step: Step } {
  const circ = quantity("circ", "distance once round the circle", 2 * Math.PI * r.radius, unit, "between");
  const [id, value] = [r.q.id, r.q.value];
  if (r.kind === "radius") {
    return {
      circ,
      equation: equation("circumference = 2 × π × radius", ["circ", id], (v) => v.circ - 2 * Math.PI * v[id]),
      step: {
        say: "The whole way round a circle is its circumference.",
        show: "C = 2πr",
        work: `2 × π × ${num(value)}`,
        value: circ.value,
        unit,
        finds: "circ",
        wrong: [
          [`π × ${num(value)}`, "That is only half the way round: the circumference is 2πr."],
          [`π × ${num(value)}^2`, "That is the area of the whole circle, not the distance round it."],
        ],
      },
    };
  }
  return {
    circ,
    equation: equation("circumference = π × diameter", ["circ", id], (v) => v.circ - Math.PI * v[id]),
    step: {
      say: "The whole way round a circle is its circumference, which is π times the distance across.",
      show: "C = πd",
      work: `π × ${num(value)}`,
      value: circ.value,
      unit,
      finds: "circ",
      wrong: [
        [`2 × π × ${num(value)}`, "That puts the diameter where the radius belongs in 2πr, which doubles the answer."],
        [`π × ${num(value)}^2`, "That is the shape of an area, not the distance round it."],
      ],
    },
  };
}

/* ---------- The circle diagram ---------- */

type DiagramOptions = {
  radius: number;
  unit: UnitId;
  show: "radius" | "diameter";
  measure?: Mark;
  inside?: Mark;
  around?: Mark;
  sector?: { degrees: number; angle?: Mark; arc?: Mark; chord?: Mark; area?: Mark; segment?: boolean; rise?: Mark; distance?: Mark; start?: number };
};

const markOf = (mark: Mark | undefined) => mark?.label ?? undefined;

/** The circle with its radius (or diameter) and, if there is one, the slice at its centre. */
export function circleDiagram(o: DiagramOptions): Diagram {
  const labels = { ...(o.measure ? { measure: markOf(o.measure) } : {}), ...(o.inside ? { inside: markOf(o.inside) } : {}), ...(o.around ? { around: markOf(o.around) } : {}) };
  const refs = { ...(o.measure?.ref ? { measure: o.measure.ref } : {}), ...(o.inside?.ref ? { inside: o.inside.ref } : {}), ...(o.around?.ref ? { around: o.around.ref } : {}) };
  return { kind: "circle", radius: o.radius, unit: o.unit, show: o.show, labels, refs, ...(o.sector ? { sector: o.sector } : {}) };
}

/** A round thing's own radius mark on the diagram: its label and the quantity it shows. */
export const sizeMark = (r: Round, unit: UnitId): Mark => ({ label: measureText(r.q.value, unit), ref: r.q.id });

export { num, toRadians };
