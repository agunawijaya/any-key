import type { Battle, ShotRecord, Side } from "@/lib/hold-the-hill/battle";
import { campFor, choose, CREW } from "../scene/camp";
import type { CompanyState } from "../scene/company";
import type { Diorama, SceneFrame, ShellInFlight, Smoulder } from "../scene/diorama";
import type { Theme } from "../scene/palette";

/*
 * Turns the engine's shots into something to watch. The engine settles a
 * shot at once; the director plays it out on the scene's clock: the gun
 * recoils and smokes, the shell flies its steps at the 1982 program's
 * pace, the ground opens where it lands (or the battery goes up), the men
 * nearest a near miss go down where they stood, and then a man with his
 * pack walks out of the back of each camp. Until a shot has played out the
 * picture shows the battle as it was before it.
 */

/** The 1982 program drew a few dozen steps of a flight a second on a 4.77 MHz PC; this keeps that pace. */
export const STEPS_PER_SECOND = 24;
/** Pause after a shell lands, to see where it fell, before the turn passes and the deserters go. */
const AFTER_LANDING = 1.3;
/** Deserters set off one after another, not in step. */
const DESERTER_GAP = 0.6;

type Playing = { shot: ShotRecord; after: Battle; start: number; landed: boolean; done: () => void };

/** Who of a company is still here, who fell and who walked off, by camp slot. */
type Muster = { present: boolean[]; fallen: { slot: number; at: number }[]; deserters: { slot: number; start: number }[] };

/** Moments worth a sound: a gun firing (with how long its shell will fly) and how the shell came down. */
export type SoundCue = { kind: "fire"; seconds: number } | { kind: "crater" | "near-miss" | "hit" | "lost" };

/** What the camera should be looking at just now. */
export type Cue = { kind: "aim"; side: Side } | { kind: "flight"; x: number; y: number; side: Side } | { kind: "impact"; x: number; y: number; side: Side };

export class Director {
  private shown: Battle;
  private heightsVersion = 0;
  private musters: [Muster, Muster];
  private firedAt: [number | null, number | null] = [null, null];
  private destroyed: [boolean, boolean] = [false, false];
  private craters: Smoulder[] = [];
  private playing: Playing | null = null;
  private impact: { x: number; y: number; side: Side; until: number } | null = null;
  private guide: [{ x: number; y: number }[] | null, { x: number; y: number }[] | null] = [null, null];
  /** What the player is dialling in before firing, so the barrel follows the numbers. */
  pendingAim: [number | null, number | null] = [null, null];
  /** Told of every moment worth a sound. */
  onCue: (cue: SoundCue) => void = () => undefined;

  constructor(
    battle: Battle,
    private readonly diorama: Diorama,
    now = 0,
  ) {
    this.shown = battle;
    this.musters = [this.muster(battle, 0, now), this.muster(battle, 1, now)];
  }

  /** A new battle on a new field. */
  reset(battle: Battle, now: number) {
    this.shown = battle;
    this.heightsVersion += 1;
    this.musters = [this.muster(battle, 0, now), this.muster(battle, 1, now)];
    this.firedAt = [null, null];
    this.destroyed = [false, false];
    this.craters = [];
    this.playing = null;
    this.impact = null;
    this.guide = [null, null];
    this.diorama.newField();
  }

  /** A full camp, less whoever the program has already sent off before the first shot. */
  private muster(battle: Battle, side: Side, now: number): Muster {
    const muster: Muster = { present: this.campOf(battle, side).slots.map(() => true), fallen: [], deserters: [] };
    this.desertTo(battle, side, muster, battle.men[side], now);
    return muster;
  }

  private campOf(battle: Battle, side: Side) {
    const { bases, shelves } = battle.field;
    return campFor(side, bases[side], side === 0 ? [1, shelves[0]] : [shelves[1], 320]);
  }

  get busy() {
    return this.playing !== null;
  }

  /** The ground as the picture shows it just now: changed the moment a shell lands. */
  get field() {
    const p = this.playing;
    return p?.landed ? p.after.field : this.shown.field;
  }

  /** Starts playing a shot; `done` is called when it has played out and the next turn may begin. */
  play(shot: ShotRecord, after: Battle, now: number, done: () => void) {
    this.playing = { shot, after, start: now, landed: false, done };
    this.impact = null;
    this.firedAt[shot.side] = now;
    this.diorama.fireGun(shot.side, this.shown.field, shot.misfire ? 90 : shot.angle);
    this.onCue({ kind: "fire", seconds: shot.steps.length / STEPS_PER_SECOND });
  }

  /** Moves the shot along to `now`, landing it when its time comes. */
  advance(now: number) {
    const p = this.playing;
    if (!p) return;
    const flightSeconds = p.shot.steps.length / STEPS_PER_SECOND;
    if (!p.landed && now - p.start >= flightSeconds) {
      p.landed = true;
      this.land(p, now);
    }
    if (p.landed && now - p.start >= flightSeconds + AFTER_LANDING) {
      this.shown = p.after;
      this.guide[p.shot.side] = p.shot.steps.map((s) => ({ x: s.x, y: s.y }));
      // Whoever left the camps between turns walks off now, from the back.
      if (!p.after.outcome) for (const side of [0, 1] as const) this.desertTo(p.after, side, this.musters[side], p.after.men[side], now);
      this.playing = null;
      p.done();
    }
  }

  private land(p: Playing, now: number) {
    const { end } = p.shot;
    if (end.kind === "lost") {
      this.onCue({ kind: "lost" });
      return;
    }
    const ground = p.after.field.heights[Math.round(Math.min(320, Math.max(1, end.x)))];
    this.impact = { x: end.x, y: ground, side: p.shot.side, until: now + AFTER_LANDING };
    if (end.kind === "miss") {
      if (end.crater) {
        this.heightsVersion += 1;
        this.craters.push({ column: end.x, since: now });
      }
      this.diorama.bursts.crater(end.x, ground);
      if (end.nearMiss && end.nearMiss.killed > 0) this.strikeDown(p.after, p.shot.side === 0 ? 1 : 0, end.x, end.nearMiss.killed, now);
    }
    const loser = p.after.outcome?.loser;
    this.onCue({ kind: loser !== undefined ? "hit" : end.kind === "miss" && end.nearMiss ? "near-miss" : "crater" });
    if (loser !== undefined) {
      this.destroyed[loser] = true;
      // The gun's crew go down with it.
      const muster = this.musters[loser];
      for (let slot = 0; slot < CREW; slot++) {
        if (!muster.present[slot]) continue;
        muster.present[slot] = false;
        muster.fallen.push({ slot, at: now + slot * 0.08 });
      }
      const base = p.after.field.bases[loser];
      this.diorama.bursts.hit(base, p.after.field.heights[base]);
    }
  }

  /** A near miss: the men standing nearest the burst go down where they stood. */
  private strikeDown(battle: Battle, side: Side, column: number, killed: number, now: number) {
    const muster = this.musters[side];
    const struck = choose(this.campOf(battle, side), muster.present, killed, { kind: "burst", column });
    struck.forEach((slot, i) => {
      muster.present[slot] = false;
      muster.fallen.push({ slot, at: now + 0.05 + (i % 6) * 0.06 });
    });
  }

  /** Brings a camp down to `men`: the difference walk off from the back, one after another. */
  private desertTo(battle: Battle, side: Side, muster: Muster, men: number, now: number) {
    const here = muster.present.filter(Boolean).length;
    if (men >= here) return;
    choose(this.campOf(battle, side), muster.present, here - men, { kind: "desert" }).forEach((slot, i) => {
      muster.present[slot] = false;
      muster.deserters.push({ slot, start: now + 0.3 + i * DESERTER_GAP });
    });
  }

  /** Where the camera should look at `now`. */
  cue(now: number): Cue {
    const p = this.playing;
    if (p && !p.landed) {
      const shell = shellAt(p, now);
      return { kind: "flight", x: shell.x, y: shell.y, side: p.shot.side };
    }
    if (this.impact && now < this.impact.until) return { kind: "impact", x: this.impact.x, y: this.impact.y, side: this.impact.side };
    return { kind: "aim", side: p ? p.shot.side : this.shown.turn };
  }

  /** The picture at `now`. */
  frame(now: number, theme: Theme, reduced: boolean, showGuide: boolean): SceneFrame {
    const p = this.playing;
    // The ground changes the moment the shell lands; the turn waits for the shot to play out.
    const field = p?.landed ? p.after.field : this.shown.field;
    const companies = ([0, 1] as const).map((side): CompanyState => {
      const muster = this.musters[side];
      return {
        side,
        base: field.bases[side],
        shelf: side === 0 ? [1, field.shelves[0]] : [field.shelves[1], 320],
        present: muster.present,
        fallen: muster.fallen.filter((b) => now >= b.at),
        deserters: muster.deserters.filter((d) => now - d.start < 120),
        aim: this.aimOf(side),
        firedAt: this.firedAt[side],
        destroyed: this.destroyed[side],
        wind: this.shown.wind,
      };
    }) as [CompanyState, CompanyState];
    const turn = p ? p.shot.side : this.shown.turn;
    return {
      theme,
      time: now,
      reduced,
      field: { heights: field.heights, original: field.original, bases: field.bases, shelves: field.shelves, version: this.heightsVersion },
      companies,
      wind: this.shown.wind,
      shell: p && !p.landed ? shellAt(p, now) : null,
      guide: showGuide && !p ? this.guide[turn] : null,
      craters: this.craters,
    };
  }

  /** The angle on each gun's dial: what it last fired at, or a resting 30 degrees. */
  private aimOf(side: Side) {
    const p = this.playing;
    if (p && p.shot.side === side) return p.shot.misfire ? 90 : p.shot.angle;
    return this.pendingAim[side] ?? this.shown.lastAim[side]?.angle ?? 30;
  }
}

/** Where the shell is between two of its steps, with the last stretch of its path as a trail. */
function shellAt(p: Playing, now: number): ShellInFlight {
  const steps = p.shot.steps;
  const at = Math.max(0, (now - p.start) * STEPS_PER_SECOND);
  const i = Math.min(steps.length - 1, Math.floor(at));
  const j = Math.min(steps.length - 1, i + 1);
  const t = at - i;
  const x = steps[i].x + (steps[j].x - steps[i].x) * t;
  const y = steps[i].y + (steps[j].y - steps[i].y) * t;
  const trail = steps.slice(Math.max(0, i - 16), i + 1).map((s) => ({ x: s.x, y: s.y }));
  trail.push({ x, y });
  return { x, y, trail };
}
