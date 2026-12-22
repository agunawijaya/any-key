import type { WorldId } from "./worlds";
import { plural } from "./words";

/*
 * The object library: every thing the book knows how to draw and count. The
 * ten things the 1981 program drew its stories from are here, and the five
 * its default game started with, beside the things each story world keeps.
 * A word the library doesn't know is still welcome: the book draws it as a
 * wrapped gift with the word on the tag.
 */

export type ObjectTag = "food" | "animal" | "tool" | "toy" | "plant" | "vehicle" | "furniture" | "clothing" | "music" | "science" | "sport" | "thing";

export type IdleMotion = "bob" | "sway" | "wiggle" | "spin" | "blink" | "pulse" | "hop" | "none";

export type LibraryObject = {
  id: string;
  name: string;
  plural: string;
  tags: ObjectTag[];
  worlds: WorldId[];
  /** Small enough to hold in a hand, pack in a box or drop in a bag. */
  small: boolean;
  idle: IdleMotion;
  /** Part of the 1981 program's own cast. */
  from1981?: "story" | "default";
};

const thing = (id: string, name: string, tags: ObjectTag[], worlds: WorldId[], idle: IdleMotion, small = true, from1981?: LibraryObject["from1981"], many?: string): LibraryObject => ({
  id,
  name,
  plural: many ?? plural(name),
  tags,
  worlds,
  small,
  idle,
  ...(from1981 ? { from1981 } : {}),
});

export const OBJECTS: readonly LibraryObject[] = [
  // The ten the 1981 stories picked from.
  thing("apple", "apple", ["food", "plant"], ["market", "farm", "kitchen", "school"], "sway", true, "story"),
  thing("peanut", "peanut", ["food"], ["circus", "market", "kitchen"], "wiggle", true, "story"),
  thing("wing-nut", "wing nut", ["tool"], ["garage", "construction", "laboratory"], "spin", true, "story"),
  thing("ballet-slipper", "ballet slipper", ["clothing"], ["music-hall", "circus"], "sway", true, "story"),
  thing("sharp-pencil", "sharp pencil", ["tool"], ["school", "laboratory"], "wiggle", true, "story"),
  thing("red-flower", "red flower", ["plant"], ["market", "farm", "rainforest", "hospital"], "sway", true, "story"),
  thing("wombat", "wombat", ["animal"], ["farm", "rainforest", "space-station", "circus"], "blink", true, "story"),
  thing("sea-urchin", "sea urchin", ["animal"], ["harbour", "laboratory"], "pulse", true, "story"),
  thing("door-knob", "door knob", ["thing"], ["construction", "garage"], "spin", true, "story"),
  thing("doll-shoe", "doll shoe", ["toy", "clothing"], ["school", "market"], "hop", true, "story"),
  // The 1981 default game's five.
  thing("snail", "snail", ["animal"], ["farm", "rainforest", "kitchen"], "wiggle", true, "default"),
  thing("bookend", "bookend", ["furniture"], ["school", "music-hall"], "none", true, "default"),
  thing("wood-stove", "wood stove", ["furniture"], ["kitchen", "farm"], "pulse", false, "default"),
  thing("rocking-chair", "rocking chair", ["furniture"], ["farm", "music-hall"], "sway", false, "default"),
  thing("tractor", "tractor", ["vehicle"], ["farm", "construction"], "bob", false, "default"),
  // The bakery.
  thing("loaf", "loaf of bread", ["food"], ["bakery", "market", "kitchen"], "pulse", true, undefined, "loaves of bread"),
  thing("cupcake", "cupcake", ["food"], ["bakery", "school"], "wiggle"),
  thing("croissant", "croissant", ["food"], ["bakery"], "sway"),
  thing("pretzel", "pretzel", ["food"], ["bakery", "circus", "football"], "spin"),
  thing("doughnut", "doughnut", ["food"], ["bakery", "football"], "spin"),
  // The construction site.
  thing("brick", "brick", ["thing"], ["construction"], "none"),
  thing("hard-hat", "hard hat", ["clothing"], ["construction"], "bob"),
  thing("traffic-cone", "traffic cone", ["thing"], ["construction", "garage"], "wiggle"),
  thing("plank", "plank", ["thing"], ["construction", "harbour"], "sway"),
  thing("bucket", "bucket", ["tool"], ["construction", "farm", "harbour"], "sway"),
  // The farm.
  thing("egg", "egg", ["food"], ["farm", "kitchen", "bakery"], "wiggle"),
  thing("chicken", "chicken", ["animal"], ["farm"], "hop"),
  thing("pumpkin", "pumpkin", ["food", "plant"], ["farm", "market"], "pulse"),
  thing("carrot", "carrot", ["food", "plant"], ["farm", "market", "kitchen"], "sway"),
  thing("sheep", "sheep", ["animal"], ["farm"], "bob", false),
  // The space station.
  thing("rocket", "rocket", ["vehicle", "toy"], ["space-station"], "bob"),
  thing("moon-rock", "moon rock", ["science"], ["space-station", "laboratory"], "spin"),
  thing("space-helmet", "space helmet", ["clothing"], ["space-station"], "bob"),
  thing("satellite", "satellite", ["science"], ["space-station"], "spin"),
  thing("star-fruit", "star fruit", ["food"], ["space-station", "market", "rainforest"], "spin"),
  // The school.
  thing("book", "book", ["thing"], ["school", "music-hall", "hospital"], "none"),
  thing("crayon", "crayon", ["tool", "toy"], ["school"], "wiggle"),
  thing("eraser", "eraser", ["tool"], ["school"], "hop"),
  thing("ruler", "ruler", ["tool"], ["school", "laboratory", "construction"], "none"),
  thing("backpack", "backpack", ["clothing"], ["school"], "sway"),
  // The hospital.
  thing("bandage", "bandage", ["thing"], ["hospital", "football"], "none"),
  thing("teddy-bear", "teddy bear", ["toy"], ["hospital", "market", "circus"], "wiggle"),
  thing("pill-bottle", "pill bottle", ["science"], ["hospital", "laboratory"], "none"),
  thing("stethoscope", "stethoscope", ["science", "tool"], ["hospital"], "sway"),
  thing("get-well-card", "get-well card", ["thing"], ["hospital", "school"], "sway"),
  // The harbour.
  thing("boat", "boat", ["vehicle"], ["harbour"], "bob"),
  thing("anchor", "anchor", ["thing"], ["harbour"], "sway"),
  thing("crab", "crab", ["animal"], ["harbour", "rainforest"], "wiggle"),
  thing("fish", "fish", ["animal", "food"], ["harbour", "market", "kitchen"], "wiggle"),
  thing("seashell", "seashell", ["thing"], ["harbour"], "none"),
  // The music hall.
  thing("drum", "drum", ["music"], ["music-hall", "circus", "football"], "pulse"),
  thing("trumpet", "trumpet", ["music"], ["music-hall", "circus"], "sway"),
  thing("guitar", "guitar", ["music"], ["music-hall"], "sway"),
  thing("violin", "violin", ["music"], ["music-hall"], "sway"),
  thing("maracas", "maraca", ["music"], ["music-hall", "rainforest"], "wiggle"),
  // The kitchen.
  thing("teacup", "teacup", ["thing"], ["kitchen", "hospital"], "none"),
  thing("spoon", "spoon", ["tool"], ["kitchen", "bakery"], "sway"),
  thing("frying-pan", "frying pan", ["tool"], ["kitchen"], "none"),
  thing("lemon", "lemon", ["food"], ["kitchen", "market"], "wiggle"),
  thing("cookie", "cookie", ["food"], ["kitchen", "bakery", "school"], "spin"),
  // The garage.
  thing("tyre", "tyre", ["vehicle"], ["garage"], "spin"),
  thing("spanner", "spanner", ["tool"], ["garage", "construction"], "sway"),
  thing("toy-car", "toy car", ["toy", "vehicle"], ["garage", "school"], "bob"),
  thing("oil-can", "oil can", ["tool"], ["garage"], "wiggle"),
  thing("bicycle", "bicycle", ["vehicle"], ["garage", "market", "school"], "bob", false),
  // The rainforest.
  thing("frog", "frog", ["animal"], ["rainforest", "farm"], "hop"),
  thing("parrot", "parrot", ["animal"], ["rainforest", "harbour", "circus"], "bob"),
  thing("banana", "banana", ["food", "plant"], ["rainforest", "market", "kitchen", "circus"], "sway"),
  thing("coconut", "coconut", ["food", "plant"], ["rainforest", "harbour"], "wiggle"),
  thing("butterfly", "butterfly", ["animal"], ["rainforest", "farm"], "bob"),
  thing("sloth", "sloth", ["animal"], ["rainforest"], "sway"),
  // The football pitch.
  thing("football", "football", ["sport", "toy"], ["football", "school"], "hop"),
  thing("football-boot", "football boot", ["sport", "clothing"], ["football"], "none"),
  thing("whistle", "whistle", ["sport"], ["football", "harbour"], "wiggle"),
  thing("trophy", "trophy", ["sport"], ["football", "music-hall"], "pulse"),
  thing("corner-flag", "corner flag", ["sport"], ["football"], "sway"),
  // The market.
  thing("watermelon", "watermelon", ["food", "plant"], ["market", "farm"], "none"),
  thing("orange", "orange", ["food", "plant"], ["market", "kitchen"], "spin"),
  thing("cheese", "wheel of cheese", ["food"], ["market", "kitchen", "space-station"], "none", true, undefined, "wheels of cheese"),
  thing("basket", "basket", ["thing"], ["market", "farm"], "sway"),
  thing("sun-hat", "sun hat", ["clothing"], ["market", "harbour", "rainforest"], "bob"),
  // The laboratory.
  thing("test-tube", "test tube", ["science"], ["laboratory", "hospital"], "pulse"),
  thing("magnet", "magnet", ["science"], ["laboratory", "garage"], "wiggle"),
  thing("light-bulb", "light bulb", ["science"], ["laboratory", "construction"], "pulse"),
  thing("crystal", "crystal", ["science"], ["laboratory", "space-station"], "spin"),
  thing("beaker", "beaker", ["science"], ["laboratory", "kitchen"], "pulse"),
  // The circus.
  thing("balloon", "balloon", ["toy"], ["circus", "football", "market"], "bob"),
  thing("juggling-ball", "juggling ball", ["toy"], ["circus"], "hop"),
  thing("unicycle", "unicycle", ["vehicle"], ["circus"], "sway", false),
  thing("clown-nose", "clown nose", ["toy"], ["circus"], "pulse"),
  thing("ticket", "ticket", ["thing"], ["circus", "music-hall", "football"], "sway"),
  // Odds and ends that wander into any story.
  thing("sock", "sock", ["clothing"], [], "sway"),
  thing("umbrella", "umbrella", ["thing"], [], "sway"),
  thing("kite", "kite", ["toy"], [], "sway"),
  thing("key", "key", ["thing"], [], "spin"),
  thing("button", "button", ["thing"], [], "spin"),
  thing("marble", "marble", ["toy"], [], "spin"),
  thing("candle", "candle", ["thing"], [], "pulse"),
  thing("sandwich", "sandwich", ["food"], [], "none"),
];

const BY_ID = new Map(OBJECTS.map((o) => [o.id, o]));
const BY_NAME = new Map(OBJECTS.flatMap((o) => [[o.name.toLowerCase(), o] as const, [o.plural.toLowerCase(), o] as const]));

export const objectById = (id: string) => BY_ID.get(id);

/** The library object a typed word names, if any ("Wombats" finds the wombat). */
export const objectByName = (word: string) => BY_NAME.get(word.trim().toLowerCase()) ?? BY_ID.get(word.trim().toLowerCase());

/** The things the 1981 stories picked from, in the program's order. */
export const OBJECTS_1981 = OBJECTS.filter((o) => o.from1981 === "story");

/**
 * A thing for a story: a library object, or a word the player typed that the
 * library doesn't know, which the book draws as a gift with a tag.
 */
export type StoryThing = { id: string; name: string; plural: string; known: boolean; small: boolean };

export function storyThing(word: string): StoryThing {
  const found = objectByName(word);
  if (found) return { id: found.id, name: found.name, plural: found.plural, known: true, small: found.small };
  return { id: "gift", name: word, plural: plural(word), known: false, small: true };
}

/** Suggestions while a player types: library names that start with (then contain) the letters so far. */
export function suggest(prefix: string, limit = 6): string[] {
  const p = prefix.trim().toLowerCase();
  if (!p) return [];
  const names = OBJECTS.map((o) => o.name);
  const starts = names.filter((n) => n.startsWith(p) || n.split(" ").some((w) => w.startsWith(p)));
  const contains = names.filter((n) => !starts.includes(n) && n.includes(p));
  return [...starts, ...contains].slice(0, limit);
}
