import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import type { Diagram, Draft, Generator, MakeContext, Paragraph, Prop, Quantity } from "../../types";
import type { UnitId } from "../../units";
import { capitalise } from "../../words";
import { worldOf, type WorldId } from "../../worlds";
import { worked } from "./linear-simultaneous";
import { mistakesFor, num, numberAnswer, onGrid, toDegrees, toRadians } from "./mechanics-kit";

/*
 * Two vectors added: two tugs or two people pulling at an angle, a plane
 * flying across a wind, a walk in two legs with bearings. In every frame the
 * second vector sits at a stated angle to the first, so the resultant's size
 * comes from the cosine rule on the parallelogram, and its direction from the
 * sine rule. The questions ask for one or the other.
 */

const TOPIC = "vectors";

type ResultantFrame = "tugs" | "crate" | "plane" | "walk";

type Run = Paragraph[number];

const cosOf = (degrees: number) => Math.cos(toRadians(degrees));
const sinOf = (degrees: number) => Math.sin(toRadians(degrees));

type Kit = { ctx: MakeContext; c: Cast; at: string };

/** "At the market" as a place a plane flies over: "Over the market". */
const over = (place: string) => place.replace(/^\S+ /, "Over ");

const pad3 = (bearing: number) => String(bearing).padStart(3, "0");

type StoryRuns = { first: Run; second: Run; turn: Run; start: Run; extra: Run };

type Setting = {
  worlds: WorldId[];
  unit: UnitId;
  unitText: string;
  first: [number, number, number];
  second: [number, number, number];
  turn: [number, number];
  prop: Prop["kind"];
  /** Whether the directions are compass bearings. */
  bearings: boolean;
  firstLabel: string;
  secondLabel: string;
  resultantLabel: string;
  directionLabel: string;
  /** The words the size question highlights, and the question around them. */
  sizeWord: string;
  sizeQuestion: (k: Kit, word: Run) => Paragraph;
  directionWord: string;
  directionQuestion: (k: Kit, word: Run) => Paragraph;
  story: (k: Kit, runs: StoryRuns) => Paragraph[];
  /** A true fact the question never needs. */
  distractor: (rng: MakeContext["rng"], sizes: { first: number; second: number }) => { q: Quantity; sentence: string };
  keyWords: string[];
};

const SETTINGS: Record<ResultantFrame, Setting> = {
  tugs: {
    worlds: ["harbour"],
    unit: "kN",
    unitText: "kN",
    first: [8, 20, 1],
    second: [6, 16, 1],
    turn: [40, 110],
    prop: "quay-wall",
    bearings: false,
    firstLabel: "pull of the first tug",
    secondLabel: "pull of the second tug",
    resultantLabel: "combined pull",
    directionLabel: "angle between the combined pull and the first rope",
    sizeWord: "combined pull",
    sizeQuestion: (_k, word) => para`What is the size of the ${word} on the barge, in kilonewtons?`,
    directionWord: "angle",
    directionQuestion: (_k, word) => para`At what ${word} to the first rope does the barge start to move, in degrees?`,
    story: (k, r) => [
      para`${k.at}, two tugs pull on a barge to turn it round. The first tug pulls with ${r.first} through one rope, and the second pulls with ${r.second} through another.`,
      para`The two ropes make an ${key("angle")} of ${r.turn} with each other, both running to the same ring on the bow. ${r.extra}`,
    ],
    distractor: (rng) => {
      const q = quantity("length", "length of the barge", between(rng, 30, 80), "m", "distractor");
      return { q, sentence: `The barge is ${q.value} m long.` };
    },
    keyWords: ["angle", "tugs"],
  },
  crate: {
    worlds: ["construction", "farm", "market", "circus", "school"],
    unit: "N",
    unitText: "N",
    first: [120, 400, 10],
    second: [100, 360, 10],
    turn: [30, 100],
    prop: "shipping-crate",
    bearings: false,
    firstLabel: "pull of the first friend",
    secondLabel: "pull of the second friend",
    resultantLabel: "combined pull",
    directionLabel: "angle between the combined pull and the first rope",
    sizeWord: "force",
    sizeQuestion: (_k, word) => para`What single ${word}, in newtons, would do the same job as the two pulls together?`,
    directionWord: "angle",
    directionQuestion: (_k, word) => para`At what ${word} to the first rope does the crate start to slide, in degrees?`,
    story: (k, r) => [
      para`${k.at}, two friends drag a heavy crate across the ground, each with a rope tied to the same ring. The first pulls with ${r.first} and the second with ${r.second}.`,
      para`The ropes make an ${key("angle")} of ${r.turn} with each other. ${r.extra}`,
    ],
    distractor: (rng) => {
      const q = quantity("mass", "mass of the crate", 5 * between(rng, 10, 40), "kg", "distractor");
      return { q, sentence: `The crate has a mass of ${q.value} kg.` };
    },
    keyWords: ["angle", "crate"],
  },
  plane: {
    worlds: ["farm", "construction", "rainforest", "school", "football", "market"],
    unit: "kmh",
    unitText: "km/h",
    first: [140, 260, 10],
    second: [20, 70, 5],
    turn: [50, 130],
    prop: "pennant",
    bearings: true,
    firstLabel: "airspeed of the plane",
    secondLabel: "speed of the wind",
    resultantLabel: "speed over the ground",
    directionLabel: "bearing of the plane's track",
    sizeWord: "over the ground",
    sizeQuestion: (_k, word) => para`How fast does the plane travel ${word}, in kilometres an hour?`,
    directionWord: "bearing",
    directionQuestion: (_k, word) => para`On what ${word} does the plane really move over the ground?`,
    story: (k, r) => [
      para`${over(k.at)}, a small plane flies on a ${key("heading")} of ${r.start} at an airspeed of ${r.first}. A pennant on the control tower streams out in a steady wind.`,
      para`The wind blows towards a bearing that is ${r.turn} clockwise from the plane's heading, at ${r.second}. ${r.extra}`,
    ],
    distractor: (rng) => {
      const q = quantity("seats", "passengers on board", between(rng, 2, 9), "item", "distractor");
      return { q, sentence: `The plane carries ${q.value} passengers.` };
    },
    keyWords: ["heading", "wind"],
  },
  walk: {
    worlds: ["school", "farm", "football", "rainforest", "market", "construction", "harbour"],
    unit: "m",
    unitText: "m",
    first: [200, 900, 10],
    second: [150, 800, 10],
    turn: [40, 130],
    prop: "park-paths",
    bearings: true,
    firstLabel: "length of the first path",
    secondLabel: "length of the second path",
    resultantLabel: "distance from the start",
    directionLabel: "bearing of the finish from the start",
    sizeWord: "far",
    sizeQuestion: (k, word) => para`How ${word} from the start is ${k.c.friend.run} at the finish, in a straight line, in metres?`,
    directionWord: "bearing",
    directionQuestion: (_k, word) => para`On what ${word} would a bird fly in a straight line from the start to the finish?`,
    story: (k, r) => [
      para`${k.at}, ${k.c.friend.run} walks ${r.first} along a straight path on a ${key("bearing")} of ${r.start}. ${capitalise(k.c.friend.they)} then ${k.c.friend.does("turn")} ${r.turn} to the right and ${k.c.friend.does("walk")} ${r.second} along a second straight path.`,
      para`${r.extra}`,
    ],
    distractor: (rng, sizes) => {
      // A steady walking pace is about 1.2 to 1.4 m/s, 72 to 84 metres a minute.
      const q = quantity("time", "time the walk takes", Math.max(4, Math.round((sizes.first + sizes.second) / between(rng, 72, 84))), "min", "distractor");
      return { q, sentence: `The whole walk takes ${q.value} minutes.` };
    },
    keyWords: ["bearing", "walks"],
  },
};

type VectorsDiagram = Extract<Diagram, { kind: "vectors" }>;

function resultantDraft(k: Kit, frame: ResultantFrame): Draft {
  const { ctx, c } = k;
  const { rng } = ctx;
  const s = SETTINGS[frame];
  const draw = () => ({ second: onGrid(rng, s.second[0], s.second[1], s.second[2]), turn: between(rng, s.turn[0], s.turn[1]) });
  const firstValue = onGrid(rng, s.first[0], s.first[1], s.first[2]);
  let { second: secondValue, turn: turnValue } = draw();
  // The resultant has to lie clearly between the two vectors and a few degrees from the first, with the two of different sizes.
  for (let tries = 0; tries < 200; tries++) {
    const along = firstValue + secondValue * cosOf(turnValue);
    const drift = toDegrees(Math.atan2(secondValue * sinOf(turnValue), along));
    if (along > 0.25 * firstValue && drift >= 8 && drift <= 70 && Math.abs(secondValue - firstValue) > 5) break;
    ({ second: secondValue, turn: turnValue } = draw());
  }
  const first = quantity("first", s.firstLabel, firstValue, s.unit);
  const second = quantity("second", s.secondLabel, secondValue, s.unit);
  const turn = quantity("turn", "angle between the two", turnValue, "deg");
  const startBearing = 5 * between(rng, 0, 40);
  const heading = quantity("heading", "bearing of the first", startBearing, "deg");
  const extra = s.distractor(rng, { first: firstValue, second: secondValue });

  const square = first.value ** 2 + second.value ** 2 + 2 * first.value * second.value * cosOf(turn.value);
  const size = Math.sqrt(square);
  const drift = toDegrees(Math.asin((second.value * sinOf(turn.value)) / size));
  const wantsSize = rng.float() < 0.5;
  const squareQ = quantity("square", "square of the resultant", square, "ratio", "between");
  const sizeQ = quantity("resultant", s.resultantLabel, size, s.unit, wantsSize ? "asked" : "between");
  const driftQ = quantity("drift", "angle between the resultant and the first", drift, "deg", s.bearings ? "between" : "asked");
  const trackQ = quantity("track", s.directionLabel, startBearing + drift, "deg", "asked");
  const target = wantsSize ? sizeQ : s.bearings ? trackQ : driftQ;

  const [f, g, t, r] = [num(first.value), num(second.value), num(turn.value), num(size)];
  const withUnit = (q: Quantity) => `${num(q.value)} ${s.unitText}`;
  const runs: StoryRuns = {
    first: given(first, withUnit(first)),
    second: given(second, withUnit(second)),
    turn: given(turn, `${t}°`),
    start: given(heading, `${pad3(startBearing)}°`),
    extra: given(extra.q, extra.sentence),
  };
  const story = s.story(k, runs);
  const question = wantsSize ? s.sizeQuestion(k, asked(s.sizeWord)) : s.directionQuestion(k, asked(s.directionWord));

  const cosineWrong: [string, string][] = [
    [`${f}^2 + ${g}^2 − 2 × ${f} × ${g} × cos(${t}°)`, "That is the cosine rule for the third side of a triangle. For two vectors drawn from the same point the term is a plus."],
    [`${f}^2 + ${g}^2`, "That is Pythagoras, which only works at a right angle."],
    [`(${f} + ${g})^2`, "That is the square of the sum of the two sizes, which only happens when they point the same way."],
  ];
  const parallelogram = "Two vectors drawn from the same point are two sides of a parallelogram, and the resultant is its diagonal. The cosine rule gives its square; the angle between the vectors makes the last term a plus.";
  const sizeSteps = wantsSize
    ? [
        worked(parallelogram, "R² = a² + b² + 2ab cos θ", `${f}^2 + ${g}^2 + 2 × ${f} × ${g} × cos(${t}°)`, square, "ratio", "square", cosineWrong),
        worked("The resultant is the square root of that.", "R = √(R²)", `√${num(square)}`, size, s.unit, "resultant", [[`${num(square)} ÷ 2`, "Halving doesn't undo a square: take the square root."]]),
      ]
    : [worked(`${parallelogram} The resultant is the square root of that.`, "R = √(a² + b² + 2ab cos θ)", `√(${f}^2 + ${g}^2 + 2 × ${f} × ${g} × cos(${t}°))`, size, s.unit, "resultant", cosineWrong)];
  const steps = [
    ...sizeSteps,
    ...(wantsSize
      ? []
      : [
          worked(
            "The resultant leans away from the first vector by an angle φ. The sine rule gives sin φ ÷ b = sin θ ÷ R, since the second vector is opposite φ.",
            "sin φ = b sin θ ÷ R",
            `sin⁻¹(${g} × sin(${t}°) ÷ ${r})`,
            drift,
            "deg",
            "drift",
            [
              [`cos⁻¹(${g} × sin(${t}°) ÷ ${r})`, "The ratio is a sine, so the inverse sine is the key to use."],
              [`sin⁻¹(${f} × sin(${t}°) ÷ ${r})`, "The sine of φ goes with the second vector, which is opposite φ."],
            ],
          ),
          ...(s.bearings ? [worked("The second vector is clockwise of the first, so the resultant turns clockwise from the first bearing: add φ.", "track = first bearing + φ", `${num(startBearing)} + sin⁻¹(${g} × sin(${t}°) ÷ ${r})`, startBearing + drift, "deg", "track", [[`${num(startBearing)} − ${num(drift)}`, "The second vector is clockwise of the first, so the resultant turns clockwise: add."]])] : []),
        ]),
  ];

  const mistakes = wantsSize
    ? mistakesFor(size, [
        mistake(first.value + second.value, "That adds the two sizes, which only works if they point the same way.", 0),
        mistake(Math.hypot(first.value, second.value), "That treats the two as at right angles. The angle between them is not 90°.", 0),
        mistake(Math.sqrt(first.value ** 2 + second.value ** 2 - 2 * first.value * second.value * cosOf(turn.value)), "That has a minus in front of 2ab cos θ. For two vectors drawn from the same point the term is a plus.", 0),
        mistake(square, "That is the square of the resultant. Take the square root.", 1),
      ])
    : s.bearings
      ? mistakesFor(trackQ.value, [
          mistake(startBearing - drift, "The second vector is clockwise of the first, so the resultant turns clockwise: add.", 2),
          mistake(startBearing + toDegrees(Math.asin((first.value * sinOf(turn.value)) / size)), "The sine of φ goes with the second vector, which is opposite φ.", 1),
          mistake(startBearing + turn.value, "That turns through the whole angle between the two. The resultant lies between them, so it turns less.", 2),
        ])
      : mistakesFor(drift, [
          mistake(toDegrees(Math.asin((first.value * sinOf(turn.value)) / size)), "The sine of φ goes with the second vector, which is opposite φ.", 1),
          mistake(turn.value / 2, "That is half the angle between the two, which would only be right if they were equal.", 1),
          mistake(toDegrees(Math.acos((second.value * sinOf(turn.value)) / size)), "The ratio is a sine, so the inverse sine is the key to use.", 1),
        ]);

  return {
    story,
    question,
    quantities: [first, second, turn, ...(s.bearings ? [heading] : []), extra.q, ...(wantsSize ? [squareQ] : []), sizeQ, ...(wantsSize ? [] : s.bearings ? [driftQ, trackQ] : [driftQ])],
    asked: target,
    equations: [
      ...(wantsSize
        ? [
            equation("R² = a² + b² + 2ab cos θ", ["square", "first", "second", "turn"], (v: Record<string, number>) => v.square - v.first ** 2 - v.second ** 2 - 2 * v.first * v.second * cosOf(v.turn)),
            equation("R = √(R²)", ["resultant", "square"], (v: Record<string, number>) => v.resultant ** 2 - v.square),
          ]
        : [
            equation("R² = a² + b² + 2ab cos θ", ["resultant", "first", "second", "turn"], (v: Record<string, number>) => v.resultant ** 2 - v.first ** 2 - v.second ** 2 - 2 * v.first * v.second * cosOf(v.turn)),
            equation("φ = the angle whose tangent is b sin θ ÷ (a + b cos θ)", ["drift", "first", "second", "turn"], (v: Record<string, number>) => v.drift - toDegrees(Math.atan2(v.second * sinOf(v.turn), v.first + v.second * cosOf(v.turn)))),
            ...(s.bearings ? [equation("track = first bearing + φ", ["track", "heading", "drift"], (v: Record<string, number>) => v.track - v.heading - v.drift)] : []),
          ]),
    ],
    relations: relations(
      "the resultant is the diagonal of the parallelogram: R² = a² + b² + 2ab cos θ, with θ the angle between the two vectors",
      ["R = a + b", "The sizes only add directly when the vectors point the same way."],
      ["R² = a² + b² − 2ab cos θ", "That is the cosine rule for a triangle's third side. For two vectors from the same point the term is a plus."],
    ),
    steps,
    idea: "Two vectors from the same point make a parallelogram; the resultant is its diagonal. Its size follows from the cosine rule, its direction from the sine rule.",
    hints: ["Draw the two vectors from one point, and complete the parallelogram.", "The resultant is the diagonal. Which rule joins two sides, the angle between them and the third side?", wantsSize ? "Take care over the sign of the last term: for two vectors from one point it is a plus." : "Find the size of the resultant first, then use the sine rule for its angle from the first vector."],
    mistakes,
    keyWords: s.keyWords,
    answer: numberAnswer(target),
    scene: { groups: [], props: [{ kind: s.prop, label: s.prop === "pennant" ? `${g} ${s.unitText}` : `${f} and ${g} ${s.unitText}` }], caption: `${f} ${s.unitText} and ${g} ${s.unitText} at ${t}°`, people: c.people },
    diagram: diagramFor(s, { first, second, turn, size, drift, wantsSize, bearing: startBearing }),
  };
}

type DiagramParts = { first: Quantity; second: Quantity; turn: Quantity; size: number; drift: number; wantsSize: boolean; bearing: number };

/** The place a story's second vector starts: at the tip of the first for a walk, at the same point for a plane in a wind. */
const tipToTail = (s: Setting) => s.prop === "park-paths";

/**
 * The first vector, the second turned clockwise from it by the stated angle, and the diagonal between them. With
 * bearings everything is turned so the first vector points along its compass bearing, with a dashed north arrow
 * and the bearing marked from north; a walk puts its second leg at the end of its first.
 */
function diagramFor(s: Setting, p: DiagramParts): VectorsDiagram {
  const compass = (bearing: number, length: number): [number, number] => [length * Math.sin(toRadians(bearing)), length * Math.cos(toRadians(bearing))];
  const startsAt = s.bearings ? p.bearing : 0;
  const one = compass(startsAt, p.first.value);
  const walk = tipToTail(s);
  const two = compass(startsAt + p.turn.value, p.second.value);
  const end: [number, number] = [one[0] + two[0], one[1] + two[1]];
  const asksAngle = !p.wantsSize && !s.bearings;
  const turnNote = !s.bearings ? (asksAngle ? `, ${num(p.turn.value)}° from the first` : "") : walk ? `, turn ${num(p.turn.value)}° right` : `, ${num(p.turn.value)}° clockwise of the heading`;
  const secondLabel = `${num(p.second.value)} ${s.unitText}${turnNote}`;
  const resultantLabel = p.wantsSize ? "?" : s.bearings ? "bearing = ?" : s.resultantLabel;
  const northLength = p.first.value * 0.55;
  const showNorth = s.bearings && p.bearing > 0;
  const angle: VectorsDiagram["angle"] = asksAngle
    ? { at: [0, 0], from: 90 - p.drift, to: 90, label: "?", ref: "drift" }
    : s.bearings
      ? showNorth
        ? { at: [0, 0], from: 90 - p.bearing, to: 90, label: `${pad3(p.bearing)}°`, ref: "heading" }
        : undefined
      : { at: [0, 0], from: 90 - p.turn.value, to: 90, label: `${num(p.turn.value)}°`, ref: "turn" };
  return {
    kind: "vectors",
    arrows: [
      { from: [0, 0], to: one, label: `${num(p.first.value)} ${s.unitText}${s.bearings && !showNorth ? ", heading 000°" : ""}`, ref: "first" },
      walk ? { from: one, to: end, label: secondLabel, ref: "second" } : { from: [0, 0], to: two, label: secondLabel, ref: "second" },
      ...(walk ? [] : [{ from: one, to: end, label: "", dashed: true }, { from: two, to: end, label: "", dashed: true }]),
      ...(showNorth ? [{ from: [0, 0] as [number, number], to: [0, northLength] as [number, number], label: "north", dashed: true }] : []),
      { from: [0, 0], to: end, label: resultantLabel, ref: p.wantsSize ? "resultant" : s.bearings ? "track" : "resultant", resultant: true },
    ],
    ...(angle ? { angle } : {}),
  };
}

const resultant: Generator = {
  id: "high.vectors.resultant",
  level: "high",
  topic: TOPIC,
  title: "Adding two vectors",
  frames: ["tugs", "crate", "plane", "walk"],
  frameWorlds: { tugs: SETTINGS.tugs.worlds, crate: SETTINGS.crate.worlds, plane: SETTINGS.plane.worlds, walk: SETTINGS.walk.worlds },
  make(ctx, frame) {
    return resultantDraft({ ctx, c: castFor(ctx), at: capitalise(worldOf(ctx.world).at) }, frame as ResultantFrame);
  },
};

export const VECTORS_RESULTANT: Generator[] = [resultant];
