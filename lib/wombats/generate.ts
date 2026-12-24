import { createRng } from "../kit/rng";
import { GENERATORS, generatorById } from "./registry";
import type { Generator, Level, MakeContext, NumberSize, Problem } from "./types";
import { storyThing } from "./objects";
import { tidyDraft } from "./tidy";
import { unitChoices } from "./units";
import { DEFAULT_WORDS, type PlayerWords } from "./words";
import { WORLD_IDS, type WorldId } from "./worlds";

/*
 * Making a problem: choose a generator, a frame and a world, then let the
 * generator write. Everything comes from one seed, so the same seed always
 * gives the same problem (the Daily, sharing, tests). A short memory of
 * recent problems keeps the same generator and frame from coming back too
 * soon.
 */

export type Preferences = {
  numberSize: NumberSize;
  currency: "dollar" | "pound";
  units: "metric" | "imperial";
};

export const DEFAULT_PREFERENCES: Preferences = { numberSize: 99, currency: "dollar", units: "metric" };

export type Request = {
  seed: string;
  generator: string;
  frame?: string;
  world?: WorldId;
  words?: PlayerWords;
  preferences?: Preferences;
  /** Asides met recently, kept out of this story. */
  recentAsides?: string[];
};

/** Worlds a generator's frame suits: the frame's own list if it names a place, else the generator's. */
const worldsFor = (g: Generator, frame?: string): readonly WorldId[] => (frame && g.frameWorlds?.[frame]) || g.worlds || WORLD_IDS;

/** The worlds a frame may be told in, for checks and the Daily. */
export const frameWorldsOf = (generator: Generator, frame: string) => worldsFor(generator, frame);

/** One problem, fully determined by the request. */
export function makeProblem(request: Request): Problem {
  const generator = generatorById(request.generator);
  if (!generator) throw new Error(`No generator called ${request.generator}`);
  const rng = createRng(request.seed);
  const frame = request.frame ?? rng.fork("frame").pick(generator.frames);
  const world = request.world ?? rng.fork("world").pick(worldsFor(generator, frame));
  const preferences = request.preferences ?? DEFAULT_PREFERENCES;
  const ctx: MakeContext = { rng: rng.fork("make"), words: request.words ?? DEFAULT_WORDS, world, ...preferences, recentAsides: request.recentAsides ?? [] };
  const draft = tidyDraft(generator.make(ctx, frame), generator.level);
  const answer = draft.answer.kind === "number" && draft.answer.units.length === 0 ? { ...draft.answer, units: unitChoices(draft.answer.unit, preferences.units) } : draft.answer;
  return {
    ...draft,
    answer,
    id: `${generator.id}/${frame}/${request.seed}`,
    seed: request.seed,
    generator: generator.id,
    frame,
    level: generator.level,
    topic: generator.topic,
    world,
    title: generator.title,
    asides: draft.quantities.filter((q) => q.id.startsWith("aside-")).map((q) => q.id.slice("aside-".length)),
    scene: { people: [], ...draft.scene, world, countable: generator.level === "primary", keepsakes: draft.scene.keepsakes ?? keepsakesOf(draft, ctx.words.things) },
  };
}

/** The player's things the story names, so the picture can show them even when nothing is counted. */
function keepsakesOf(draft: { story: Problem["story"]; question: Problem["question"] }, things: string[]): string[] {
  const text = [...draft.story, draft.question].flat().map((r) => (typeof r === "string" ? r : r.text)).join(" ").toLowerCase();
  return things.filter((t) => text.includes(t.toLowerCase())).map((t) => storyThing(t).id);
}

/* ---------- Choosing what comes next ---------- */

export type Recent = { generator: string; frame: string; world: WorldId; asides?: string[] }[];

/** The asides of the remembered problems, for the next story to avoid. */
export const recentAsidesOf = (recent: Recent) => recent.flatMap((r) => r.asides ?? []);

/** How many recent problems the memory keeps. */
const MEMORY = 12;

export type Choice = { level: Level; topics?: string[]; recent: Recent; seed: string };

/**
 * The next generator, frame and world: from the level and topics asked for,
 * avoiding generators seen in the last few problems and frames and worlds
 * seen in the memory, when there is anything else to choose.
 */
export function chooseNext(choice: Choice): { generator: string; frame: string; world: WorldId } {
  const rng = createRng(`${choice.seed}/choose`);
  const pool = GENERATORS.filter((g) => g.level === choice.level && (!choice.topics?.length || choice.topics.includes(g.topic)));
  if (!pool.length) throw new Error(`No generators for ${choice.level}`);
  const memory = choice.recent.slice(-MEMORY);
  const recentGenerators = new Set(memory.slice(-Math.min(pool.length - 1, 4)).map((r) => r.generator));
  const recentTopics = new Set(memory.slice(-2).map((r) => generatorById(r.generator)?.topic));
  const fresh = pool.filter((g) => !recentGenerators.has(g.id));
  const freshTopic = fresh.filter((g) => !recentTopics.has(g.topic));
  const generator = rng.pick(freshTopic.length ? freshTopic : fresh.length ? fresh : pool);
  const usedFrames = new Set(memory.filter((r) => r.generator === generator.id).map((r) => r.frame));
  const frames = generator.frames.filter((f) => !usedFrames.has(f));
  const frame = rng.pick(frames.length ? frames : generator.frames);
  const usedWorlds = new Set(memory.map((r) => r.world));
  const worlds = worldsFor(generator, frame).filter((w) => !usedWorlds.has(w));
  const world = rng.pick(worlds.length ? worlds : worldsFor(generator, frame));
  return { generator: generator.id, frame, world };
}

/** Adds a problem to the memory, keeping it short. */
export const remember = (recent: Recent, p: Pick<Problem, "generator" | "frame" | "world"> & { asides?: string[] }): Recent =>
  [...recent, { generator: p.generator, frame: p.frame, world: p.world, ...(p.asides?.length ? { asides: p.asides } : {}) }].slice(-MEMORY);
