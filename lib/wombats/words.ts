import type { Pronoun } from "./types";

/*
 * The words a player lends the story: their own name, a friend's name and
 * how to refer to them, and a few things. The 1981 program asked for these
 * and rejected what it thought was nonsense; ours asks the same, checks
 * kindly, fixes a missing capital itself, and only says no to words that
 * can't be a name or a thing (or that a storybook shouldn't print).
 */

export type PlayerWords = {
  /** What the book calls the player. */
  player: string;
  friend: { name: string; pronoun: Pronoun };
  /** Object ids from the library, or words the player typed. */
  things: string[];
};

export const DEFAULT_WORDS: PlayerWords = {
  player: "Reader",
  friend: { name: "Sienna", pronoun: "she" },
  things: ["wombat", "snail", "tractor"],
};

/* ---------- Pronouns ---------- */

const FORMS: Record<Pronoun, { subject: string; object: string; possessive: string; is: string; has: string; verbS: boolean }> = {
  he: { subject: "he", object: "him", possessive: "his", is: "is", has: "has", verbS: true },
  she: { subject: "she", object: "her", possessive: "her", is: "is", has: "has", verbS: true },
  they: { subject: "they", object: "them", possessive: "their", is: "are", has: "have", verbS: false },
};

export const pronounForms = (p: Pronoun) => FORMS[p];

/**
 * A present-tense verb agreeing with a pronoun: "bakes" for she, "bake" for
 * they. Names always take the -s form, so pass `name: true` when the subject
 * is a name.
 */
export function agree(verb: string, pronoun: Pronoun, name = false): string {
  if (!name && !FORMS[pronoun].verbS) return verb;
  if (verb === "have") return "has";
  if (verb === "be") return "is";
  if (verb === "do") return "does";
  if (verb === "go") return "goes";
  if (/(s|sh|ch|x|z)$/.test(verb)) return `${verb}es`;
  if (/[^aeiou]y$/.test(verb)) return `${verb.slice(0, -1)}ies`;
  return `${verb}s`;
}

export const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/* ---------- Plurals and articles ---------- */

const IRREGULAR: Record<string, string> = {
  mouse: "mice",
  goose: "geese",
  child: "children",
  person: "people",
  sheep: "sheep",
  fish: "fish",
  deer: "deer",
  tooth: "teeth",
  foot: "feet",
  loaf: "loaves",
  knife: "knives",
  leaf: "leaves",
  shelf: "shelves",
  scarf: "scarves",
  wolf: "wolves",
  calf: "calves",
  cactus: "cacti",
  octopus: "octopuses",
  tomato: "tomatoes",
  potato: "potatoes",
  mango: "mangoes",
  hero: "heroes",
  piano: "pianos",
  radio: "radios",
  photo: "photos",
  kangaroo: "kangaroos",
  bus: "buses",
};

/** The plural of a noun, the last word of a phrase taking it: "rocking chairs", "pairs of socks" is left to the caller. */
export function plural(noun: string): string {
  const words = noun.split(" ");
  const last = words.pop() ?? "";
  const lower = last.toLowerCase();
  let many: string;
  if (IRREGULAR[lower]) many = IRREGULAR[lower];
  else if (/(s|sh|ch|x|z)$/.test(lower)) many = `${last}es`;
  else if (/[^aeiou]y$/.test(lower)) many = `${last.slice(0, -1)}ies`;
  else many = `${last}s`;
  return [...words, many].join(" ");
}

/** "1 wombat", "7 wombats". */
export const count = (n: number, noun: string, many = plural(noun)) => `${n} ${n === 1 ? noun : many}`;

/** "a wombat", "an apple", "an hour". */
export function article(noun: string): string {
  const silentH = /^(hour|honest|heir)/i.test(noun);
  const youSound = /^(uni|use|eu|one|ewe|u[^aeiou][aeiou])/i.test(noun) && !/^(un[^i]|und|ush)/i.test(noun);
  const vowel = (/^[aeiou]/i.test(noun) && !youSound) || silentH;
  return `${vowel ? "an" : "a"} ${noun}`;
}

/** "Ana", "Ana and Bo", "Ana, Bo and Cy". */
export function listOf(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/* ---------- Checking a word ---------- */

export type WordVerdict =
  | { ok: true; word: string; note?: string }
  | { ok: false; reason: string };

const MAX_LENGTH = 24;

/*
 * A few words a children's storybook won't print. Kept as ROT13 so the list
 * doesn't read as a list of rude words in the source.
 */
const UNPRINTABLE = ["shpx", "fuvg", "phag", "ovgpu", "nffubyr", "qvpx", "chffl", "onfgneq", "jnaxre", "gjng", "fyhg", "jubber", "snt", "avttre", "ergneq", "cravf", "intvan", "qnza", "penc", "cvff"].map(rot13);

function rot13(text: string): string {
  return text.replace(/[a-z]/g, (c) => String.fromCharCode(((c.charCodeAt(0) - 97 + 13) % 26) + 97));
}

const hasVowel = (word: string) => /[aeiouy]/i.test(word);

/** Five consonants in a row, or one letter four times running: almost always a cat on the keyboard. */
const looksMashed = (word: string) => /[bcdfghjklmnpqrstvwxz]{5,}/i.test(word) || /(.)\1\1\1/i.test(word);

function rejectCommon(raw: string, what: "name" | "thing"): WordVerdict | null {
  const word = raw.trim().replace(/\s+/g, " ");
  if (!word) return { ok: false, reason: what === "name" ? "The story needs a name here." : "The story needs a thing here." };
  if (word.length > MAX_LENGTH) return { ok: false, reason: `That's a lot of letters. Something up to ${MAX_LENGTH} fits on the page.` };
  if (!/^[\p{L}][\p{L}' -]*$/u.test(word)) return { ok: false, reason: "Letters only, please (spaces, hyphens and apostrophes are fine)." };
  const lower = word.toLowerCase();
  if (UNPRINTABLE.some((bad) => lower.split(/[ '-]/).includes(bad))) return { ok: false, reason: "Let's pick a word the whole family can read." };
  if (looksMashed(word) || word.split(/[ '-]/).some((part) => part.length > 3 && !hasVowel(part)))
    return { ok: false, reason: "Hmm, that looks like a keyboard sneeze. Try another?" };
  return null;
}

/** A person's name: a missing capital is fixed, not refused. */
export function checkName(raw: string): WordVerdict {
  const rejected = rejectCommon(raw, "name");
  if (rejected) return rejected;
  const word = raw.trim().replace(/\s+/g, " ");
  const fixed = word
    .split(" ")
    .map((part) => (part.charAt(0) === part.charAt(0).toLowerCase() ? capitalise(part) : part))
    .join(" ");
  return fixed === word ? { ok: true, word } : { ok: true, word: fixed, note: `Names start with a capital, so it's ${fixed}.` };
}

/** A thing: any noun-ish word, kept in lower case unless it was typed in capitals on purpose. */
export function checkThing(raw: string): WordVerdict {
  const rejected = rejectCommon(raw, "thing");
  if (rejected) return rejected;
  const word = raw.trim().replace(/\s+/g, " ");
  const lowered = word === word.toUpperCase() && word.length > 1 ? word.toLowerCase() : word.charAt(0).toLowerCase() + word.slice(1);
  return { ok: true, word: lowered };
}

/** A thing typed in the plural ("wombats") is stored singular, so the story can count it. */
export function singular(word: string): string {
  const lower = word.toLowerCase();
  for (const [one, many] of Object.entries(IRREGULAR)) if (lower === many && one !== many) return one;
  if (/ies$/.test(lower) && lower.length > 4) return `${word.slice(0, -3)}y`;
  if (/(ses|shes|ches|xes|zes)$/.test(lower)) return word.slice(0, -2);
  if (/[^s]s$/.test(lower) && lower.length > 3) return word.slice(0, -1);
  return word;
}
