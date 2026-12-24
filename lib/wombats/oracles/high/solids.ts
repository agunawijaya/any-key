import { inAskedUnit, si, type Oracle } from "..";
import { bisectRoot, integrate, monteCarlo } from "../numeric";
import type { Problem } from "../../types";

/*
 * Solid oracles. None of them uses a volume or surface formula. A solid is
 * a stack of round pieces, each given by its radius at every height. Its
 * volume is the cross-section area, π times the radius squared, integrated
 * up the height; its curved surface is the sum of many thin bands, each the
 * slanted strip between two close heights; a flat disc is a sum of thin
 * rings. Unknown sizes are found by bisection on these, and one hemisphere
 * is also counted by Monte Carlo (the share of random points inside it).
 */

type Piece = { from: number; to: number; radius: (z: number) => number };

const BANDS = 20000;

const cylinder = (radius: number, height: number, base = 0): Piece => ({ from: base, to: base + height, radius: () => radius });

const cone = (radius: number, height: number, base = 0): Piece => ({ from: base, to: base + height, radius: (z) => radius * (1 - (z - base) / height) });

/** The upper half of a ball of this radius, standing on a flat face at `base`. */
const dome = (radius: number, base = 0): Piece => ({ from: base, to: base + radius, radius: (z) => Math.sqrt(Math.max(0, radius * radius - (z - base) ** 2)) });

const ball = (radius: number): Piece => ({ from: 0, to: 2 * radius, radius: (z) => Math.sqrt(Math.max(0, radius * radius - (z - radius) ** 2)) });

/** The volume of the stack: the cross-section area integrated along the height. */
const volumeOf = (...pieces: Piece[]) => pieces.reduce((sum, piece) => sum + integrate((z) => Math.PI * piece.radius(z) ** 2, piece.from, piece.to), 0);

/** The curved surface of a piece: thin bands, each as long as the slanted step between two close heights and as round as its mean radius. */
function curvedAreaOf(piece: Piece): number {
  const dz = (piece.to - piece.from) / BANDS;
  let total = 0;
  let below = piece.radius(piece.from);
  for (let i = 1; i <= BANDS; i++) {
    const above = piece.radius(piece.from + i * dz);
    total += Math.PI * (below + above) * Math.hypot(dz, above - below);
    below = above;
  }
  return total;
}

/** A flat disc as thin rings: each ring is as long as its circumference and as wide as the step outwards. */
const discOf = (radius: number) => integrate((ring) => 2 * Math.PI * ring, 0, radius);

/** The radius in metres, whether the story gave it or the distance across. */
function radiusOf(p: Problem, prefix = ""): number {
  const [radiusId, diameterId] = prefix ? [`${prefix}Radius`, `${prefix}Diameter`] : ["radius", "diameter"];
  return p.quantities.some((q) => q.id === radiusId && q.role === "given") ? si(p, radiusId) : si(p, diameterId) / 2;
}

/** The size at which `measure` reaches `target`, for a measure that grows with size from nothing. */
const sizeFor = (measure: (size: number) => number, target: number) => bisectRoot((size) => measure(size) - target, 0, 1000);

/* ---------- Cylinders ---------- */

const cylinders: Oracle = (p) => {
  const r = radiusOf(p);
  switch (p.frame) {
    case "tank":
    case "tin":
    case "barrel":
      return inAskedUnit(p, volumeOf(cylinder(r, si(p, "height"))));
    case "depth":
      return inAskedUnit(p, sizeFor((depth) => volumeOf(cylinder(r, depth)), si(p, "poured")));
    case "label":
      return inAskedUnit(p, curvedAreaOf(cylinder(r, si(p, "height"))));
    case "silo":
      return inAskedUnit(p, curvedAreaOf(cylinder(r, si(p, "height"))) + discOf(r));
    case "closed":
      return inAskedUnit(p, curvedAreaOf(cylinder(r, si(p, "height"))) + 2 * discOf(r));
    default:
      throw new Error(`${p.generator}: no oracle for frame ${p.frame}`);
  }
};

/** A hemisphere's volume as the share of random points of a box around it that land inside, times the box. */
function hemisphereByDarts(radius: number): number {
  const inside = monteCarlo(2_000_000, (random) => {
    const [x, y, z] = [(2 * random() - 1) * radius, (2 * random() - 1) * radius, random() * radius];
    return x * x + y * y + z * z <= radius * radius;
  });
  return inside * 4 * radius ** 3;
}

const conesAndSpheres: Oracle = (p) => {
  switch (p.frame) {
    case "cone-surface":
      return inAskedUnit(p, curvedAreaOf(cone(radiusOf(p), si(p, "height"))));
    case "cone-volume":
      return inAskedUnit(p, volumeOf(cone(radiusOf(p), si(p, "height"))));
    case "cone-slant": {
      const [r, slant] = [radiusOf(p), si(p, "slant")];
      const height = bisectRoot((h) => Math.hypot(r, h) - slant, 0, slant);
      return inAskedUnit(p, volumeOf(cone(r, height)));
    }
    case "sphere-surface":
      return inAskedUnit(p, curvedAreaOf(ball(radiusOf(p))));
    case "sphere-volume":
      return inAskedUnit(p, volumeOf(ball(radiusOf(p))));
    case "dome":
      return inAskedUnit(p, curvedAreaOf(dome(radiusOf(p))));
    case "bowl":
      return { value: inAskedUnit(p, hemisphereByDarts(radiusOf(p))), share: 0.005 };
    case "sphere-radius":
      return inAskedUnit(p, sizeFor((r) => volumeOf(ball(r)), si(p, "capacity")));
    default:
      throw new Error(`${p.generator}: no oracle for frame ${p.frame}`);
  }
};

const composite: Oracle = (p) => {
  switch (p.frame) {
    case "silo-cone": {
      const [r, wall] = [radiusOf(p), si(p, "height")];
      return inAskedUnit(p, volumeOf(cylinder(r, wall), cone(r, si(p, "roofHeight"), wall)));
    }
    case "silo-dome": {
      const [r, wall] = [radiusOf(p), si(p, "height")];
      return inAskedUnit(p, volumeOf(cylinder(r, wall), dome(r, wall)));
    }
    case "bullet": {
      const [r, wall] = [radiusOf(p), si(p, "height")];
      return inAskedUnit(p, curvedAreaOf(cylinder(r, wall)) + curvedAreaOf(dome(r, wall)));
    }
    case "capsule": {
      const r = radiusOf(p);
      return inAskedUnit(p, volumeOf(cylinder(r, si(p, "length") - 2 * r), ball(r)));
    }
    case "balloons": {
      const water = si(p, "count") * volumeOf(ball(radiusOf(p, "ball")));
      const tub = radiusOf(p);
      return inAskedUnit(p, sizeFor((depth) => volumeOf(cylinder(tub, depth)), water));
    }
    case "scale-volume": {
      const [small, large] = [si(p, "small"), si(p, "large")];
      const radius = sizeFor((r) => volumeOf(cylinder(r, small)), si(p, "holds"));
      const grown = radius * (large / small);
      return inAskedUnit(p, volumeOf(cylinder(grown, large)));
    }
    case "scale-label": {
      const [small, large] = [si(p, "small"), si(p, "large")];
      const radius = sizeFor((r) => curvedAreaOf(cylinder(r, small)), si(p, "label"));
      const grown = radius * (large / small);
      return inAskedUnit(p, curvedAreaOf(cylinder(grown, large)));
    }
    default:
      throw new Error(`${p.generator}: no oracle for frame ${p.frame}`);
  }
};

export const SOLIDS_ORACLES: Record<string, Oracle> = {
  "high.solids.cylinders": cylinders,
  "high.solids.cones-spheres": conesAndSpheres,
  "high.solids.composite": composite,
};
