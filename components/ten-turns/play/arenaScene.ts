/*
 * Arena's picture of the moment: turns the rules' state and the events of
 * each tick into a SceneFrame for the style. The rules say where everyone
 * is; this adds how they hold themselves, the shadow target, the dust, the
 * shouts, a carrot's flight, and the slow-motion breath after a near miss.
 * Nothing here feeds back into the rules except `timeScale`, which slows the
 * clock for a moment after a near miss, never while a pounce is coming.
 */

import { ARENA_PIT, type ArenaEvent, type ArenaState, CATCH_RADIUS, type Vec } from "@/lib/ten-turns/arena";
import { type ArenaView, type BoardView, type EffectsView, type KidView, noEffects, noMarks, type RabbitView, type SceneFrame, type Spot } from "../scene/view";
import type { SoundName } from "./choreography";

/** The shadow target is drawn a little wider than the landing really catches: the margin is the player's. */
export const TARGET_RADIUS = CATCH_RADIUS * 1.15;
const SLOW = { scale: 0.28, hold: 0.55 };
const DUST_LIFE = 0.7;
const SHOUT_LIFE = 1.1;
const WHOOSH_LIFE = 0.9;
const TOSS_TIME = 0.4;

/** What each event sounds like; events not listed are silent. */
const SOUNDS: Partial<Record<ArenaEvent["kind"], SoundName>> = {
  hop: "step",
  crouch: "sting",
  again: "again",
  land: "thump",
  near: "near",
  dash: "dash",
  "close-shave": "pop",
  pick: "pop",
  toss: "toss",
  eat: "munch",
  hide: "dig",
  "cave-in": "dig",
  caught: "crunch",
  survived: "chime",
};

export class ArenaPresenter {
  private dust: { at: Spot; age: number; size: number }[] = [];
  private shout: { text: string; at: Spot; lift: number; age: number; size: number } | null = null;
  private whoosh: { at: Spot; away: Spot; age: number } | null = null;
  private dash: { from: Spot; to: Spot; strength: number } | null = null;
  /** Carrots in the air, from the kid's hands to where they land. */
  private tosses: { from: Spot; to: Spot; age: number }[] = [];
  /** Real seconds of slow motion left. */
  private slow = 0;
  private caughtFor = -1;
  /** Seconds until the running kid's next kick of dust. */
  private stride = 0;

  constructor(
    private readonly reduced: boolean,
    private readonly cue: (sound: SoundName) => void = () => {},
  ) {}

  /** How fast the game's clock runs this frame: slowed for a breath after a near miss. */
  get timeScale(): number {
    return this.slow > 0 && !this.reduced ? SLOW.scale : 1;
  }

  /** True while the crunch plays out, before the results. */
  get ending(): boolean {
    return this.caughtFor >= 0 && this.caughtFor < 1.6;
  }

  /** Takes in what one tick of the rules did. */
  hear(events: ArenaEvent[], state: ArenaState) {
    for (const e of events) {
      const sound = SOUNDS[e.kind];
      if (sound) this.cue(sound);
      switch (e.kind) {
        case "land":
          this.dust.push({ at: { ...state.rabbit.at }, age: 0, size: 1.7 });
          break;
        case "near": {
          const kid = state.player.at;
          const r = state.rabbit.at;
          this.whoosh = { at: { x: (kid.x + r.x) / 2, y: (kid.y + r.y) / 2 }, away: { x: kid.x - r.x, y: kid.y - r.y }, age: 0 };
          if (!this.reduced) this.slow = SLOW.hold;
          this.say(e.miss < CATCH_RADIUS ? "Zip!" : "Whoosh!", kid, 0.8);
          break;
        }
        case "under-legs":
          this.say("Under!", state.player.at, 0.8);
          break;
        case "close-shave":
          this.say("Phew!", state.player.at, 0.85);
          break;
        case "dash":
          this.dash = { from: { ...state.player.at }, to: { ...state.player.at }, strength: 1 };
          this.dust.push({ at: { ...state.player.at }, age: 0.15, size: 0.9 });
          break;
        case "toss":
          this.tosses.push({ from: { ...state.player.at }, to: { ...e.to }, age: 0 });
          break;
        case "eat":
          this.say("Munch!", state.rabbit.at, 0.8);
          break;
        case "cave-in":
          this.dust.push({ at: { ...state.burrows[e.burrow].at }, age: 0.1, size: 1.1 });
          break;
        case "caught":
          this.caughtFor = 0;
          this.say("CRUNCH!", state.player.at, 1.2);
          break;
        case "survived":
          this.say("Ten rounds!", state.player.at, 1);
          break;
        case "round":
          this.say(`Round ${e.round}`, { x: -1.2, y: 0.5 }, 0.7);
          break;
        default:
          break;
      }
    }
  }

  private say(text: string, at: Vec, size: number) {
    this.shout = { text, at: { x: at.x + 0.6, y: at.y }, lift: 3.6, age: 0, size };
  }

  /** Moves the effects on by real time. */
  advance(dt: number, state: ArenaState) {
    this.slow = Math.max(0, this.slow - dt);
    for (const d of this.dust) d.age += dt / DUST_LIFE;
    this.dust = this.dust.filter((d) => d.age < 1);
    for (const t of this.tosses) t.age += dt / TOSS_TIME;
    this.tosses = this.tosses.filter((t) => t.age < 1);
    if (this.shout) {
      this.shout.age += dt / SHOUT_LIFE;
      if (this.shout.age >= 1 && state.outcome === null) this.shout = null;
    }
    if (this.whoosh) {
      this.whoosh.age += dt / WHOOSH_LIFE;
      if (this.whoosh.age >= 1) this.whoosh = null;
    }
    if (this.dash) {
      if (state.player.dashing > 0) this.dash.to = { ...state.player.at };
      else this.dash.strength -= dt / 0.3;
      if (this.dash.strength <= 0) this.dash = null;
    }
    if (this.caughtFor >= 0) this.caughtFor += dt;
    const p = state.player;
    const running = Math.hypot(p.velocity.x, p.velocity.y) > 2 && p.dashing <= 0 && !state.outcome;
    this.stride -= dt;
    if (running && this.stride <= 0 && !this.reduced) {
      this.stride = 0.24;
      this.dust.push({ at: { x: p.at.x - p.velocity.x * 0.05, y: p.at.y - p.velocity.y * 0.05 }, age: 0.35, size: 0.55 });
    }
  }

  frame(state: ArenaState, time: number): SceneFrame {
    const effects: EffectsView = { ...noEffects(), dust: this.dust.map((d) => ({ ...d })), shout: this.shout ? { ...this.shout, age: Math.min(this.shout.age, 0.6) } : null };
    if (this.caughtFor >= 0) effects.blackout = Math.min(1, Math.max(0, (this.caughtFor - 0.5) / 0.8));
    effects.flying = this.tosses.map((t) => ({ at: { x: t.from.x + (t.to.x - t.from.x) * t.age, y: t.from.y + (t.to.y - t.from.y) * t.age }, lift: 0.6 + 2 * Math.sin(Math.PI * t.age), spin: t.age * 8 }));
    const arena: ArenaView = {
      target: targetOf(state),
      dash: this.dash ? { ...this.dash } : null,
      whoosh: this.whoosh ? { ...this.whoosh } : null,
      slow: this.reduced ? 0 : Math.min(1, this.slow / 0.15),
      still: this.reduced,
    };
    return {
      time,
      board: this.board(state),
      kid: this.caughtFor >= 0.35 ? null : kidOf(state, time, this.reduced),
      rabbits: [rabbitOf(state, time, this.reduced)],
      marks: noMarks(),
      effects,
      // The camera never moves in the Arena: a steady pit is easier on the eyes and on the aim.
      zoom: { factor: 1, focus: { x: 0, y: 0 } },
      arena,
    };
  }

  /** The floor: open and caved burrows, patches still holding a carrot, and tossed carrots that have landed. */
  private board(state: ArenaState): BoardView {
    const landing = new Set(this.tosses.map((t) => `${t.to.x},${t.to.y}`));
    return {
      radius: ARENA_PIT,
      rocks: [],
      burrows: state.burrows.filter((b) => b.open).map((b) => b.at),
      caved: state.burrows.filter((b) => !b.open).map((b) => b.at),
      tunnels: [],
      patches: state.patches.filter((p) => p.full).map((p) => p.at),
      stones: [],
      carrots: state.carrots.filter((c) => !landing.has(`${c.x},${c.y}`)),
      layout: "tactics",
    };
  }
}

function targetOf(state: ArenaState): ArenaView["target"] {
  const r = state.rabbit;
  if (r.phase === "crouch") return { at: r.target, from: r.at, bloom: r.clock / r.length, fall: 0, radius: TARGET_RADIUS };
  if (r.phase === "leap") return { at: r.target, from: r.from, bloom: 1, fall: r.clock / r.length, radius: TARGET_RADIUS };
  return null;
}

function kidOf(state: ArenaState, time: number, reduced: boolean): KidView {
  const p = state.player;
  const r = state.rabbit;
  const speed = Math.hypot(p.velocity.x, p.velocity.y);
  const threatened = (r.phase === "crouch" || r.phase === "leap") && Math.hypot(p.at.x - r.target.x, p.at.y - r.target.y) < TARGET_RADIUS * 1.6;
  const toRabbit = { x: r.at.x - p.at.x, y: r.at.y - p.at.y };
  const d = Math.hypot(toRabbit.x, toRabbit.y) || 1;
  const pose: KidView["pose"] = p.hidden ? "hidden" : state.outcome === "survived" ? "cheer" : p.dashing > 0 ? "dash" : speed > 0.5 ? "run" : threatened ? "cower" : "stand";
  return {
    at: { ...p.at },
    // A running kid bobs with each stride, in step with the legs.
    lift: pose === "run" && !reduced ? 0.07 * Math.abs(Math.sin(time * 13)) : 0,
    mood: state.outcome === "survived" ? "joy" : threatened ? "scared" : "brave",
    pose,
    facing: p.facing,
    hat: true,
    // Always an eye on the rabbit.
    look: { x: (toRabbit.x / d) * p.facing, y: -toRabbit.y / d },
    squash: p.dashing > 0 ? 0.92 : 1,
  };
}

function rabbitOf(state: ArenaState, time: number, reduced: boolean): RabbitView {
  const r = state.rabbit;
  const k = Math.min(1, r.clock / Math.max(1e-6, r.length));
  const toKid = { x: state.player.at.x - r.at.x, y: state.player.at.y - r.at.y };
  const d = Math.hypot(toKid.x, toKid.y) || 1;
  const base: RabbitView = {
    at: { ...r.at },
    lift: 0,
    temperament: r.temperament,
    pose: "sit",
    facing: r.facing,
    menace: 0.3,
    squash: 1,
    mouth: 0,
    earsBack: 0,
    flight: 0,
    flat: 0,
    look: { x: (toKid.x / d) * r.facing, y: -toKid.y / d },
    hat: false,
  };
  switch (r.phase) {
    case "hop":
      return { ...base, lift: reduced ? 0 : 0.6 * Math.sin(Math.PI * k), squash: 1 + 0.08 * Math.sin(Math.PI * k), menace: 0.25 };
    case "tense": {
      // Stops dead and stares, its back end wiggling.
      const wiggle = reduced ? 0 : Math.sin(time * 38) * 0.04 * k;
      return { ...base, at: { x: r.at.x + wiggle, y: r.at.y }, menace: 0.5 + 0.3 * k, earsBack: 0.35 * k, squash: 1 - 0.06 * k };
    }
    case "crouch":
      return { ...base, pose: "crouch", menace: 1, earsBack: 0.7 + 0.3 * k, mouth: 0.25 * k, squash: 1 - 0.3 * Math.min(1, k * 2.5) };
    case "leap": {
      const length = Math.hypot(r.target.x - r.from.x, r.target.y - r.from.y);
      const arc = reduced ? 0 : 1.1 + 0.3 * length;
      return { ...base, pose: "leap", lift: arc * Math.sin(Math.PI * k), flight: k, menace: 1, mouth: 0.95, earsBack: 1, look: { x: r.facing * 0.3, y: 0.6 } };
    }
    case "odds":
      return r.chained ? { ...base, menace: 0.85, earsBack: 0.5, squash: 0.92 } : { ...base, menace: 0.5, squash: 1 - 0.1 * (1 - k) };
    case "eat":
      return { ...base, pose: "eat", menace: 0, look: { x: 0.3, y: 0.4 } };
    case "rest":
      return { ...base, menace: 0.15, look: { x: -r.facing * 0.5, y: 0.2 } };
    default:
      return base;
  }
}
