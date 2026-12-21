import { createRng } from "@/lib/kit/rng";
import { CRATER_REACH, TOP_DEPTH } from "./ground";

/*
 * Where every man of a company is and what he is doing. The gun stands
 * just behind the reach of a crater with its crew round it: one laying the
 * gun at the sight, one with a shell at the breech, one with the rammer,
 * the officer with his field glasses. The rest of the hundred are spread
 * over the company's shelf and the top of the hill behind it: a ring of men
 * sitting at the cook fire, men by the tents at the back, carriers at the
 * ammunition boxes, and the others standing in loose groups watching the
 * hill. Everything is placed from the company's ground alone, so the same
 * battle always draws the same camp.
 */

export type Pose = "stand" | "watch" | "glasses" | "sit" | "cook" | "lay" | "load" | "ram" | "carry";

export type Slot = {
  column: number;
  /** Units back from the cut, on the hill's top. */
  depth: number;
  pose: Pose;
  /** Which way he faces along the field: 1 to the right, -1 to the left. */
  facing: number;
  crew: boolean;
  seed: number;
};

export type Prop = { column: number; depth: number; size: number };

export type Camp = {
  side: 0 | 1;
  base: number;
  /** One more than a company's starting strength: the program deserts a man before the first shot. */
  slots: Slot[];
  tents: Prop[];
  fire: Prop;
  flag: Prop;
  crates: Prop;
  windsock: Prop;
};

/** How big the battery is drawn: a man is two and a half of these tall, in columns of the field. */
export const FIGURE = 4;
/** Where the gun stands: just behind a crater's reach, so a near miss digs in front of it. */
export const GUN_DEPTH = CRATER_REACH + 0.8;
export const CREW = 4;
const SLOTS = 101;
/** The gun, its trail and its crew keep this much of the shelf, towards the edge and towards the hill. */
const GUN_BEHIND = FIGURE * 4.2;
const GUN_AHEAD = FIGURE * 2.4;
/** Depths of the camp's rows, front to back; the tents stand behind the last. */
const FIRST_ROW = GUN_DEPTH + 0.6;
const LAST_ROW = TOP_DEPTH - 1.2;

const cache = new Map<string, Camp>();

export function campFor(side: 0 | 1, base: number, shelf: readonly [number, number]): Camp {
  const key = `${side}/${base}/${shelf[0]}/${shelf[1]}`;
  const known = cache.get(key);
  if (known) return known;
  const camp = layOut(side, base, shelf);
  cache.set(key, camp);
  return camp;
}

function layOut(side: 0 | 1, base: number, shelf: readonly [number, number]): Camp {
  const random = createRng(`camp/${side}/${base}/${shelf.join("-")}`).float;
  const toward = side === 0 ? 1 : -1;
  const away = -toward;
  const from = shelf[0] + 2;
  const to = shelf[1] - 2;
  // The gun stands in its own clear ground, all the way back, so it is never lost among the men.
  const inGunZone = (column: number, depth: number, crowded: boolean) => (!crowded || depth < LAST_ROW - 1.5) && (column - base) * away < GUN_BEHIND && (column - base) * toward < GUN_AHEAD;

  const crew: Slot[] = [
    // The layer and the loader work just behind the gun, so the gun reads in front of them; the rammer and the officer stand clear of it.
    { column: base - toward * FIGURE * 0.75, depth: GUN_DEPTH + 0.5, pose: "lay", facing: toward, crew: true, seed: random() },
    { column: base - toward * FIGURE * 1.85, depth: GUN_DEPTH + 0.8, pose: "load", facing: toward, crew: true, seed: random() },
    { column: base - toward * FIGURE * 3.0, depth: GUN_DEPTH - 0.5, pose: "ram", facing: toward, crew: true, seed: random() },
    { column: base + toward * FIGURE * 1.6, depth: GUN_DEPTH + 2.2, pose: "glasses", facing: toward, crew: true, seed: random() },
  ];

  // The free ground, row by row: closer together until a hundred men fit.
  let places: { column: number; depth: number }[] = [];
  for (let spacing = FIGURE * 0.8; spacing > FIGURE * 0.3; spacing *= 0.92) {
    places = [];
    // Only when the shelf is too short for a hundred does the camp spill in behind the gun, at the very back.
    const crowded = spacing < FIGURE * 0.5;
    const rows = Math.max(3, Math.round((LAST_ROW - FIRST_ROW) / 1.4) + 1);
    for (let r = 0; r < rows; r++) {
      const depth = FIRST_ROW + ((LAST_ROW - FIRST_ROW) * r) / (rows - 1);
      // Every other row half a pace over, so the men behind show between the men in front.
      for (let c = from + (r % 2) * spacing * 0.5; c <= to; c += spacing) {
        const column = c + (random() - 0.5) * spacing * 0.35;
        const d = depth + (random() - 0.5) * 0.5;
        if (!inGunZone(column, d, crowded)) places.push({ column, depth: d });
      }
    }
    if (places.length >= SLOTS - CREW + 6) break;
  }

  // The fire at the end of the front row furthest from the gun; the tents at the back.
  const edgeward = (p: { column: number }) => (p.column - base) * away;
  const front = places.filter((p) => p.depth < FIRST_ROW + 1);
  // Not right at the edge of the field: about three quarters of the way out, where the men can sit round it.
  const furthest = Math.max(...front.map(edgeward), 0);
  const fireAt = front.length ? front.reduce((a, b) => (Math.abs(edgeward(b) - furthest * 0.72) < Math.abs(edgeward(a) - furthest * 0.72) ? b : a)) : { column: from, depth: FIRST_ROW };
  const fire: Prop = { column: fireAt.column, depth: fireAt.depth, size: 1 };
  const span = [Math.min(...places.map((p) => p.column)), Math.max(...places.map((p) => p.column))];
  // The tents stand at the back of the camp, on the side away from the gun, big enough to show over the men's heads.
  const tents: Prop[] = [0.12, 0.42].map((t, i) => ({ column: away < 0 ? span[0] + (span[1] - span[0]) * t : span[1] - (span[1] - span[0]) * t, depth: TOP_DEPTH - 0.3 - i * 0.25, size: 1.55 - i * 0.15 }));
  const flag: Prop = { column: Math.max(shelf[0] + 3, Math.min(shelf[1] - 3, (away < 0 ? span[0] : span[1]) + away * 1)), depth: TOP_DEPTH - 0.9, size: 1 };
  const crates: Prop = { column: base - toward * FIGURE * 4.6, depth: GUN_DEPTH + 1.9, size: 1 };
  const windsock: Prop = { column: base + toward * FIGURE * 2.6, depth: TOP_DEPTH - 1.6, size: 1 };

  // Leave the fire itself clear, then give each place its job.
  places = places.filter((p) => Math.hypot(p.column - fire.column, (p.depth - fire.depth) * 2) > FIGURE * 0.55);
  places.sort((a, b) => a.depth - b.depth || edgeward(a) - edgeward(b));
  const camp: Slot[] = places.slice(0, SLOTS - CREW).map((p) => {
    const nearFire = Math.hypot(p.column - fire.column, (p.depth - fire.depth) * 1.6) < FIGURE * 1.6;
    const nearCrates = Math.hypot(p.column - crates.column, (p.depth - crates.depth) * 1.6) < FIGURE * 1.1;
    const facingFire = p.column < fire.column ? 1 : -1;
    const roll = random();
    // The further back in the camp, the more men are sitting it out; the front watches the hill.
    const back = (p.depth - FIRST_ROW) / (LAST_ROW - FIRST_ROW);
    const pose: Pose = nearFire ? (roll < 0.12 ? "cook" : "sit") : nearCrates ? "carry" : roll < 0.2 + back * 0.4 ? "sit" : roll < 0.45 + back * 0.2 ? "watch" : "stand";
    // Most face the hill; a few have turned to talk to the man behind.
    const facing = nearFire ? facingFire : random() < 0.82 ? toward : -toward;
    return { column: p.column, depth: p.depth, pose, facing, crew: false, seed: random() };
  });
  return { side, base, slots: [...crew, ...camp], tents, fire, flag, crates, windsock };
}

/**
 * The men to take when a company loses `count`: a deserter is the man
 * nearest the gun, so that he crosses the camp on his way out; a near miss
 * kills the men standing nearest the burst. The crew go last either way.
 */
export function choose(camp: Camp, present: readonly boolean[], count: number, reason: { kind: "desert" } | { kind: "burst"; column: number }): number[] {
  // A deserter is whoever stands nearest the gun, so his walk out runs the whole length of the camp's front, in plain sight.
  const score = (slot: Slot) => (reason.kind === "desert" ? -Math.abs(slot.column - camp.base) - slot.depth * 0.3 : -(Math.abs(slot.column - reason.column) + slot.depth * 1.5));
  const candidates = camp.slots
    .map((slot, index) => ({ slot, index }))
    .filter(({ index }) => present[index])
    .sort((a, b) => Number(a.slot.crew) - Number(b.slot.crew) || score(b.slot) - score(a.slot));
  return candidates.slice(0, count).map(({ index }) => index);
}
