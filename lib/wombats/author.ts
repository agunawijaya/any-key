import type { Rng } from "../kit/rng";
import { money, moneyWords, shown, clockTime, fractionText } from "./numbers";
import { storyThing, type StoryThing, OBJECTS } from "./objects";
import type { Arrangement, Equation, MakeContext, Paragraph, Person, Pronoun, Quantity, Run, Step, Mistake, RelationChoice } from "./types";
import { withUnit, type UnitId } from "./units";
import { agree, capitalise, plural, pronounForms } from "./words";
import { worldOf, type CastMember } from "./worlds";

/*
 * The small vocabulary generators are written in. A story paragraph is a
 * tagged template whose holes can be plain text, numbers, or marked runs:
 *
 *   para`${p.Name} ${key("bought")} ${given(apples)} more.`
 *
 * Quantities, equations, steps and mistakes each have a one-line builder, so
 * a generator reads as the problem it makes.
 */

/* ---------- Marked runs ---------- */

/** A key word the guided walk points at. */
export const key = (text: string): Run => ({ text, mark: "key" });

/** A word the player chose. */
export const mine = (text: string): Run => ({ text, mark: "player" });

/** The thing asked for, set apart in the question. */
export const asked = (text: string): Run => ({ text, mark: "asked" });

/** A quantity as the story states it, marked so the walk can find it. `text` overrides how it reads. */
export const given = (q: Quantity, text?: string): Run => ({ text: text ?? quantityText(q), mark: "given", ref: q.id });

/** How a quantity reads in a story: "7", "45 minutes", "$3.20", "4:15 pm", "12 cm". */
export function quantityText(q: Quantity, currency: "dollar" | "pound" = "dollar"): string {
  if (q.unit === "cent" || q.unit === "penny") return moneyWords(q.value, q.unit === "cent" ? "dollar" : "pound");
  if (q.unit === "dollar" || q.unit === "pound") return money(Math.round(q.value * 100), q.unit === "dollar" ? "dollar" : currency, true);
  if (q.unit === "clock") return clockTime(q.value);
  if (q.fraction) {
    const text = fractionText(q.value, q.fraction);
    return q.unit === "none" || q.unit === "item" || q.unit === "ratio" ? text : withUnit(text, q.unit, q.value);
  }
  if (q.unit === "none" || q.unit === "item" || q.unit === "ratio") return shown(q.value);
  return withUnit(shown(q.value), q.unit, q.value);
}

type Hole = string | number | Run | Run[];

/** A paragraph from a template; numbers print with separators, arrays of runs splice in. */
export function para(strings: TemplateStringsArray, ...holes: Hole[]): Paragraph {
  const runs: Run[] = [];
  strings.forEach((text, i) => {
    if (text) runs.push(text);
    if (i >= holes.length) return;
    const hole = holes[i];
    if (Array.isArray(hole)) runs.push(...hole);
    else if (typeof hole === "number") runs.push(shown(hole));
    else runs.push(hole);
  });
  return merge(runs);
}

/** Joins neighbouring plain strings, so a paragraph has as few runs as it can. */
function merge(runs: Run[]): Paragraph {
  const out: Run[] = [];
  for (const run of runs) {
    const last = out[out.length - 1];
    if (typeof run === "string" && typeof last === "string") out[out.length - 1] = last + run;
    else if (run !== "") out.push(run);
  }
  return out;
}

/** The plain text of a paragraph, for checks, share texts and screen readers. */
export const plainText = (p: Paragraph) => p.map((r) => (typeof r === "string" ? r : r.text)).join("");

/* ---------- Quantities, equations, steps ---------- */

export function quantity(id: string, label: string, value: number, unit: UnitId, role: Quantity["role"] = "given", signed = false): Quantity {
  return { id, label, value, unit, role, ...(signed ? { signed: true } : {}) };
}

export const equation = (says: string, vars: string[], residual: Equation["residual"]): Equation => ({ says, vars, residual });

export const step = (say: string, work: string, value: number, unit: UnitId, finds: string): Step => ({ say, work, value, unit, finds });

export const mistake = (value: number, why: string, stepIndex = 0): Mistake => ({ value, why, step: stepIndex });

/** The relation choices for the walk: the right one first here, shuffled when shown. */
export const relations = (right: string, ...wrong: (string | [string, string])[]): RelationChoice[] => [
  { says: right, right: true },
  ...wrong.map((w) => (typeof w === "string" ? { says: w, right: false } : { says: w[0], right: false, why: w[1] })),
];

/** Keeps only mistakes that give a different number from the answer and from each other. */
export function distinctMistakes(answer: number, list: Mistake[]): Mistake[] {
  const seen = new Set<string>([String(Number(answer.toPrecision(9)))]);
  return list.filter((m) => {
    const keyed = String(Number(m.value.toPrecision(9)));
    if (!Number.isFinite(m.value) || seen.has(keyed)) return false;
    seen.add(keyed);
    return true;
  });
}

/* ---------- The cast of a story ---------- */

/** A person in a story, with the grammar to talk about them. */
export type Character = {
  name: string;
  Name: string;
  pronoun: Pronoun;
  /** he, she, they */
  they: string;
  They: string;
  them: string;
  their: string;
  Their: string;
  /** "is" or "are" for the pronoun. */
  is: string;
  has: string;
  /** A present-tense verb with this person as subject: by name ("Sienna bakes") or pronoun ("they bake"). */
  does: (verb: string, byName?: boolean) => string;
  /** The start of a question about them: "does Sienna" or, by pronoun, "do they". */
  ask: (byName?: boolean) => Run[];
  /** As a run marked as the player's word when the player gave it. */
  run: Run;
  look: number;
};

export function character(name: string, pronoun: Pronoun, fromPlayer: boolean, look: number): Character {
  const forms = pronounForms(pronoun);
  return {
    name,
    Name: capitalise(name),
    pronoun,
    they: forms.subject,
    They: capitalise(forms.subject),
    them: forms.object,
    their: forms.possessive,
    Their: capitalise(forms.possessive),
    is: forms.is,
    has: forms.has,
    does: (verb, byName = false) => agree(verb, pronoun, byName),
    ask: (byName = true) => (byName ? ["does ", fromPlayer ? mine(name) : name] : [`${pronoun === "they" ? "do" : "does"} ${forms.subject}`]),
    run: fromPlayer ? mine(name) : name,
    look,
  };
}

export type Cast = {
  /** The player, addressed as "you". */
  you: string;
  youRun: Run;
  friend: Character;
  /** Someone from the world: the baker, the skipper. */
  local: Character & { role: string };
  /** A second local, different from the first. */
  other: Character & { role: string };
  /** Things for this story: the player's first, then the world's. */
  things: StoryThing[];
  /** One thing, chosen for this story. */
  thing: StoryThing;
  people: Person[];
};

const nameLook = (name: string) => Array.from(name).reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 1000;

/**
 * The people and things of a story, drawn from the player's words and the
 * world. Half the time the story's thing is one the player gave, as the 1981
 * program used the player's objects in some stories and its own in others.
 */
export function castFor(ctx: MakeContext, opts: { smallThing?: boolean; tag?: string } = {}): Cast {
  const world = worldOf(ctx.world);
  const [first, second] = ctx.rng.shuffle(world.cast);
  const local = asLocal(first);
  const other = asLocal(second);
  const playerThings = ctx.words.things.map(storyThing);
  const worldThings = OBJECTS.filter((o) => o.worlds.includes(ctx.world)).map((o) => storyThing(o.id));
  const fits = (t: StoryThing) => (!opts.smallThing || t.small) && (!opts.tag || OBJECTS.find((o) => o.id === t.id)?.tags.includes(opts.tag as never) || !t.known);
  const fromPlayer = playerThings.filter(fits);
  const fromWorld = worldThings.filter(fits);
  const pool = ctx.rng.float() < 0.5 && fromPlayer.length ? fromPlayer : fromWorld.length ? fromWorld : fromPlayer;
  const thing = pool.length ? ctx.rng.pick(pool) : storyThing("wombat");
  const friend = character(ctx.words.friend.name, ctx.words.friend.pronoun, true, nameLook(ctx.words.friend.name));
  return {
    you: ctx.words.player,
    youRun: mine(ctx.words.player),
    friend,
    local,
    other,
    things: [...fromPlayer, ...fromWorld],
    thing,
    people: [
      { name: friend.name, pronoun: friend.pronoun, look: friend.look },
      { name: local.name, pronoun: local.pronoun, look: local.look },
    ],
  };
}

function asLocal(member: CastMember) {
  return { ...character(member.name, member.pronoun, false, nameLook(member.name)), role: member.role };
}

/** A thing's name for a count: "1 wombat", "7 wombats", marked as the player's word if it was theirs. */
export function things(n: number, thing: StoryThing, playerWords: string[] = []): Run[] {
  const noun = n === 1 ? thing.name : thing.plural;
  const isPlayers = playerWords.some((w) => w.toLowerCase() === thing.name.toLowerCase() || storyThing(w).id === thing.id);
  return [shown(n), " ", isPlayers ? mine(noun) : noun];
}

/** How the story page should hold equal groups, from the container the story names. */
export function arrangementFor(container: string): Arrangement {
  if (/sack|bag|net|pouch|hold/.test(container)) return "bags";
  if (/hole/.test(container)) return "holes";
  if (/plate|bowl|tray|row|bench|rack|shelf/.test(container)) return "plates";
  if (/can|tin|jar|pod|capsule|hoop|tube/.test(container)) return "cans";
  return "boxes";
}

/** A whole number in a range, never zero unless asked. */
export const between = (rng: Rng, min: number, max: number) => rng.int(Math.min(min, max), Math.max(min, max));

/** Pluralises a word only when the count isn't one. */
export const nounFor = (n: number, one: string, many = plural(one)) => (n === 1 ? one : many);
