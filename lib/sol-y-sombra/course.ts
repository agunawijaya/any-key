import { createRng, type Rng } from "@/lib/kit/rng";
import { drawBull, hasHabit, type BullBill } from "./bulls";
import { QUALITIES, type Work } from "./rules";
import { award, awardOdds, type Cap, type Tier } from "./verdict";

/*
 * One Course Camarguaise: a bull with five attributes on its horns (the
 * rosette, two tassels, two strings), taken in that order, and a quarter
 * of an hour of rasets to take them in. Each raset the player picks a
 * line (the Arena times the sweep and the vault as well); the engine rolls
 * the snatch, whether the bull catches him at the boards, and whether it
 * follows him hard into them. Every attribute carries a prize in points,
 * and the prizes on those still on the horns rise each raset nobody takes
 * one, as the sponsors add to them. The bull is never harmed.
 *
 * Pure and seeded, like the corrida: the cards show exactly what is rolled.
 */

export type AttributeKind = "cocarde" | "gland" | "ficelle";

export type Attribute = { kind: AttributeKind; name: string; prize: number; takenOn: number | null };

export type RasetId = "tight" | "long" | "called";

export type RasetSpec = {
  id: RasetId;
  name: string;
  line: string;
  /** The chance of the snatch at the rosette, for an honest bull and a fair tourneur. */
  snatch: number;
  /** The chance the bull catches him at the boards. */
  caught: number;
  /** What the crowd makes of the run itself, snatch or not. */
  daring: number;
};

export const RASETS: Record<RasetId, RasetSpec> = {
  tight: {
    id: "tight",
    name: "Tight raset",
    line: "Cut across close in front of the horns: the best chance at the attribute, and the bull right at your heels to the boards.",
    snatch: 0.52,
    caught: 0.1,
    daring: 0.7,
  },
  long: {
    id: "long",
    name: "Long raset",
    line: "A wide curve from far out, the hook at full stretch. Safer, and a smaller chance.",
    snatch: 0.3,
    caught: 0.035,
    daring: 0.25,
  },
  called: {
    id: "called",
    name: "On the tourneur's call",
    line: "Your tourneur sets the bull square to your line: it is as good as he is.",
    snatch: 0.42,
    caught: 0.06,
    daring: 0.45,
  },
};

export const RASET_LIST: RasetId[] = ["tight", "long", "called"];

/** A quarter of an hour on the sand: this many rasets, give or take the time the bull spends at the boards. */
export const RASETS_PER_COURSE = 8;

/** Prizes in points when the bull comes in, and what the sponsors add to each one still on the horns after a raset that takes nothing. */
const PRIZE: Record<AttributeKind, number> = { cocarde: 10, gland: 12, ficelle: 15 };
const SPONSORS = 2;

/** The rosette is easiest; the tassels sit lower and the strings are wound tight. */
const REACH: Record<AttributeKind, number> = { cocarde: 1, gland: 0.85, ficelle: 0.7 };

/** A tourneur's work on the call (masterly to poor), and on the other lines, where he only helps. */
const CALL: Record<Work, number> = { 1: 1.3, 2: 1.15, 3: 1, 4: 0.88, 5: 0.75 };
const HELP: Record<Work, number> = { 1: 1.1, 2: 1.05, 3: 1, 4: 0.96, 5: 0.92 };
/** And how well he draws the bull off a raseteur at the boards. */
const COVER: Record<Work, number> = { 1: 0.82, 2: 0.9, 3: 1, 4: 1.08, 5: 1.16 };

/** How often each kind of bull follows a raset hard into the boards. */
const CHASE: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 1.6, 2: 1.3, 3: 1, 4: 0.7, 5: 0.45 };

export type RasetResult = {
  kind: "raset";
  line: RasetId;
  number: number;
  side: "left" | "right";
  /** The attribute the raset went for. */
  target: AttributeKind;
  odds: { snatch: number; caught: number };
  outcome: "snatched" | "missed" | "caught";
  /** Points won, if the snatch came off. */
  prize: number;
  /** The bull followed him hard into the boards. */
  coup: boolean;
  /** The bull went over the barrier after him: rare, and once a course at most. */
  leap: boolean;
};

export type CourseEnding = "time" | "stripped" | "retired";

export type CourseVerdict = { total: number; cap: Cap; odds: [number, number, number, number]; needle: number; tier: Tier };

export type CourseSetup = { bull?: BullBill; tourneur?: Work };

export type CourseMeter = { prizes: number; daring: number; bull: number; courage: number };

export class Course {
  readonly bull: BullBill;
  readonly tourneur: Work;
  readonly attributes: Attribute[];
  phase: "raset" | "verdict" = "raset";
  rasets = 0;
  points = 0;
  catches = 0;
  coups = 0;
  leapt = false;
  ending: CourseEnding | null = null;
  verdict: CourseVerdict | null = null;
  readonly meter: CourseMeter = { prizes: 0, daring: 0, bull: 0, courage: 0 };
  readonly history: RasetResult[] = [];
  private readonly rng: Rng;

  constructor(seed: string | number, setup: CourseSetup = {}) {
    this.rng = createRng(seed);
    this.bull = setup.bull ?? drawBull(this.rng);
    this.tourneur = setup.tourneur ?? (this.rng.int(2, 4) as Work);
    this.attributes = [
      { kind: "cocarde", name: "The rosette", prize: PRIZE.cocarde, takenOn: null },
      { kind: "gland", name: "The left tassel", prize: PRIZE.gland, takenOn: null },
      { kind: "gland", name: "The right tassel", prize: PRIZE.gland, takenOn: null },
      { kind: "ficelle", name: "The first string", prize: PRIZE.ficelle, takenOn: null },
      { kind: "ficelle", name: "The second string", prize: PRIZE.ficelle, takenOn: null },
    ];
    this.meter.bull = QUALITIES[this.bull.quality].credit;
  }

  /** The next attribute a raset goes for, or null once the horns are bare. */
  get target(): Attribute | null {
    return this.attributes.find((a) => a.takenOn === null) ?? null;
  }

  get taken() {
    return this.attributes.filter((a) => a.takenOn !== null).length;
  }

  /** Rasets alternate the bull's sides, starting on his right. */
  get nextSide(): "left" | "right" {
    return this.rasets % 2 === 0 ? "right" : "left";
  }

  get rasetsLeft() {
    return RASETS_PER_COURSE - this.rasets;
  }

  /**
   * The odds of a raset on the next run, exactly as rolled. `sweep` scales
   * the snatch and `escape` the catch: the Arena's measure of how well the
   * hook and the vault were timed (1 in Classic).
   */
  rasetOdds(line: RasetId, sweep = 1, escape = 1) {
    const spec = RASETS[line];
    const target = this.target;
    const number = this.rasets + 1;
    const bull = this.bull;
    const q = QUALITIES[bull.quality];
    let snatch = spec.snatch * (target ? REACH[target.kind] : 0) / q.hold;
    snatch *= line === "called" ? CALL[this.tourneur] : HELP[this.tourneur];
    // The bull tires a little, and the raseteurs learn its ways.
    snatch *= 1 + 0.03 * (number - 1);
    if (hasHabit(bull, "tires-early") && number > 3) snatch *= 1 + 0.05 * (number - 3);
    if (hasHabit(bull, "fixes-on-cape") && line === "called") snatch *= 1.2;
    if (hasHabit(bull, "guards-head")) snatch *= 0.75;
    if (hasHabit(bull, "stops-short")) snatch *= 0.85;
    if (hasHabit(bull, "straight-charger")) snatch *= 1.1;

    let caught = spec.caught * q.danger * COVER[this.tourneur];
    const side = this.nextSide;
    if ((hasHabit(bull, "hooks-left") && side === "left") || (hasHabit(bull, "hooks-right") && side === "right")) caught *= 1.35;
    if (hasHabit(bull, "charges-late") && number <= 2) caught *= 1.3;
    if (hasHabit(bull, "keeps-strength")) caught *= 1.1;
    if (hasHabit(bull, "barrier-hunter")) caught *= 1.2;
    if (hasHabit(bull, "quick-to-turn")) caught *= 1.25;
    if (this.catches > 0) caught *= 1.35;
    // He can only be caught if the bull follows him to the boards, and not if it goes over them after him.
    return { snatch: Math.min(0.92, snatch * sweep), caught: Math.min(0.6, caught * escape, 0.95 * this.chase * (1 - this.leapChance)) };
  }

  /** How often a bull that follows a raseteur to the boards goes over them after him: only a great bull or a barrier-hunter, and once a course. */
  get leapChance() {
    if (this.leapt || !(hasHabit(this.bull, "barrier-hunter") || this.bull.quality <= 2)) return 0;
    return hasHabit(this.bull, "barrier-hunter") ? 0.12 : 0.05;
  }

  /** How often the bull follows a raset hard into the boards. */
  get chase() {
    let chance = 0.3 * CHASE[this.bull.quality];
    if (hasHabit(this.bull, "barrier-hunter")) chance *= 2;
    if (hasHabit(this.bull, "keeps-strength")) chance *= 1.3;
    return Math.min(0.85, chance);
  }

  /** What a snatch would win on the next raset. */
  get prize() {
    return this.target?.prize ?? 0;
  }

  /** The raset under way, between its moments (the Arena rolls each as the player presses). */
  private pending: { line: RasetId; side: "left" | "right"; target: Attribute; odds: { snatch: number; caught: number }; coup: boolean; leap: boolean; snatched: boolean | null } | null = null;

  /**
   * A raset in one go (Classic, and the bots): the bull's run, the snatch,
   * the boards. The Arena calls the three moments one by one.
   */
  raset(line: RasetId, sweep = 1, escape = 1): RasetResult {
    this.beginRaset(line);
    this.sweepHook(sweep);
    return this.finishRaset(escape);
  }

  /**
   * The run begins: whether the bull will follow him hard into the boards,
   * and whether it will then go over them after him, is the bull's own
   * nature, rolled first (the ring lays out the run to suit).
   */
  beginRaset(line: RasetId) {
    const target = this.target;
    if (this.phase !== "raset" || !target || this.pending) throw new Error(`no raset while ${this.phase}`);
    const odds = this.rasetOdds(line);
    const leapChance = this.leapChance;
    const coup = this.rng.float() < this.chase;
    const leap = coup && leapChance > 0 && this.rng.float() < leapChance;
    this.pending = { line, side: this.nextSide, target, odds, coup, leap, snatched: null };
    return { coup, leap, target: target.kind };
  }

  /** The hook across the forehead: `sweep` is the Arena's timing (1 in Classic). */
  sweepHook(sweep = 1) {
    const p = this.pending;
    if (!p || p.snatched !== null) throw new Error("no hook to sweep");
    p.snatched = this.rng.float() < Math.min(0.92, p.odds.snatch * sweep);
    return p.snatched;
  }

  /**
   * Over the barrier: caught only if the bull followed him to the boards and
   * stays this side of them (the chance on the card is the whole of it, so
   * it is rolled against those).
   */
  finishRaset(escape = 1): RasetResult {
    const p = this.pending;
    if (!p || p.snatched === null) throw new Error("the raset isn't at the boards");
    this.pending = null;
    const leap = p.leap;
    const atTheBoards = this.chase * (1 - this.leapChance);
    const caughtChance = Math.min(0.6, p.odds.caught * escape, 0.95 * atTheBoards);
    const caught = p.coup && !leap && this.rng.float() < Math.min(0.95, caughtChance / Math.max(0.05, atTheBoards));
    this.rasets += 1;
    this.meter.daring += RASETS[p.line].daring;
    let prize = 0;
    if (p.snatched) {
      prize = p.target.prize;
      p.target.takenOn = this.rasets;
      this.points += prize;
      this.meter.prizes = this.points * 0.22;
    } else {
      for (const a of this.attributes) if (a.takenOn === null) a.prize += SPONSORS;
    }
    if (p.coup) {
      this.coups += 1;
      this.meter.bull += 0.6;
    }
    if (leap) {
      this.leapt = true;
      this.meter.bull += 2;
    }
    if (caught) {
      this.catches += 1;
      this.meter.courage += this.catches >= 2 ? -2 : 1.5;
    }
    const outcome: RasetResult["outcome"] = caught ? "caught" : p.snatched ? "snatched" : "missed";
    const result: RasetResult = { kind: "raset", line: p.line, number: this.rasets, side: p.side, target: p.target.kind, odds: { snatch: p.odds.snatch, caught: caughtChance }, outcome, prize, coup: p.coup, leap };
    this.history.push(result);
    if (this.catches >= 2) this.end("retired");
    else if (!this.target) this.end("stripped");
    else if (this.rasets >= RASETS_PER_COURSE) this.end("time");
    return result;
  }

  private end(ending: CourseEnding) {
    this.ending = ending;
    this.phase = "verdict";
  }

  /** A bull that kept its rosette and drove into the boards again and again goes home to the band. */
  get honoured() {
    return this.ending !== null && this.attributes[0].takenOn === null && this.coups >= 2;
  }

  get cap(): Cap {
    return this.ending === "retired" ? 1 : 3;
  }

  get total() {
    const m = this.meter;
    return m.prizes + m.daring + m.bull + m.courage;
  }

  verdictOdds() {
    return awardOdds(this.total, this.cap);
  }

  /** The crowd's one roll, as in the corrida. */
  decide(): CourseVerdict {
    if (this.verdict) return this.verdict;
    const total = this.total;
    const cap = this.cap;
    const { needle, tier } = award(total, this.rng.float(), cap);
    this.verdict = { total, cap, odds: awardOdds(total, cap), needle, tier };
    return this.verdict;
  }
}
