import { para, quantity, given } from "./author";
import type { MakeContext, Paragraph, Quantity } from "./types";
import type { UnitId } from "./units";
import { worldOf } from "./worlds";

/*
 * Asides: true facts a story mentions that the question doesn't need, as real
 * problems have. Each is a small function writing one sentence around one
 * number. There are many, so a run of problems doesn't keep telling you how
 * long the whole business took; the problem records which aside it used, and
 * the variety memory keeps recent ones from coming back.
 */

export type Aside = { id: string; quantity: Quantity; line: Paragraph };

type Writer = { id: string; unit: UnitId; range: [number, number]; label: string; say: (q: Quantity, ctx: MakeContext) => Paragraph };

const WRITERS: Writer[] = [
  { id: "watchers", unit: "item", range: [3, 40], label: "people watching", say: (q) => para`A small crowd of ${given(q, `${q.value} people`)} stopped to watch.` },
  { id: "took-minutes", unit: "min", range: [5, 50], label: "minutes it took", say: (q) => para`The whole business took ${given(q)}, give or take a yawn.` },
  { id: "pigeons", unit: "item", range: [2, 30], label: "pigeons on the roof", say: (q) => para`${given(q, `${q.value} pigeons`)} watched from the roof and said nothing useful.` },
  { id: "temperature", unit: "degC", range: [8, 31], label: "the temperature", say: (q) => para`It was ${given(q)} outside, which nobody needed to know.` },
  { id: "radio-songs", unit: "item", range: [3, 12], label: "songs on the radio", say: (q) => para`The radio played ${given(q, `${q.value} songs`)} while all this went on.` },
  { id: "age", unit: "item", range: [7, 90], label: "someone's age", say: (q, ctx) => para`${worldOf(ctx.world).cast[2].name} is ${given(q, `${q.value} years old`)}, for what it's worth.` },
  { id: "cups-of-tea", unit: "item", range: [2, 9], label: "cups of tea", say: (q) => para`Somebody drank ${given(q, `${q.value} cups of tea`)} along the way.` },
  { id: "floors", unit: "item", range: [2, 14], label: "floors of a building", say: (q) => para`Across the road stands a building ${given(q, `${q.value} floors`)} high.` },
  { id: "kilometres-away", unit: "km", range: [2, 40], label: "distance to town", say: (q) => para`The nearest town is ${given(q)} away, as the crow flies.` },
  { id: "phone-battery", unit: "percent", range: [5, 95], label: "phone battery", say: (q) => para`A phone on the bench showed ${given(q)} battery.` },
  { id: "dog-mass", unit: "kg", range: [4, 38], label: "the dog's mass", say: (q) => para`A friendly dog weighing ${given(q)} supervised.` },
  { id: "rain", unit: "mm", range: [2, 25], label: "rain that fell", say: (q) => para`${given(q)} of rain had fallen that morning.` },
  { id: "clock-time", unit: "clock", range: [7 * 60, 17 * 60], label: "the time", say: (q) => para`The clock on the wall said ${given(q)}.` },
  { id: "page-number", unit: "item", range: [12, 300], label: "a page number", say: (q) => para`Someone left a book open at page ${given(q, String(q.value))}.` },
  { id: "bus-number", unit: "item", range: [3, 99], label: "the bus number", say: (q) => para`Bus number ${given(q, String(q.value))} rumbled past without stopping.` },
  { id: "sneezes", unit: "item", range: [2, 9], label: "sneezes", say: (q) => para`There were ${given(q, `${q.value} sneezes`)} in that time, all from the same person.` },
  { id: "balloons", unit: "item", range: [3, 24], label: "balloons", say: (q) => para`${given(q, `${q.value} balloons`)} bobbed against the ceiling.` },
  { id: "steps-climbed", unit: "item", range: [10, 80], label: "steps up to the door", say: (q) => para`It is ${given(q, `${q.value} steps`)} up to the front door.` },
  { id: "wind", unit: "kmh", range: [5, 40], label: "the wind speed", say: (q) => para`A breeze of ${given(q)} rattled the windows.` },
  { id: "kettle", unit: "ml", range: [600, 1700], label: "water in the kettle", say: (q) => para`The kettle held ${given(q)} of water, just in case.` },
  { id: "socks", unit: "item", range: [2, 11], label: "odd socks", say: (q) => para`${given(q, `${q.value} odd socks`)} turned up behind a cupboard, unrelated to anything.` },
  { id: "cat-naps", unit: "h", range: [2, 9], label: "hours the cat slept", say: (q) => para`The cat slept through all of it, ${given(q)} in total.` },
  { id: "street-number", unit: "item", range: [2, 180], label: "the house number", say: (q) => para`It all happened outside number ${given(q, String(q.value))}.` },
  { id: "pencils-sharpened", unit: "item", range: [2, 15], label: "pencils sharpened", say: (q) => para`Meanwhile ${given(q, `${q.value} pencils`)} were sharpened, for no reason.` },
  { id: "applause", unit: "s", range: [5, 50], label: "seconds of applause", say: (q) => para`At the end there were ${given(q)} of applause.` },
  { id: "snail-race", unit: "cm", range: [5, 60], label: "how far a snail went", say: (q) => para`A snail crossed ${given(q)} of path while nobody was looking.` },
  { id: "birthday", unit: "item", range: [2, 28], label: "days to a birthday", say: (q) => para`It was ${given(q, `${q.value} days`)} to somebody's birthday.` },
  { id: "hat-size", unit: "cm", range: [52, 61], label: "a hat size", say: (q, ctx) => para`${worldOf(ctx.world).cast[1].name}'s hat measures ${given(q)} round the inside.` },
  { id: "place-visits", unit: "item", range: [2, 20], label: "visits so far", say: (q, ctx) => para`This was visit number ${given(q, String(q.value))} to ${worldOf(ctx.world).places[0]} this year.` },
  { id: "lamp-posts", unit: "item", range: [4, 30], label: "lamp posts", say: (q) => para`${given(q, `${q.value} lamp posts`)} line the road outside.` },
  { id: "jokes", unit: "item", range: [2, 9], label: "jokes told", say: (q) => para`${given(q, `${q.value} jokes`)} were told; one of them was good.` },
  { id: "sandwich-mass", unit: "g", range: [120, 400], label: "a sandwich's mass", say: (q) => para`Somebody's lunch, a ${given(q)} sandwich, waited in a bag.` },
  { id: "stars", unit: "item", range: [3, 40], label: "stars on the ceiling", say: (q) => para`${given(q, `${q.value} paper stars`)} hung from the ceiling.` },
  { id: "phone-calls", unit: "item", range: [2, 8], label: "phone calls", say: (q) => para`The phone rang ${given(q, `${q.value} times`)} and nobody answered it.` },
  { id: "umbrella", unit: "cm", range: [70, 120], label: "an umbrella's width", say: (q) => para`A ${given(q)} umbrella leaned by the door, unopened.` },
  { id: "coffee-price", unit: "cent", range: [180, 450], label: "the price of a coffee", say: (q) => para`A coffee there costs ${given(q)}, not that anyone bought one.` },
];

/** Story facts of each kind, for the checks. */
export const ASIDE_IDS = WRITERS.map((w) => w.id);

/**
 * A distractor for a story, or null when this problem shouldn't have one.
 * Asides the player met recently are passed over, and so are any whose
 * number would collide with one the story already gives.
 */
export function pickAside(ctx: MakeContext, taken: Quantity[] = [], chance = 0.55): Aside | null {
  if (ctx.rng.float() >= chance) return null;
  const takenIds = new Set(taken.map((q) => q.id));
  const recent = new Set(ctx.recentAsides ?? []);
  const fresh = WRITERS.filter((w) => !recent.has(w.id) && !takenIds.has(`aside-${w.id}`));
  const pool = fresh.length ? fresh : WRITERS;
  const writer = ctx.rng.pick(pool);
  const step = writer.unit === "clock" ? 5 : 1;
  const value = Math.round(ctx.rng.int(writer.range[0], writer.range[1]) / step) * step;
  const q = quantity(`aside-${writer.id}`, writer.label, value, writer.unit, "distractor");
  return { id: writer.id, quantity: q, line: writer.say(q, ctx) };
}

/** The story with an aside dropped in after its first paragraph, and the aside's quantity added. */
export function withAside(ctx: MakeContext, quantities: Quantity[], story: Paragraph[], chance?: number) {
  const extra = pickAside(ctx, quantities, chance);
  if (!extra) return { quantities, story, aside: undefined };
  const at = Math.min(story.length, 1 + ctx.rng.int(0, Math.max(0, story.length - 1)));
  return { quantities: [...quantities, extra.quantity], story: [...story.slice(0, at), extra.line, ...story.slice(at)], aside: extra.id };
}
