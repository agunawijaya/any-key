import { writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { arrange, type StyleId } from "@/lib/music/arrange";
import type { SoloInstrumentId } from "@/lib/music/arrange/patches";
import { loadOriginal, originalReady } from "@/lib/music/original";
import { Performance } from "@/lib/music/perform/cues";
import { secondsAt } from "@/lib/music/tempo";
import { Figure } from "@/components/bopbox/live/figure";
import { record, type Contact, type Hold, type Inspected, type Layer, type Recorder, type RuleLayer, type Side } from "@/components/bopbox/live/inspect";
import { createShow } from "@/components/bopbox/live/lineup";
import { jointIssues } from "@/components/bopbox/live/limits";
import { dist, type Pt } from "@/components/bopbox/live/paint";
import type { FrameInfo } from "@/components/bopbox/live/stage";

/*
 * Runs a Live-view show through a whole tune in Node, with a canvas that
 * draws nothing, while a recorder watches every body being painted. After
 * each frame the recording is judged: joints inside their limits, the body
 * in one piece, hands on what they hold, parts painted in an order that
 * reads right, feet on the floor.
 */

export type Category = "joint" | "gap" | "order" | "contact" | "floor";
export const CATEGORIES: Category[] = ["joint", "gap", "order", "contact", "floor"];

/** The most a torso, pelvis, head or arm may drift apart inside one frame, in model units. */
const GAP_LIMIT = 1.5;
/** A sole may dip this far under the floor line before it reads as sunk. */
const FLOOR_SLACK = 0.5;
const SCREEN = { w: 1920, h: 800, dpr: 1 };

// ---------- Stubs for the browser ----------

const noop = () => undefined;
const gradient = () => ({ addColorStop: noop });

const CONTEXT_DEFAULTS: Record<string, unknown> = {
  globalAlpha: 1,
  lineWidth: 1,
  miterLimit: 10,
  lineDashOffset: 0,
  shadowBlur: 0,
  shadowOffsetX: 0,
  shadowOffsetY: 0,
  fillStyle: "#000000",
  strokeStyle: "#000000",
  font: "10px sans-serif",
  textAlign: "start",
  textBaseline: "alphabetic",
  globalCompositeOperation: "source-over",
  lineCap: "butt",
  lineJoin: "miter",
  shadowColor: "rgba(0, 0, 0, 0)",
  filter: "none",
};

/** A 2D context that remembers what is set on it and ignores everything it is asked to draw. */
function stubContext(canvas: object): CanvasRenderingContext2D {
  const values = new Map<string | symbol, unknown>(Object.entries(CONTEXT_DEFAULTS));
  values.set("canvas", canvas);
  const methods: Record<string, (...args: never[]) => unknown> = {
    createRadialGradient: gradient,
    createLinearGradient: gradient,
    createConicGradient: gradient,
    createPattern: () => ({}),
    measureText: (text: string) => ({ width: String(text).length * 6, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
    isPointInPath: () => false,
    getLineDash: () => [],
  };
  return new Proxy({} as object, {
    get: (_target, key) => (values.has(key) ? values.get(key) : (methods[key as string] ?? noop)),
    set: (_target, key, value) => {
      values.set(key, value);
      return true;
    },
  }) as CanvasRenderingContext2D;
}

/** A path that accepts every drawing call. */
class StubPath2D {
  constructor() {
    return new Proxy(this, { get: (target, key) => (key in target ? Reflect.get(target, key) : noop) });
  }
}

/** A transform whose operations all give back itself: only ever handed to a path that ignores it. */
class StubMatrix {
  translate() {
    return this;
  }
  scale() {
    return this;
  }
  rotate() {
    return this;
  }
}

/** Puts the stubs on `globalThis` and returns the function that takes them off again. */
function installBrowserStubs() {
  const scope = globalThis as unknown as Record<string, unknown>;
  const saved = { Path2D: scope.Path2D, DOMMatrix: scope.DOMMatrix, getComputedStyle: scope.getComputedStyle, document: scope.document };
  scope.Path2D = StubPath2D;
  scope.DOMMatrix = StubMatrix;
  scope.getComputedStyle = () => ({ getPropertyValue: () => "" });
  scope.document = {
    createElement: () => {
      const canvas = { width: 1, height: 1, getContext: () => context };
      const context = stubContext(canvas);
      return canvas;
    },
  };
  return () => {
    scope.Path2D = saved.Path2D;
    scope.DOMMatrix = saved.DOMMatrix;
    scope.getComputedStyle = saved.getComputedStyle;
    scope.document = saved.document;
  };
}

// ---------- Recording ----------

type Snapshot = { layer: Layer; pelvis: Pt; chest: Pt };
const ORIGIN: Pt = { x: 0, y: 0 };
type Occupant = { name: string; floor: number };

type Body = {
  /** Absent for a performer drawn without a `Figure` (the robot): only its paint order is judged. */
  figure?: Figure;
  occupant?: Occupant;
  parts: Snapshot[];
  holds: Hold[];
  contacts: Contact[];
};

type FiguredBody = Body & { figure: Figure };

const nameOf = (player: object) => {
  const label = (player as { label?: unknown }).label;
  return `${player.constructor.name}${typeof label === "string" ? ` "${label}"` : ""}`;
};

/** Collects, for one frame, everything each body reported while it was painted. */
class FrameRecorder implements Recorder {
  readonly bodies = new Map<object, Body>();
  private readonly inside: Occupant[] = [];

  enter(player: object, floor: number) {
    this.inside.push({ name: nameOf(player), floor });
  }

  leave() {
    this.inside.pop();
  }

  drew(inspected: Inspected, layer: Layer) {
    const body = this.bodyOf(inspected);
    if (!body) return;
    const { pelvis, chest } = body.figure?.sk ?? { pelvis: ORIGIN, chest: ORIGIN };
    body.parts.push({ layer, pelvis, chest });
  }

  held(inspected: Inspected, hold: Hold) {
    this.bodyOf(inspected)?.holds.push(hold);
  }

  touched(inspected: Inspected, contact: Contact) {
    this.bodyOf(inspected)?.contacts.push(contact);
  }

  private bodyOf(inspected: Inspected): Body | undefined {
    let body = this.bodies.get(inspected);
    if (!body) {
      const figure = inspected instanceof Figure ? inspected : undefined;
      body = { figure, occupant: this.inside.at(-1), parts: [], holds: [], contacts: [] };
      this.bodies.set(inspected, body);
    }
    return body;
  }
}

// ---------- Judging a frame ----------

export type Violation = { category: Category; rule: string; player: string; measured: string; limit: string };

const degrees = (radians: number) => `${((radians * 180) / Math.PI).toFixed(1)} deg`;
const units = (value: number) => `${value.toFixed(2)}`;
const ANGLE_JOINT = /^(elbow|knee|wrist|shoulder|hip)\.[a-z.]+$/;

function jointViolations(body: FiguredBody, player: string): Violation[] {
  const { figure } = body;
  const lap = { left: figure.isLap("left"), right: figure.isLap("right") };
  return jointIssues(figure.sk, figure.pose, lap).map(({ joint, value, limit }) => {
    const angle = ANGLE_JOINT.test(joint) && !joint.endsWith(".backwards");
    const show = angle ? degrees : units;
    return { category: "joint", rule: joint, player, measured: show(value), limit: show(limit) };
  });
}

const drawn = (body: Body, matches: (layer: Layer) => boolean) => body.parts.filter((part) => matches(part.layer));

function gapViolations(body: FiguredBody, player: string): Violation[] {
  const [torso] = drawn(body, (layer) => layer === "torso");
  if (!torso) return [];
  const worst = (parts: Snapshot[], from: (part: Snapshot) => Pt, to: Pt) => Math.max(0, ...parts.map((part) => dist(from(part), to)));
  const legs = drawn(body, (layer) => layer.startsWith("leg.") || layer.startsWith("lap."));
  const upper = drawn(body, (layer) => layer === "head" || layer.startsWith("arm."));
  const found: [string, number][] = [
    ["pelvis moved between legs and torso", worst(legs, (part) => part.pelvis, torso.pelvis)],
    ["chest moved between torso and head or arms", worst(upper, (part) => part.chest, torso.chest)],
  ];
  return found
    .filter(([, gap]) => gap > GAP_LIMIT)
    .map(([rule, gap]) => ({ category: "gap", rule, player, measured: units(gap), limit: units(GAP_LIMIT) }));
}

/**
 * Pieces every body is painted in this order, whatever it holds: far limb,
 * body, near limb. Seen from the front both hanging legs are behind the
 * torso's hem; turned side on, the near leg may come in front of the hip.
 */
const BODY_ORDER: [RuleLayer, RuleLayer][] = [
  ["leg.far", "torso"],
  ["torso", "lap.left"],
  ["torso", "lap.right"],
  ["torso", "head"],
];

function resolveLayer(layer: RuleLayer, nearArm: Side): Layer {
  if (layer === "arm.near") return `arm.${nearArm}`;
  if (layer === "arm.far") return `arm.${nearArm === "left" ? "right" : "left"}`;
  if (layer === "hand.near") return `hand.${nearArm}`;
  if (layer === "hand.far") return `hand.${nearArm === "left" ? "right" : "left"}`;
  if (layer === "leg.near") return `leg.${nearArm}`;
  if (layer === "leg.far") return `leg.${nearArm === "left" ? "right" : "left"}`;
  return layer;
}

function orderViolations(body: Body, player: string): Violation[] {
  const sk = body.figure?.sk;
  const nearArm: Side = sk?.nearArm ?? "right";
  const rules: { label: string; pairs: [RuleLayer, RuleLayer][] }[] = [
    { label: "body", pairs: sk && Math.abs(sk.face) < 0.5 ? [...BODY_ORDER, ["leg.near", "torso"]] : BODY_ORDER },
    ...body.holds.map((hold) => ({ label: hold.name, pairs: hold.behind })),
  ];
  const order = body.parts.map((part) => part.layer);
  const found: Violation[] = [];
  for (const { label, pairs } of rules) {
    for (const [a, b] of pairs) {
      const behind = resolveLayer(a, nearArm);
      const front = resolveLayer(b, nearArm);
      const lastBehind = order.lastIndexOf(behind);
      const firstFront = order.indexOf(front);
      if (lastBehind < 0 || firstFront < 0 || lastBehind < firstFront) continue;
      found.push({ category: "order", rule: `${label}: ${a} behind ${b}`, player, measured: `${behind} drawn after ${front}`, limit: `${behind} painted first` });
    }
  }
  return found;
}

function contactViolations(body: FiguredBody, player: string): Violation[] {
  return body.contacts
    .filter((contact) => dist(contact.at, contact.actual) > contact.tolerance)
    .map((contact) => ({ category: "contact", rule: `${contact.by} on ${contact.what}`, player, measured: units(dist(contact.at, contact.actual)), limit: units(contact.tolerance) }));
}

function floorViolations(body: FiguredBody, player: string): Violation[] {
  if (!body.occupant) return [];
  const floor = body.occupant.floor;
  const sides: Side[] = ["left", "right"];
  return sides
    .filter((side) => body.parts.some((part) => part.layer === `leg.${side}` || part.layer === `lap.${side}`))
    .map((side) => ({ side, sole: body.figure.soleY(side) }))
    .filter(({ sole }) => sole > floor + FLOOR_SLACK)
    .map(({ side, sole }) => ({ category: "floor", rule: `${side} foot sunk`, player, measured: `${units(sole - floor)} below floor`, limit: units(FLOOR_SLACK) }));
}

const PROPS = new Set<Layer>(["instrument", "bow", "sticks", "mallets", "mic"]);

/** A body that holds something with its hands but never said how. */
const holdsUndeclared = (body: Body) => body.holds.length === 0 && body.parts.some((part) => part.layer.startsWith("hand.")) && body.parts.some((part) => PROPS.has(part.layer));

function judge(recorder: FrameRecorder) {
  const violations: Violation[] = [];
  let undeclared = 0;
  let floorBodies = 0;
  const bodyFrames = recorder.bodies.size;
  for (const body of recorder.bodies.values()) {
    const player = body.occupant?.name ?? "(outside a player)";
    violations.push(...orderViolations(body, player));
    if (body.figure) {
      const figured = { ...body, figure: body.figure };
      violations.push(...jointViolations(figured, player), ...gapViolations(figured, player), ...contactViolations(figured, player), ...floorViolations(figured, player));
    }
    if (holdsUndeclared(body)) undeclared++;
    if (body.occupant) floorBodies++;
  }
  return { violations, undeclared, bodyFrames, floorBodies };
}

// ---------- A whole show ----------

export type ShowCase = { songId: string; styleId: StyleId; instrument?: SoloInstrumentId };

export type Example = Violation & {
  /** First beat it was seen at, and how many frames it showed in. */
  beat: number;
  frames: number;
};

export type ShowReport = {
  show: string;
  songId: string;
  styleId: string;
  instrument: string;
  frames: number;
  badFrames: number;
  counts: Record<Category, number>;
  /** Frames where a body held something but declared no hold: a warning, not a violation. */
  undeclaredHolds: number;
  /** Bodies seen, summed over frames: zero means the checker saw nothing to judge. */
  bodyFrames: number;
  /** Of those, the ones inside a player, which is where the floor can be checked. */
  floorBodies: number;
  /** Every distinct rule broken, worst-seen first. */
  examples: Example[];
};

export const totalViolations = (report: ShowReport) => CATEGORIES.reduce((sum, category) => sum + report.counts[category], 0);

const frameAt = (beat: number, t: number): FrameInfo => ({ beat, t, wall: t, theme: "dark", reduced: false, software: false, muted: new Set(), playing: true });

/** Plays the tune the way BopBox does: a composer's score that has not loaded stands in as the Orchestra style. */
async function arrangementFor({ songId, styleId, instrument = "piano" }: ShowCase) {
  if (styleId === "original") await loadOriginal(songId);
  const played: StyleId = styleId === "original" && !originalReady(songId) ? "orchestra" : styleId;
  return { arrangement: arrange(songId, played, instrument, "full"), played };
}

export async function runShow(show: ShowCase, { step = 1 / 6 }: { step?: number } = {}): Promise<ShowReport> {
  const { arrangement, played } = await arrangementFor(show);
  const instrument = show.instrument ?? "piano";
  const scene = createShow(new Performance(arrangement), { styleId: played, instrument });
  const restoreBrowser = installBrowserStubs();
  const ctx = stubContext({ width: SCREEN.w, height: SCREEN.h });
  const report: ShowReport = {
    show: scene.constructor.name,
    songId: show.songId,
    styleId: show.styleId,
    instrument,
    frames: 0,
    badFrames: 0,
    counts: { joint: 0, gap: 0, order: 0, contact: 0, floor: 0 },
    undeclaredHolds: 0,
    bodyFrames: 0,
    floorBodies: 0,
    examples: [],
  };
  const distinct = new Map<string, Example>();
  try {
    const frameCount = Math.floor(arrangement.length / step);
    for (let i = 0; i <= frameCount; i++) {
      const beat = i * step;
      const recorder = new FrameRecorder();
      record(recorder);
      try {
        scene.draw(ctx, SCREEN.w, SCREEN.h, SCREEN.dpr, frameAt(beat, secondsAt(arrangement.tempos, beat)));
      } catch (error) {
        throw new Error(`${report.show} (${show.songId}, ${show.styleId}) failed to draw at beat ${beat.toFixed(2)}: ${error instanceof Error ? error.stack : error}`);
      }
      record();
      const { violations, undeclared, bodyFrames, floorBodies } = judge(recorder);
      report.frames++;
      report.undeclaredHolds += undeclared;
      report.bodyFrames += bodyFrames;
      report.floorBodies += floorBodies;
      if (violations.length) report.badFrames++;
      for (const violation of violations) {
        report.counts[violation.category]++;
        const key = `${violation.category}|${violation.rule}|${violation.player}`;
        const seen = distinct.get(key);
        if (seen) seen.frames++;
        else distinct.set(key, { ...violation, beat, frames: 1 });
      }
    }
  } finally {
    record();
    restoreBrowser();
  }
  report.examples = [...distinct.values()].sort((a, b) => b.frames - a.frames);
  return report;
}

// ---------- Reports ----------

const EXAMPLES_SHOWN = 6;

export const describeExample = (example: Example) =>
  `${example.category} ${example.rule} | ${example.player} | ${example.measured} vs ${example.limit} | beat ${example.beat.toFixed(2)}, ${example.frames} frames`;

/** One Markdown table of every show, then each show's worst examples. */
export function markdownReport(reports: ShowReport[]) {
  const rows = reports.map((r) => `| ${r.show} | ${r.songId}/${r.styleId}${r.instrument === "piano" ? "" : `/${r.instrument}`} | ${r.frames} | ${r.bodyFrames} | ${r.badFrames} | ${r.counts.joint} | ${r.counts.gap} | ${r.counts.order} | ${r.counts.contact} | ${r.counts.floor} | ${r.undeclaredHolds} |`);
  const table = ["| show | tune | frames | bodies | bad frames | joint | gap | order | contact | floor | undeclared holds |", "|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|", ...rows];
  const details = reports
    .filter((r) => r.examples.length)
    .flatMap((r) => [``, `**${r.show}** (${r.songId}/${r.styleId}), ${r.examples.length} distinct`, ...r.examples.slice(0, EXAMPLES_SHOWN).map((e) => `- ${describeExample(e)}`)]);
  return [...table, ...details].join("\n");
}

export const REPORT_PATH = join(tmpdir(), "bopbox-live-check.json");

export function writeReports(reports: ShowReport[]) {
  writeFileSync(REPORT_PATH, JSON.stringify(reports, null, 2));
}
