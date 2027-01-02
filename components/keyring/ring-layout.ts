/*
 * Where the rings of a full keyring hang. One split ring holds up to thirty
 * caps; past that the bunch grows more rings, threaded side by side on the
 * bottom bar of one clip. The first ring stays at the front, where a single
 * ring hangs; each later ring hangs a step further back, smaller, and
 * alternately to its right and left, so the newest caps peek out at the sides.
 *
 * Units are the keyring SVG's drawing units; y points down.
 */

export const CAPS_PER_RING = 30;

/** The front ring, where the keyring's one ring always hung. */
export const FRONT = { cx: 450, cy: 200, radius: 186 };

/** The drawing's box while there is only one ring. */
export const SINGLE_BOX = { x: 0, y: 0, width: 900, height: 640 };

/** Each step back, a ring is this much smaller than the one in front of it. */
const SHRINK = 0.88;
/** How far neighbouring rings sit apart, as a share of their two radii: below 1, so they overlap. */
const SPACING = 0.42;
/** The clip's bottom bar runs this far below the rings' tops, inside them. */
const BAR_DIP = 12;
/** From here back, rings draw their caps plainly to keep a full bunch smooth. */
export const PLAIN_FROM_STEP = 2;

export type RingPlace = {
  /** 0 is the front ring; caps fill the rings in this order. */
  index: number;
  /** The range of caps (oldest first) this ring holds. */
  first: number;
  count: number;
  cx: number;
  cy: number;
  radius: number;
  /** Size against the front ring. */
  size: number;
  /** Steps behind the front ring. */
  depth: number;
  /** Far rings draw simpler caps. */
  plain: boolean;
};

/** The bar of the clip every ring hangs from, level with the front ring's top (less the dip). */
export const BAR_Y = FRONT.cy - FRONT.radius + BAR_DIP;

export const ringCount = (caps: number) => Math.max(1, Math.ceil(caps / CAPS_PER_RING));

/** Caps share a crowded ring by getting a little smaller; a full ring's caps are about nine tenths size. */
export const crowdScale = (count: number) => (count <= 22 ? 1 : Math.max(0.72, 1 - (count - 22) * 0.012));

export function ringPlaces(caps: number): RingPlace[] {
  const places: RingPlace[] = [];
  // Distance from the front ring's centre to the rings at each depth.
  const offsets = [0];
  for (let index = 0; index < ringCount(caps); index++) {
    const depth = Math.ceil(index / 2);
    const side = index === 0 ? 0 : index % 2 === 1 ? 1 : -1;
    const size = SHRINK ** depth;
    const radius = FRONT.radius * size;
    if (offsets[depth] === undefined) offsets[depth] = offsets[depth - 1] + SPACING * (FRONT.radius * SHRINK ** (depth - 1) + radius);
    const first = index * CAPS_PER_RING;
    places.push({
      index,
      first,
      count: Math.min(CAPS_PER_RING, caps - first),
      cx: FRONT.cx + side * offsets[depth],
      cy: BAR_Y - BAR_DIP + radius,
      radius,
      size,
      depth,
      plain: depth >= PLAIN_FROM_STEP,
    });
  }
  return places;
}

/** How far a ring's caps reach out sideways past its centre: round the ring's sides, plus half a cap. */
const sideReach = (place: RingPlace) => place.radius * 0.97 + 62 * place.size * crowdScale(place.count);

/** Room above the bar for the clip's loop. */
const CLIP_ROOM = 76;

/**
 * The drawing's box. One ring keeps the box it always had. More rings widen
 * it evenly on both sides, so the front ring stays in the middle, and make
 * room above for the clip.
 */
export function bunchBox(places: RingPlace[]) {
  if (places.length <= 1) return SINGLE_BOX;
  const half = Math.max(SINGLE_BOX.width / 2, ...places.map((p) => Math.abs(p.cx - FRONT.cx) + sideReach(p) + 16));
  const top = BAR_Y - CLIP_ROOM;
  return { x: FRONT.cx - half, y: top, width: half * 2, height: SINGLE_BOX.height - top };
}

/** The clip's length: its bar runs from a little past the leftmost ring's top to a little past the rightmost. */
export function clipSpan(places: RingPlace[]) {
  const xs = places.map((p) => p.cx);
  return { left: Math.min(...xs) - 46, right: Math.max(...xs) + 46 };
}
