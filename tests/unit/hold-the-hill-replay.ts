import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { msBasicRandom, randomizeSeed, subscript } from "@/lib/hold-the-hill/basic";
import { fire, nextFirstSide, startBattle, startWar1982, type Battle, type Side, type WindChoice } from "@/lib/hold-the-hill/battle";
import type { FlightEnd } from "@/lib/hold-the-hill/flight";
import { RULES_1982 } from "@/lib/hold-the-hill/rules";

/*
 * Replays the unmodified 1982 program's recorded runs (tests/fixtures/hold-the-hill-1982.json, made in PC-BASIC)
 * through the engine and reports every disagreement. Shared by the test and by scripts/check-hold-the-hill.ts.
 * Fixture hex strings are IEEE bit patterns of the program's single-precision values.
 */

type Hex = string;
type FixtureShot = {
  side: number;
  entered: [string, string];
  w: number;
  wCalc?: number;
  men: [number, number];
  menAfter: [number, number];
  misfire: boolean;
  end: string;
  stepCount: number;
  steps?: (string | number)[][];
  crater?: { x: number; before: Hex; after: Hex };
  near?: { d9: number; menAfter: number; dist: string };
};
type FixtureBattle = {
  field: { x1: number; x2: number; l1: number; l2: number; hgt1: [string, Hex]; hgt2: [string, Hex]; x3: number; peakAtDraw: [string, Hex]; branch: string };
  windFirst: { wind: [string, Hex]; w: number };
  shots: FixtureShot[];
  h?: Hex;
  end?: { kind: string; t1: [number, number]; men: [number, number] };
};
type FixtureRun = { wind: "fixed" | "varying"; level: number; battles: FixtureBattle[] };
type FixtureSeed = {
  rng: { first40: [string, Hex][] };
  n520: { rndInt: number };
  h: Hex;
  runs: Record<string, FixtureRun>;
};
export type Fixture = { seeds: Record<string, FixtureSeed> };

export const FIXTURE_SEEDS = Array.from({ length: 15 }, (_, i) => 96 + i);

export function loadFixture(): Fixture {
  return JSON.parse(readFileSync(resolve(process.cwd(), "tests/fixtures/hold-the-hill-1982.json"), "utf8")) as Fixture;
}

export type Report = {
  problems: string[];
  shots: number;
  sameFlightShape: number;
  shotsWithSteps: number;
  sameSubscripts: number;
  xDiffs: number[];
  yDiffs: number[];
  battles: number;
  nextShooterChecked: number;
  nextShooterMatches: number;
};

export function emptyReport(): Report {
  return { problems: [], shots: 0, sameFlightShape: 0, shotsWithSteps: 0, sameSubscripts: 0, xDiffs: [], yDiffs: [], battles: 0, nextShooterChecked: 0, nextShooterMatches: 0 };
}

export function mergeReports(reports: Report[]): Report {
  const total = emptyReport();
  for (const r of reports) {
    total.problems.push(...r.problems);
    total.xDiffs.push(...r.xDiffs);
    total.yDiffs.push(...r.yDiffs);
    for (const key of ["shots", "sameFlightShape", "shotsWithSteps", "sameSubscripts", "battles", "nextShooterChecked", "nextShooterMatches"] as const) total[key] += r[key];
  }
  return total;
}

const scratch = new DataView(new ArrayBuffer(4));
function single(hex: Hex): number {
  scratch.setUint32(0, parseInt(hex, 16));
  return scratch.getFloat32(0);
}
const hexRow = (hex: Hex): number[] => (hex.match(/.{8}/g) ?? []).map(single);

/** Difference relative to the recorded value, measured against at least 1 so values near zero are not magnified. */
const relative = (actual: number, expected: number) => Math.abs(actual - expected) / Math.max(1, Math.abs(expected));

const TOLERANCE = 1e-4;

class Judge {
  constructor(
    readonly where: string,
    private readonly report: Report,
  ) {}
  same(what: string, actual: unknown, expected: unknown): boolean {
    const ok = actual === expected;
    if (!ok) this.report.problems.push(`${this.where} ${what}: engine ${String(actual)}, program ${String(expected)}`);
    return ok;
  }
  close(what: string, actual: number, expected: number): boolean {
    const ok = relative(actual, expected) <= TOLERANCE;
    if (!ok) this.report.problems.push(`${this.where} ${what}: engine ${actual}, program ${expected}`);
    return ok;
  }
  closeAll(what: string, actual: ArrayLike<number>, expected: number[], offset = 0): void {
    expected.forEach((value, i) => this.close(`${what}[${i}]`, actual[offset + i], value));
  }
}

type ExpectedEnd = { kind: FlightEnd["kind"]; crater: boolean | null; nearMiss: boolean | null; decisive: boolean };

function expectedEnd(name: string): ExpectedEnd {
  if (name === "LOST") return { kind: "lost", crater: null, nearMiss: null, decisive: false };
  if (name === "OWN") return { kind: "own-base", crater: null, nearMiss: null, decisive: false };
  if (name === "ENEMY") return { kind: "direct-hit", crater: null, nearMiss: null, decisive: false };
  if (name === "NEARHIT") return { kind: "miss", crater: null, nearMiss: true, decisive: true };
  return { kind: "miss", crater: !name.startsWith("NOCRATER"), nearMiss: !name.endsWith("-FAR"), decisive: false };
}

function checkField(judge: Judge, battle: Battle, expected: FixtureBattle, fullHeights: Hex | undefined): void {
  const { field } = battle;
  const f = expected.field;
  judge.same("left gun", field.bases[0], f.l1);
  judge.same("right gun", field.bases[1], f.l2);
  judge.same("left shelf end", field.shelves[0], f.x1);
  judge.same("right shelf start", field.shelves[1], f.x2);
  judge.same("peak column", field.peak.x, f.x3);
  judge.close("peak height", field.peak.height, single(f.peakAtDraw[1]));
  judge.close("left shelf height", field.original[1], single(f.hgt1[1]));
  judge.close("right shelf height", field.original[320], single(f.hgt2[1]));
  judge.same("shape", field.shape, f.branch === "SLOPE" ? "slope" : "hill");
  judge.close("base wind", battle.baseWind, single(expected.windFirst.wind[1]));
  judge.same("first wind", battle.wind, expected.windFirst.w);
  if (fullHeights) {
    judge.same("column 0", field.original[0], 0);
    judge.closeAll("ground", field.original, hexRow(fullHeights).slice(1), 1);
  }
}

function checkCrater(judge: Judge, before: Battle, after: Battle, end: FlightEnd, expected: FixtureShot): void {
  const crater = end.kind === "miss" ? end.crater : null;
  if (!crater || !expected.crater) return;
  judge.same("crater column", crater.drops[3].index, expected.crater.x);
  const first = crater.drops[0].index;
  judge.closeAll("ground before crater", before.field.heights, hexRow(expected.crater.before), first);
  judge.closeAll("ground after crater", after.field.heights, hexRow(expected.crater.after), first);
}

function checkNearMiss(judge: Judge, after: Battle, end: FlightEnd, expected: FixtureShot, foe: Side): void {
  if (!expected.near) return;
  const near = end.kind === "miss" ? end.nearMiss : null;
  if (!near) {
    judge.same("near miss present", false, true);
    return;
  }
  judge.same("men killed", near.killed, expected.near.d9);
  judge.same("men left", after.shots[after.shots.length - 1].menAfter[foe], expected.near.menAfter);
  // The distance is a small difference between two positions near 30 to 300, each good to about 2e-5 of itself,
  // so it is held to that scale and not to the difference's own size.
  const scale = end.kind === "miss" ? end.x : 1;
  judge.same("miss distance", Math.abs(near.distance - Number(expected.near.dist)) <= TOLERANCE * scale, true);
}

type Steps = { x: number; y: number; subscript: number; ground: number }[];

function expectedSteps(rows: (string | number)[][]): Steps {
  return rows.map((row) => {
    // The fixed-wind runs also carry each number's decimal text, so their rows are two columns longer.
    const [xHex, yHex, sub, groundHex] = row.length === 6 ? [row[1], row[3], row[4], row[5]] : row;
    return { x: single(String(xHex)), y: single(String(yHex)), subscript: Number(sub), ground: single(String(groundHex)) };
  });
}

function checkSteps(judge: Judge, report: Report, before: Battle, steps: { x: number; y: number }[], expected: FixtureShot): void {
  if (!expected.steps) return;
  const rows = expectedSteps(expected.steps);
  report.shotsWithSteps += 1;
  const engineSubscripts = steps.map((s) => subscript(s.x));
  const identical = engineSubscripts.length === rows.length && rows.every((row, i) => row.subscript === engineSubscripts[i]);
  if (identical) report.sameSubscripts += 1;
  else report.problems.push(`${judge.where} subscripts differ`);
  rows.forEach((row, i) => {
    const step = steps[i];
    if (!step) return;
    const dx = relative(step.x, row.x);
    const dy = relative(step.y, row.y);
    report.xDiffs.push(dx);
    report.yDiffs.push(dy);
    if (dx > TOLERANCE) judge.same(`step ${i + 1} x`, step.x, row.x);
    if (dy > TOLERANCE) judge.same(`step ${i + 1} y`, step.y, row.y);
    if (identical) judge.close(`step ${i + 1} ground`, before.field.heights[row.subscript], row.ground);
  });
}

function replayShot(where: string, report: Report, state: { battle: Battle; random: ReturnType<typeof msBasicRandom> }, expected: FixtureShot, unforced: boolean): void {
  const judge = new Judge(where, report);
  const side = (expected.side - 1) as Side;
  const foe = (1 - side) as Side;
  const prepared: Battle = { ...state.battle, men: expected.men };
  if (unforced) judge.same("men before the shot", `${state.battle.men}`, `${expected.men}`);
  judge.same("who fires", prepared.turn, side);
  if (expected.misfire) {
    if (expected.wCalc !== undefined) judge.same("wind drawn", prepared.wind, expected.wCalc);
  } else judge.same("wind", prepared.wind, expected.w);

  const after = fire(prepared, state.random, { angle: Number(expected.entered[0]), speed: Number(expected.entered[1]) });
  const record = after.shots[after.shots.length - 1];
  const end = record.end;
  const wanted = expectedEnd(expected.end);

  report.shots += 1;
  const sameCount = record.steps.length === expected.stepCount;
  const sameKind = end.kind === wanted.kind;
  if (sameCount && sameKind) report.sameFlightShape += 1;
  judge.same("step count", record.steps.length, expected.stepCount);
  judge.same("end", end.kind, wanted.kind);
  judge.same("misfire", record.misfire, expected.misfire);
  judge.same("men after the shot", `${record.menAfter}`, `${expected.menAfter}`);
  if (end.kind === "miss") {
    if (wanted.crater !== null) judge.same("crater", end.crater !== null, wanted.crater);
    if (wanted.nearMiss !== null) judge.same("near miss", end.nearMiss !== null, wanted.nearMiss);
    if (wanted.decisive) judge.same("near miss decides", end.nearMiss?.decisive, true);
  }
  checkSteps(judge, report, prepared, record.steps, expected);
  checkCrater(judge, prepared, after, end, expected);
  checkNearMiss(judge, after, end, expected, foe);
  state.battle = after;
}

/**
 * The fixture keeps only the ten shots of a battle in full, plus the one that ended it. The shots in between
 * were fired from the same ten-entry script over and over, so they are fired again until the engine stands where the
 * program stood: same side to fire, same strengths.
 */
function fireOmittedShots(state: { battle: Battle; random: ReturnType<typeof msBasicRandom> }, expected: FixtureShot, script: [string, string][]): void {
  const side = (expected.side - 1) as Side;
  const arrived = () => state.battle.turn === side && `${state.battle.men}` === `${expected.men}` && state.battle.shots.length % script.length === script.findIndex((e) => e[0] === expected.entered[0] && e[1] === expected.entered[1]);
  while (!arrived() && !state.battle.outcome && state.battle.shots.length < 200) {
    const [angle, speed] = script[state.battle.shots.length % script.length];
    state.battle = fire(state.battle, state.random, { angle: Number(angle), speed: Number(speed) });
  }
}

/** These runs forced the strengths to small numbers after the first battle's first desertion. */
const FORCED_RUNS = new Set(["MIS", "LOW", "FLOW", "HE"]);

function replayRun(seed: number, name: string, run: FixtureRun, fixtureSeed: FixtureSeed, report: Report): void {
  const war = startWar1982(seed);
  const choice: WindChoice = run.wind === "fixed" ? { kind: "fixed" } : { kind: "varying", level: run.level };
  let firstSide: Side = war.firstSide;
  run.battles.forEach((expected, index) => {
    const where = `seed ${seed} ${name} battle ${index + 1}`;
    const judge = new Judge(where, report);
    const battle = startBattle(war.random, RULES_1982, choice, firstSide);
    report.battles += 1;
    checkField(judge, battle, expected, index === 0 ? fixtureSeed.h : expected.h);
    const state = { battle, random: war.random };
    const script = expected.shots.slice(0, 10).map((shot) => shot.entered);
    const forced = index === 0 && FORCED_RUNS.has(name);
    expected.shots.forEach((shot, n) => {
      if (n >= 10 && !forced) fireOmittedShots(state, shot, script);
      replayShot(`${where} shot ${n + 1}`, report, state, shot, !forced);
    });
    const outcome = state.battle.outcome;
    if (expected.end) {
      judge.same("battle over", outcome !== null, true);
      judge.same("casualties printed", `${state.battle.casualties}`, `${expected.end.t1}`);
      judge.same("men at the end", `${state.battle.men}`, `${expected.end.men}`);
    } else judge.same("battle still going", outcome, null);
    const following = run.battles[index + 1];
    if (outcome && following) {
      firstSide = nextFirstSide(outcome);
      report.nextShooterChecked += 1;
      if (firstSide === following.shots[0].side - 1) report.nextShooterMatches += 1;
      else report.problems.push(`${where} next shooter: engine ${firstSide}, program ${following.shots[0].side - 1}`);
    }
  });
}

export function replaySeed(fixture: Fixture, seed: number): Report {
  const report = emptyReport();
  const data = fixture.seeds[String(seed)];
  const judge = new Judge(`seed ${seed}`, report);
  const random = msBasicRandom(randomizeSeed(seed));
  data.rng.first40.forEach(([, hex], i) => judge.same(`random number ${i + 1}`, random.next(), single(hex)));
  judge.same("starting-side draw", Math.floor(100 * single(data.rng.first40[0][1])), data.n520.rndInt);
  for (const [name, run] of Object.entries(data.runs)) replayRun(seed, name, run, data, report);
  return report;
}
