import { vec, type Vec3 } from "../../scene/camera";
import { BOARD_CENTRE, OPENING } from "../../scene/layout";

/*
 * The cupola: a padded octagonal bulkhead with the target on it, and around
 * it eight trapezoid windows sloping back towards the thrower, the way an
 * observation dome's windows ring its centre. Everything is measured from
 * the board's centre, in metres.
 */

export const BULKHEAD_Z = OPENING.back;
/** The bulkhead's octagon: corner radius, at the back. */
export const INNER = 1.55;
/** The windows' outer octagon: wider, and nearer the thrower. */
export const OUTER = 3.15;
export const OUTER_Z = 3.3;

/** Corner `i` of an octagon with flat top and bottom edges, at radius `r` and depth `z`. */
export function corner(i: number, r: number, z: number): Vec3 {
  const a = ((i + 0.5) * Math.PI) / 4;
  return vec(BOARD_CENTRE.x + Math.cos(a) * r, BOARD_CENTRE.y + Math.sin(a) * r, z);
}

/** A point on window face `i` (between corners i and i+1): `s` across it, `t` from the bulkhead (0) out to the rim (1). */
export function onFace(i: number, s: number, t: number): Vec3 {
  const a0 = corner(i, INNER, BULKHEAD_Z);
  const a1 = corner(i + 1, INNER, BULKHEAD_Z);
  const b0 = corner(i, OUTER, OUTER_Z);
  const b1 = corner(i + 1, OUTER, OUTER_Z);
  const lerp = (p: Vec3, q: Vec3, k: number) => vec(p.x + (q.x - p.x) * k, p.y + (q.y - p.y) * k, p.z + (q.z - p.z) * k);
  return lerp(lerp(a0, a1, s), lerp(b0, b1, s), t);
}

/** The glass in face `i`: the face less its frame. */
export const glassOf = (i: number) => [onFace(i, 0.1, 0.12), onFace(i, 0.9, 0.12), onFace(i, 0.92, 0.86), onFace(i, 0.08, 0.86)];

/** The ring of status lights around the board, in board units. */
export const STATUS_RING = { radius: 1.32, count: 24 };
