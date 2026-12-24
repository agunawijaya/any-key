import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, type Cast } from "../../author";
import type { Diagram, Draft, Generator, MakeContext, Paragraph, Prop, Quantity } from "../../types";
import type { UnitId } from "../../units";
import { capitalise } from "../../words";
import { worldOf, type WorldId } from "../../worlds";
import { worked } from "./linear-simultaneous";
import { mistakesFor, num, numberAnswer, onGrid, toDegrees, toRadians } from "./mechanics-kit";

/*
 * The sine rule in the field: a surveyor's baseline and two sightings of a
 * tree across a river, two coastguards sighting a boat, a ferry that takes
 * two bearings of a lighthouse as it sails, and a flag whose angle is found
 * from two lengths and the angle opposite one of them. Every triangle has a
 * side and its opposite angle known, which is what the rule needs.
 */

const TOPIC = "trigonometry";

const sinOf = (degrees: number) => Math.sin(toRadians(degrees));


type Kit = { ctx: MakeContext; c: Cast; at: string };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), at: capitalise(worldOf(ctx.world).at) });

const SINE_RULE = "a ÷ sin A = b ÷ sin B = c ÷ sin C";

type TriangleDiagram = Extract<Diagram, { kind: "triangle" }>;

/** The sides of a triangle with side c and the angles at its ends, by the sine rule: the drawing only needs their sizes. */
function sidesFrom(c: number, angleA: number, angleB: number): { a: number; b: number } {
  const angleC = 180 - angleA - angleB;
  return { a: (c * sinOf(angleA)) / sinOf(angleC), b: (c * sinOf(angleB)) / sinOf(angleC) };
}

/* ---------- A baseline and two sightings ---------- */

type SightFrame = "river" | "coast";

type Sighting = {
  worlds: WorldId[];
  prop: Prop["kind"];
  unit: UnitId;
  span: [number, number, number];
  opening: (k: Kit, base: Quantity) => Paragraph;
  sighting: (k: Kit, first: Quantity, second: Quantity) => Paragraph;
  distractor: (rng: MakeContext["rng"]) => { q: Quantity; line: Paragraph };
  firstPlace: string;
  secondPlace: string;
  target: string;
  caption: (base: number) => string;
};

const SIGHTINGS: Record<SightFrame, Sighting> = {
  river: {
    worlds: ["farm", "rainforest", "construction", "school", "harbour", "market"],
    prop: "tape-measure",
    unit: "m",
    span: [40, 200, 5],
    opening: (k, base) => para`${k.at}, ${k.c.friend.run} wants to know how far away a tree is on the far bank of a river. ${capitalise(k.c.friend.they)} ${k.c.friend.does("pace")} out a straight ${key("baseline")} of ${given(base)} along the near bank, from a peg at one end to a peg at the other.`,
    sighting: (k, first, second) => para`From the first peg, the line to the tree makes an angle of ${given(first)} with the baseline. From the second peg it makes an angle of ${given(second)}.`,
    distractor: (rng) => {
      const q = quantity("depth", "depth of the river", between(rng, 12, 40) / 10, "m", "distractor");
      return { q, line: para`The river is ${given(q)} deep in the middle.` };
    },
    firstPlace: "first peg",
    secondPlace: "second peg",
    target: "tree",
    caption: (base) => `A ${base} m baseline and a tree across the river`,
  },
  coast: {
    worlds: ["harbour", "rainforest"],
    prop: "ferry",
    unit: "km",
    span: [3, 12, 0.5],
    opening: (k, base) => para`${k.at}, two coastguard stations stand on a straight stretch of coast, ${given(base)} apart. ${k.c.friend.run} is on duty at the first and ${k.c.local.name}, ${k.c.local.role}, at the second.`,
    sighting: (k, first, second) => para`Both of them spot the same boat out at sea. From the first station the boat is at an angle of ${given(first)} from the line of the coast, and from the second it is at ${given(second)}.`,
    distractor: (rng) => {
      const q = quantity("radio", "range of the radios", between(rng, 20, 60), "km", "distractor");
      return { q, line: para`Their radios reach ${given(q)}.` };
    },
    firstPlace: "first station",
    secondPlace: "second station",
    target: "boat",
    caption: (base) => `Two stations ${base} km apart sighting a boat`,
  },
};

function sightingDraft(k: Kit, frame: SightFrame): Draft {
  const { ctx, c } = k;
  const { rng } = ctx;
  const s = SIGHTINGS[frame];
  const base = quantity("base", "length of the baseline", onGrid(rng, s.span[0], s.span[1], s.span[2]), s.unit);
  let first = between(rng, 40, 80);
  let second = between(rng, 40, 80);
  while (first + second > 150 || Math.abs(first - second) < 5) {
    first = between(rng, 40, 80);
    second = between(rng, 40, 80);
  }
  const firstQ = quantity("angleA", `angle at the ${s.firstPlace}`, first, "deg");
  const secondQ = quantity("angleB", `angle at the ${s.secondPlace}`, second, "deg");
  const apex = 180 - first - second;
  const apexQ = quantity("angleC", `angle at the ${s.target}`, apex, "deg", "between");
  const fromFirst = rng.float() < 0.5;
  const { a, b } = sidesFrom(base.value, first, second);
  const answerQ = quantity(fromFirst ? "toFirst" : "toSecond", `distance from the ${fromFirst ? s.firstPlace : s.secondPlace} to the ${s.target}`, fromFirst ? b : a, s.unit, "asked");
  const extra = s.distractor(rng);
  const [near, far] = fromFirst ? [second, first] : [first, second];
  const [baseText, apexText] = [num(base.value), num(apex)];
  const deg = (n: number) => `${num(n)}°`;
  const sideWork = (opposite: number, over: number) => `${baseText} × sin(${deg(opposite)}) ÷ sin(${deg(over)})`;
  const place = fromFirst ? s.firstPlace : s.secondPlace;

  const mistakes = mistakesFor(answerQ.value, [
    mistake((base.value * sinOf(far)) / sinOf(near), `That divides by the sine of the angle at the ${fromFirst ? s.secondPlace : s.firstPlace} instead of the angle at the ${s.target}. The baseline is opposite the angle at the ${s.target}.`, 1),
    mistake((base.value * sinOf(apex)) / sinOf(near), "That has the sine rule upside down: the baseline goes on top with the sine of the angle opposite the side you want, and the sine of the angle opposite the baseline underneath.", 1),
    mistake((base.value * Math.sin(near)) / Math.sin(apex), "That has the calculator in radian mode. Put it in degrees.", 1),
  ]);

  return {
    story: [s.opening(k, base), s.sighting(k, firstQ, secondQ), extra.line],
    question: para`How far is the ${asked(s.target)} from the ${place}?`,
    quantities: [base, firstQ, secondQ, extra.q, apexQ, answerQ],
    asked: answerQ,
    equations: [
      equation("angle at the target = 180° − the other two angles", ["angleC", "angleA", "angleB"], (v) => v.angleC - 180 + v.angleA + v.angleB),
      equation("distance ÷ sin(angle opposite it) = baseline ÷ sin(angle at the target)", [answerQ.id, "base", "angleC", fromFirst ? "angleB" : "angleA"], (v) => v[answerQ.id] * sinOf(v.angleC) - v.base * sinOf(fromFirst ? v.angleB : v.angleA)),
    ],
    relations: relations(
      `${SINE_RULE}: each side over the sine of the angle opposite it`,
      ["distance = baseline × sin(angle at the target) ÷ sin(angle at the post)", "The sine rule pairs a side with the angle opposite it, so the baseline goes with the angle at the target."],
      ["distance = baseline × cos(angle) ÷ cos(angle at the target)", "The sine rule uses sines, not cosines."],
    ),
    steps: [
      worked(`The three angles of a triangle add up to 180°, so the angle at the ${s.target} is what is left.`, "C = 180° − A − B", `180 − ${num(first)} − ${num(second)}`, apex, "deg", "angleC", [
        [`${num(first)} + ${num(second)}`, "That is the two angles together. The third is what is left of 180°."],
        [`90 − ${num(first)} − ${num(second)}`, "The angles of this triangle add up to 180°, not 90°; it is not a right-angled triangle."],
      ]),
      worked(
        `The side from the ${place} to the ${s.target} is opposite the angle at the ${fromFirst ? s.secondPlace : s.firstPlace}. The baseline is opposite the angle at the ${s.target}. Use the sine rule.`,
        `${SINE_RULE}, so distance = baseline × sin(${deg(near)}) ÷ sin(${apexText}°)`,
        sideWork(near, apex),
        answerQ.value,
        s.unit,
        answerQ.id,
        [
          [sideWork(far, apex), `That uses the angle at the ${place}. The side wanted is opposite the angle at the ${fromFirst ? s.secondPlace : s.firstPlace}.`],
          [`${baseText} × sin(${apexText}°) ÷ sin(${deg(near)})`, "The sine rule is the wrong way up: the baseline's sine goes underneath."],
          [`${baseText} × cos(${deg(near)}) ÷ cos(${apexText}°)`, "The sine rule uses sines, not cosines."],
        ],
      ),
    ],
    idea: "In any triangle a side divided by the sine of the angle opposite it is the same for all three sides. Know one such pair (the baseline and the angle at the far point) and you can find any other side.",
    hints: ["Sketch the triangle: the baseline, and the two lines to the far point.", "Work out the third angle first. Which side is opposite it?", "The sine rule pairs each side with the angle opposite it."],
    mistakes,
    keyWords: ["baseline", "angle"],
    answer: numberAnswer(answerQ),
    scene: { groups: [], props: [{ kind: s.prop, label: `${baseText} ${s.unit}` }], caption: s.caption(base.value), people: c.people },
    diagram: {
      kind: "triangle",
      a,
      b,
      c: base.value,
      unit: s.unit,
      labels: { c: `${baseText} ${s.unit}`, ...(fromFirst ? { b: "?" } : { a: "?" }) },
      refs: { c: "base", ...(fromFirst ? { b: answerQ.id } : { a: answerQ.id }) },
      right: false,
      angles: { A: deg(first), B: deg(second) },
      angleRefs: { A: "angleA", B: "angleB" },
      base: "c",
    } satisfies TriangleDiagram,
  };
}

/* ---------- Two bearings of a lighthouse ---------- */

const pad3 = (bearing: number) => String(bearing).padStart(3, "0");

function shipDraft(k: Kit): Draft {
  const { ctx, c } = k;
  const { rng } = ctx;
  const course = quantity("course", "course of the ferry", 5 * between(rng, 0, 38), "deg");
  const turn = 5 * between(rng, 4, 12);
  const lightAngle = 5 * between(rng, 3, 10);
  const first = quantity("bearing1", "bearing of the lighthouse at the start", course.value + turn, "deg");
  const second = quantity("bearing2", "bearing of the lighthouse after sailing", course.value + turn + lightAngle, "deg");
  const sailed = quantity("sailed", "distance sailed between the sightings", between(rng, 6, 30), "km");
  const height = quantity("tower", "height of the lighthouse", between(rng, 20, 60), "m", "distractor");
  const startQ = quantity("startAngle", "angle at the start between the course and the lighthouse", turn, "deg", "between");
  const lightQ = quantity("lightAngle", "angle at the lighthouse", lightAngle, "deg", "between");
  const interior = 180 - (turn + lightAngle);
  const distance = (sailed.value * sinOf(turn)) / sinOf(lightAngle);
  const answerQ = quantity("distance", "distance from the lighthouse at the second sighting", distance, "km", "asked");
  const longSide = (sailed.value * sinOf(interior)) / sinOf(lightAngle);
  const [d, t, l] = [num(sailed.value), num(turn), num(lightAngle)];
  const bearing = (q: Quantity) => given(q, `${pad3(q.value)}°`);

  return {
    story: [
      para`${k.at}, ${c.friend.run} ${c.friend.does("sail")} a ferry in a straight line on a ${key("course")} of ${bearing(course)}. A lighthouse stands on the shore, and ${c.friend.they} ${c.friend.does("take")} its bearing twice.`,
      para`At the first sighting the lighthouse is on a bearing of ${bearing(first)}. After sailing ${given(sailed)} further, the bearing is ${bearing(second)}. The lighthouse is ${given(height)} tall.`,
    ],
    question: para`How far is the ferry from the ${asked("lighthouse")} at the second sighting?`,
    quantities: [course, first, second, sailed, height, startQ, lightQ, answerQ],
    asked: answerQ,
    equations: [
      equation("start angle = first bearing − course", ["startAngle", "bearing1", "course"], (v) => v.startAngle - v.bearing1 + v.course),
      equation("angle at the lighthouse = second bearing − first bearing", ["lightAngle", "bearing2", "bearing1"], (v) => v.lightAngle - v.bearing2 + v.bearing1),
      equation("distance ÷ sin(start angle) = sailed ÷ sin(angle at the lighthouse)", ["distance", "startAngle", "sailed", "lightAngle"], (v) => v.distance * sinOf(v.lightAngle) - v.sailed * sinOf(v.startAngle)),
    ],
    relations: relations(
      `${SINE_RULE}: the distance is opposite the angle at the start, and the sailing is opposite the angle at the lighthouse`,
      ["distance = sailed × sin(first bearing) ÷ sin(second bearing)", "A bearing is measured from north. The angles of the triangle come from the course and the bearings."],
      ["distance = sailed ÷ sin(angle at the lighthouse)", "That leaves out the sine of the angle at the start, which belongs on top."],
    ),
    steps: [
      worked("A bearing is measured from north. The angle at the start between the course and the lighthouse is the difference of the two bearings.", "angle at the start = first bearing − course", `${num(first.value)} − ${num(course.value)}`, turn, "deg", "startAngle", [
        [`${num(course.value)} − ${num(first.value)}`, "The lighthouse bearing is the larger, so it goes first."],
      ]),
      worked("The second bearing is bigger than the first by the angle at the lighthouse, because an outside angle of a triangle is the sum of the two inside angles opposite it.", "angle at the lighthouse = second bearing − first bearing", `${num(second.value)} − ${num(first.value)}`, lightAngle, "deg", "lightAngle", [
        [`${num(second.value)} − ${num(course.value)}`, "That is the outside angle at the second point, not the angle at the lighthouse."],
      ]),
      worked(
        "The distance wanted is opposite the angle at the start, and the sailing is opposite the angle at the lighthouse. Use the sine rule.",
        `${SINE_RULE}, so distance = sailed × sin(${t}°) ÷ sin(${l}°)`,
        `${d} × sin(${t}°) ÷ sin(${l}°)`,
        distance,
        "km",
        "distance",
        [
          [`${d} × sin(${l}°) ÷ sin(${t}°)`, "The sine rule is the wrong way up: the angle opposite the distance goes on top."],
          [`${d} × sin(${num(first.value)}°) ÷ sin(${l}°)`, "A bearing is not an angle of the triangle: use the angle between the course and the lighthouse."],
        ],
      ),
    ],
    idea: "Two bearings and the distance sailed between them make a triangle with a known side. Its angles come from the differences of the bearings, and the sine rule gives the other sides.",
    hints: ["Sketch the course, and the two lines to the lighthouse from each point.", "What angle does each sighting make with the course? Subtract the course from the bearing.", "The angle at the lighthouse is the difference between the two bearings."],
    mistakes: mistakesFor(distance, [
      mistake((sailed.value * sinOf(first.value)) / sinOf(lightAngle), "That puts the first bearing in as an angle of the triangle. Use the angle between the course and the lighthouse.", 2),
      mistake(longSide, "That is the distance at the first sighting, not the second.", 2),
      mistake((sailed.value * sinOf(lightAngle)) / sinOf(turn), "The sine rule is the wrong way up: the angle opposite the distance goes on top.", 2),
      mistake((sailed.value * Math.sin(turn)) / Math.sin(lightAngle), "That has the calculator in radian mode. Put it in degrees.", 2),
    ]),
    keyWords: ["course", "bearing"],
    answer: numberAnswer(answerQ),
    scene: { groups: [], props: [{ kind: "ferry", label: `course ${pad3(course.value)}°` }], caption: `Two bearings of a lighthouse, ${d} km apart`, people: c.people },
    diagram: {
      kind: "triangle",
      a: distance,
      b: longSide,
      c: sailed.value,
      unit: "km",
      labels: { c: `${d} km`, a: "?" },
      refs: { c: "sailed", a: "distance" },
      right: false,
      angles: { A: `${t}°`, C: `${l}°` },
      angleRefs: { A: "startAngle", C: "lightAngle" },
      base: "c",
    },
  };
}

/* ---------- Two lengths and an opposite angle ---------- */

const FLAG_WORLDS: WorldId[] = ["school", "football", "farm", "construction", "rainforest", "market", "circus", "harbour"];

function flagDraft(k: Kit): Draft {
  const { ctx, c } = k;
  const { rng } = ctx;
  const near = quantity("near", "distance from the first surveyor to the second", 10 * between(rng, 10, 30), "m");
  const far = quantity("far", "distance from the second surveyor to the flag", 10 * Math.round((near.value * (1.15 + 0.45 * rng.float())) / 10), "m");
  const angle = quantity("angle", "angle at the first surveyor", between(rng, 30, 75), "deg");
  const flags = quantity("flags", "flags on the course", between(rng, 6, 18), "item", "distractor");
  const ratio = quantity("ratio", "sine of the angle at the flag", (near.value * sinOf(angle.value)) / far.value, "ratio", "between");
  const flagAngle = quantity("flagAngle", "angle at the flag", toDegrees(Math.asin(ratio.value)), "deg", "asked");
  const [n, f, a] = [num(near.value), num(far.value), num(angle.value)];
  return {
    story: [
      para`${k.at}, ${c.friend.run} and ${c.local.name}, ${c.local.role}, are laying out an orienteering course. The two of them stand ${given(near)} apart, and a flag is ${given(far)} from ${c.local.name}.`,
      para`Seen from ${c.friend.run}, the line to the other surveyor and the line to the flag make an ${key("angle")} of ${given(angle)}, and the flag is further from ${c.local.name} than the two of them are from each other. There are ${given(flags, `${flags.value} flags`)} on the whole course.`,
    ],
    question: para`What ${asked("angle")}, in degrees, do the lines from the flag to the two surveyors make?`,
    quantities: [near, far, angle, flags, ratio, flagAngle],
    asked: flagAngle,
    equations: [
      equation("sin(angle at the flag) = near × sin(angle) ÷ far", ["ratio", "near", "angle", "far"], (v) => v.ratio * v.far - v.near * sinOf(v.angle)),
      equation("angle at the flag = sin⁻¹(ratio)", ["flagAngle", "ratio"], (v) => v.flagAngle - toDegrees(Math.asin(v.ratio))),
    ],
    relations: relations(
      `${SINE_RULE}: sin(angle at the flag) ÷ distance between the surveyors = sin(angle) ÷ distance to the flag`,
      ["sin(angle at the flag) = far × sin(angle) ÷ near", "The distance between the surveyors is opposite the angle at the flag, so it goes with that sine."],
      ["angle at the flag = 180° − angle", "That would only be so if the two sides were equal and the triangle were isosceles."],
    ),
    steps: [
      worked(
        "The distance from the second surveyor to the flag is opposite the angle at the first surveyor, and the distance between the surveyors is opposite the angle at the flag. Put them in the sine rule.",
        `${SINE_RULE}, so sin(angle at the flag) = ${n} × sin(${a}°) ÷ ${f}`,
        `${n} × sin(${a}°) ÷ ${f}`,
        ratio.value,
        "ratio",
        "ratio",
        [
          [`${f} × sin(${a}°) ÷ ${n}`, "The sine rule is the wrong way up: it would give a sine bigger than 1."],
          [`${n} × cos(${a}°) ÷ ${f}`, "The sine rule uses sines, not cosines."],
        ],
      ),
      worked("The angle is the number whose sine is that ratio. The side opposite the known angle is the longer one, so the angle at the flag is the smaller of the two and cannot be obtuse. The calculator's answer is the one wanted.", "angle at the flag = sin⁻¹(ratio)", `sin⁻¹(${num(ratio.value)})`, flagAngle.value, "deg", "flagAngle", [
        [`cos⁻¹(${num(ratio.value)})`, "The ratio is a sine, so the inverse sine is the key to use."],
        [`180 − sin⁻¹(${num(ratio.value)})`, "That is the obtuse angle with the same sine. The longer side is opposite the larger angle, so the angle at the flag cannot be obtuse here."],
      ]),
    ],
    idea: "Two sides and an angle opposite one of them: the sine rule gives the sine of the angle opposite the other. When the known angle is opposite the longer side, the answer is the acute angle.",
    hints: ["Sketch the triangle and mark which side is opposite the angle you want.", "Write the sine rule with the two pairs you know.", "Rearrange for the sine of the unknown angle, then use the inverse sine key."],
    mistakes: mistakesFor(flagAngle.value, [
      mistake(toDegrees(Math.acos(ratio.value)), "That uses inverse cosine. The ratio is a sine, so the inverse sine is the key to use.", 1),
      mistake(180 - flagAngle.value, "That is the obtuse angle with the same sine. The longer side is opposite the larger angle, so the angle at the flag cannot be obtuse here.", 1),
      mistake(toDegrees(Math.atan(ratio.value)), "That uses inverse tangent. The ratio is a sine, so the inverse sine is the key to use.", 1),
    ]),
    keyWords: ["angle", "flag"],
    answer: numberAnswer(flagAngle),
    scene: { groups: [], props: [{ kind: "pennant", label: `${f} m` }], caption: `A flag ${f} m away, at ${a}° from the baseline`, people: c.people },
    diagram: (() => {
      // The surveyors at A and C, the flag at B: side a is the far distance, b the near one, and c runs from A to the flag.
      const toFlag = (near.value * Math.cos(toRadians(angle.value))) + Math.sqrt(far.value ** 2 - (near.value * sinOf(angle.value)) ** 2);
      return {
        kind: "triangle" as const,
        a: far.value,
        b: near.value,
        c: toFlag,
        unit: "m" as UnitId,
        labels: { a: `${f} m`, b: `${n} m` },
        refs: { a: "far", b: "near" },
        right: false,
        angles: { A: `${a}°`, B: "?" },
        angleRefs: { A: "angle", B: "flagAngle" },
      };
    })(),
  };
}

const sineRule: Generator = {
  id: "high.trig.sine-rule",
  level: "high",
  topic: TOPIC,
  title: "The sine rule",
  frames: ["river", "coast", "ship", "flag"],
  frameWorlds: { river: SIGHTINGS.river.worlds, coast: SIGHTINGS.coast.worlds, ship: ["harbour"], flag: FLAG_WORLDS },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    if (frame === "ship") return shipDraft(kit);
    if (frame === "flag") return flagDraft(kit);
    return sightingDraft(kit, frame as SightFrame);
  },
};

export const TRIGONOMETRY_BEARINGS: Generator[] = [sineRule];
