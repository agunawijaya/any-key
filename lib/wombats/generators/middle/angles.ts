import { asked, between, castFor, distinctMistakes, equation, given, key, mistake, para, quantity, relations, step, type Cast } from "../../author";
import { pickAside } from "../../asides";
import { clockTime } from "../../numbers";
import type { Draft, Generator, MakeContext, Mistake, Paragraph, Prop, Quantity, Run } from "../../types";
import { worldOf } from "../../worlds";

/*
 * Angles: the ones that share a straight line or a point, the three corners of
 * a triangle, the base angles of an isosceles one, the four corners of a
 * quadrilateral, and the angle between a clock's hands. Every answer is whole
 * degrees. The rule behind each (180 along a line, 360 round a point and in a
 * quadrilateral, 180 in a triangle) is never printed in the story; it is what
 * the hints and the worked steps bring out.
 */

const TOPIC = "angles";

const EXACT = { kind: "exact" } as const;

/** Wrong answers a player could type: whole, above zero, near the answer's size and different from the answer and each other. */
function sensible(answer: number, list: Mistake[]): Mistake[] {
  const near = (v: number) => v > 0 && v / answer <= 40 && answer / v <= 40;
  return distinctMistakes(
    answer,
    list.filter((m) => Number.isFinite(m.value) && Number.isInteger(m.value) && near(m.value)),
  );
}

/** An aside, when this problem has one, goes last, so the story's own sentences stay together. */
function withClosingAside(ctx: MakeContext, quantities: Quantity[], story: Paragraph[]): { quantities: Quantity[]; story: Paragraph[] } {
  const extra = pickAside(ctx, quantities);
  return extra ? { quantities: [...quantities, extra.quantity], story: [...story, extra.line] } : { quantities, story };
}

/** "a, b and c" for runs that carry their own marks. */
function listOf(items: Run[][]): Run[] {
  return items.flatMap((item, i) => [...(i === 0 ? [] : i === items.length - 1 ? [" and "] : [", "]), ...item]);
}

const degreesQuantity = (id: string, label: string, value: number, role: Quantity["role"] = "given") => quantity(id, label, value, "deg", role);

/** The size of a number as a word, for a sentence's first word. */
const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six"];

/**
 * `count` whole-degree parts that add up to `total`, none smaller than `least`,
 * cut at multiples of `grain` so the angles look like ones people measure.
 */
function partition(ctx: MakeContext, total: number, count: number, least: number, grain = 5): number[] {
  for (let tries = 0; tries < 400; tries++) {
    const cuts = new Set<number>();
    while (cuts.size < count - 1) cuts.add(grain * between(ctx.rng, 1, total / grain - 1));
    const edges = [0, ...[...cuts].sort((a, b) => a - b), total];
    const parts = edges.slice(1).map((edge, i) => edge - edges[i]);
    if (parts.every((p) => p >= least)) return parts;
  }
  const even = grain * Math.floor(total / count / grain);
  return Array.from({ length: count }, (_, i) => (i === count - 1 ? total - even * (count - 1) : even));
}

type Kit = { ctx: MakeContext; c: Cast };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx) });

/** The angle diagram: the parts in order, the unknown ones marked "?". */
function angleDiagram(around: 90 | 180 | 360, parts: { degrees: number; label: string; ref?: string }[]): Draft["diagram"] {
  return { kind: "angle", around, parts };
}

/* ---------- Angles along a line and round a point ---------- */

type PointFrame = "road" | "sunrise" | "fan" | "roundabout" | "pizza" | "spinner";

type PointShape = "missing" | "equal-pair" | "slices";

type PointSpec = { around: 180 | 360; noun: string; nouns: string; shapes: PointShape[]; prop: Prop["kind"] };

const POINT_SPECS: Record<PointFrame, PointSpec> = {
  road: { around: 180, noun: "angle", nouns: "angles", shapes: ["missing", "equal-pair"], prop: "signpost" },
  sunrise: { around: 180, noun: "wedge of sky", nouns: "wedges of sky", shapes: ["missing", "equal-pair", "slices"], prop: "pizza" },
  fan: { around: 180, noun: "panel", nouns: "panels", shapes: ["slices", "missing"], prop: "pizza" },
  roundabout: { around: 360, noun: "section", nouns: "sections", shapes: ["missing", "equal-pair", "slices"], prop: "roundabout" },
  pizza: { around: 360, noun: "slice", nouns: "slices", shapes: ["missing", "equal-pair", "slices"], prop: "pizza" },
  spinner: { around: 360, noun: "wedge", nouns: "wedges", shapes: ["missing", "equal-pair", "slices"], prop: "spinner" },
};

const SLICE_COUNTS: Record<180 | 360, number[]> = { 180: [3, 4, 5, 6, 9], 360: [4, 5, 6, 8, 9, 10, 12] };

const atAPoint: Generator = {
  id: "middle.angles.at-a-point",
  level: "middle",
  topic: TOPIC,
  title: "Angles that fill a line or a turn",
  frames: ["road", "sunrise", "fan", "roundabout", "pizza", "spinner"],
  make(ctx, frame) {
    const { c } = kitFor(ctx);
    const w = worldOf(ctx.world);
    const f = frame as PointFrame;
    const spec = POINT_SPECS[f];
    const shape = ctx.rng.pick(spec.shapes);
    const { around, noun, nouns } = spec;
    const where = around === 180 ? "a straight line" : "a full turn";
    const scene: Record<PointFrame, Paragraph> = {
      road: para`A straight road runs past ${w.places[0]}. Side roads leave it on one side, one after another, fanning out like half a wheel.`,
      sunrise: para`At sunrise ${c.friend.run} watches pie-shaped beams of light fan out across the sky from a point on the horizon, which is perfectly ${key("straight")}.`,
      fan: para`${c.local.name}, ${c.local.role}, opens a pie-shaped paper fan until it lies flat against a ${key("straight")} edge.`,
      roundabout: para`A roundabout near ${w.places[1]} has exit roads leaving it in different directions from its centre.`,
      pizza: para`${c.friend.run} cuts a round pizza from the centre into ${nouns}.`,
      spinner: para`The spinner of a board game about ${c.thing.plural} is a circle cut from its centre into coloured ${nouns}.`,
    };
    const props: Prop[] = [{ kind: spec.prop }];
    const wrongTotal = around === 180 ? 360 : 180;
    const idea = `Angles that meet along a straight line make a half turn, 180°; angles round a point make a full turn, 360°. The ${nouns} here fill ${where}.`;
    const hints = ["Sketch it. What do all the angles together make: a straight line or a full turn?", "A straight line is 180° and a full turn is 360°. Add up the angles you know.", "Take what you know away from the total."];

    if (shape === "slices") {
      const n = ctx.rng.pick(SLICE_COUNTS[around]);
      const k = between(ctx.rng, 2, Math.min(n - 1, 5));
      const each = around / n;
      const countQ = quantity("n", `number of equal ${nouns}`, n, "none");
      const takenQ = quantity("k", "number taken together", k, "none");
      const slice = degreesQuantity("each", `size of one ${noun}`, each, "between");
      const together = degreesQuantity("piece", `size of ${k} ${nouns}`, each * k, "asked");
      const story = [scene[f], para`It is cut into ${given(countQ, `${n} equal ${nouns}`)}.`, para`Take ${given(takenQ, `${k} of them`)} side by side.`];
      const quantities = [countQ, takenQ, slice, together];
      const closed = withClosingAside(ctx, quantities, story);
      const wrong: Mistake[] = [
        mistake(each, `That's the size of one ${noun}. The question asks for ${k} of them together.`, 1),
        mistake(Math.round(around / k), `That divides by the number taken, but the total should be shared across all ${n} ${nouns}.`, 0),
        mistake((n - k) * each, `That's the angle of the ${nouns} that were left, not the ones taken.`, 1),
      ];
      return {
        story: closed.story,
        question: para`How many ${asked("degrees")} do they make together?`,
        quantities: closed.quantities,
        asked: together,
        equations: [equation("equal parts × size of one = the whole", ["n", "each"], (v) => v.n * v.each - around), equation("angle together = number taken × size of one", ["piece", "k", "each"], (v) => v.piece - v.k * v.each)],
        relations: relations(`${k} × (${around}° ÷ ${n})`, [`${around}° ÷ ${k}`, "Share the whole across all the equal parts, not just the ones taken."], [`${around}° − ${k}`, "The number taken is a count of parts, not a number of degrees."]),
        steps: [step(`${n} equal ${nouns} share ${around}°.`, `${around} ÷ ${n}`, each, "deg", "each"), step(`${k} of them are ${k} times as big.`, `${k} × ${each}`, each * k, "deg", "piece")],
        idea: `${idea} When the parts are equal, one part is the whole divided by how many there are.`,
        hints: [hints[0], "Equal parts share the total equally. How big is one?", "Then count how many were taken."],
        mistakes: sensible(each * k, wrong),
        keyWords: ["straight", "equal"],
        answer: { kind: "number", value: each * k, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
        scene: { groups: [], props, caption: `${n} equal ${nouns}`, people: c.people },
        diagram: angleDiagram(around, Array.from({ length: n }, () => ({ degrees: each, label: "?", ref: "each" }))),
      };
    }

    if (shape === "missing") {
      const knownCount = around === 180 ? between(ctx.rng, 2, 3) : between(ctx.rng, 3, 4);
      const parts = partition(ctx, around, knownCount + 1, 20);
      const missingAt = ctx.rng.int(0, knownCount);
      const knownValues = parts.filter((_, i) => i !== missingAt);
      const known = knownValues.map((v, i) => degreesQuantity(`a${i + 1}`, `angle ${i + 1}`, v));
      const sum = degreesQuantity("sum", "the known angles together", knownValues.reduce((s, v) => s + v, 0), "between");
      const last = degreesQuantity("u", `the last ${noun}`, parts[missingAt], "asked");
      const story = [scene[f], para`${WORDS[knownCount]} of its ${WORDS[knownCount + 1].toLowerCase()} ${nouns} measure ${listOf(known.map((q) => [given(q)]))}. The last ${noun} takes up all the rest.`];
      const quantities = [...known, sum, last];
      const closed = withClosingAside(ctx, quantities, story);
      const wrong: Mistake[] = [
        mistake(sum.value, "That's the known angles added up. The last one is what is left of the total.", 1),
        mistake(wrongTotal - sum.value, `That takes the known angles from ${wrongTotal}°. Here they fill ${where}, which is ${around}°.`, 1),
        mistake(Math.round(around / (knownCount + 1)), `That shares ${around}° equally, but the ${nouns} aren't all the same size.`, 1),
      ];
      const ids = known.map((q) => q.id);
      return {
        story: closed.story,
        question: para`How many ${asked("degrees")} is the last ${noun}?`,
        quantities: closed.quantities,
        asked: last,
        equations: [equation("known angles added = sum", ["sum", ...ids], (v) => v.sum - ids.reduce((s, id) => s + v[id], 0)), equation(`last angle = ${around}° − sum`, ["u", "sum"], (v) => v.u - (around - v.sum))],
        relations: relations(`last = ${around}° − the others added`, [`last = the others added`, "The others don't fill the whole angle: the last one is what is missing."], [`last = ${wrongTotal}° − the others added`, `This one is ${where}, which is ${around}°.`]),
        steps: [step("Add the angles you know.", knownValues.join(" + "), sum.value, "deg", "sum"), step(`They must fill ${where}: ${around}°. What is left?`, `${around} − ${sum.value}`, last.value, "deg", "u")],
        idea,
        hints,
        mistakes: sensible(last.value, wrong),
        keyWords: ["straight", "last"],
        answer: { kind: "number", value: last.value, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
        scene: { groups: [], props, caption: `${knownCount + 1} angles fill ${where}`, people: c.people },
        diagram: angleDiagram(around, parts.map((v, i) => (i === missingAt ? { degrees: v, label: "?", ref: "u" } : { degrees: v, label: `${v}°`, ref: known[i - (i > missingAt ? 1 : 0)].id }))),
      };
    }

    const knownCount = ctx.rng.int(1, 2);
    const pair = 5 * between(ctx.rng, 4, Math.floor((around / 2 - 20) / 5));
    const rest = around - 2 * pair;
    const knownValues = knownCount === 1 ? [rest] : partition(ctx, rest, 2, 20);
    const known = knownValues.map((v, i) => degreesQuantity(`a${i + 1}`, `angle ${i + 1}`, v));
    const sum = degreesQuantity("sum", "the known angles together", rest, "between");
    const left = degreesQuantity("rest", "left for the other two", 2 * pair, "between");
    const each = degreesQuantity("u", `each of the other two ${nouns}`, pair, "asked");
    const total = knownCount + 2;
    const intro = knownCount === 1 ? para`One of them measures ${given(known[0])}` : para`Two of them measure ${given(known[0])} and ${given(known[1])}`;
    const story = [scene[f], para`It has ${WORDS[total].toLowerCase()} ${nouns}. ${intro}, and the other two are exactly the same size as each other.`];
    const quantities = [...known, ...(knownCount === 2 ? [sum] : []), left, each];
    const closed = withClosingAside(ctx, quantities, story);
    const wrong: Mistake[] = [
      mistake(2 * pair, "That's what is left for the two of them together. Share it between the two to get one.", knownCount === 1 ? 1 : 2),
      mistake(Math.round((wrongTotal - rest) / 2), `That takes the known angle from ${wrongTotal}°. Here they fill ${where}, which is ${around}°.`, knownCount === 1 ? 0 : 1),
      mistake(Math.round(around / total), `That shares ${around}° equally between all ${total}, but the known ones are different.`, 0),
    ];
    const ids = known.map((q) => q.id);
    return {
      story: closed.story,
      question: para`How many ${asked("degrees")} is each of the other two ${nouns}?`,
      quantities: closed.quantities,
      asked: each,
      equations: [
        ...(knownCount === 2 ? [equation("known angles added = sum", ["sum", ...ids], (v) => v.sum - ids.reduce((s, id) => s + v[id], 0))] : []),
        equation(`left = ${around}° − the known angles`, ["rest", ...(knownCount === 2 ? ["sum"] : ids)], (v) => v.rest - (around - (knownCount === 2 ? v.sum : v[ids[0]]))),
        equation("two equal angles = left", ["u", "rest"], (v) => 2 * v.u - v.rest),
      ],
      relations: relations(`each = (${around}° − the known angles) ÷ 2`, [`each = ${around}° − the known angles`, "That's what both of them share. Split it in two."], [`each = ${around}° ÷ ${total}`, "The known angles are different sizes, so the total doesn't share equally."]),
      steps: [
        ...(knownCount === 2 ? [step("Add the angles you know.", `${knownValues[0]} + ${knownValues[1]}`, rest, "deg", "sum")] : []),
        step(`They must fill ${where}: ${around}°. What is left for the other two?`, `${around} − ${rest}`, 2 * pair, "deg", "rest"),
        step("The other two are equal, so share it.", `${2 * pair} ÷ 2`, pair, "deg", "u"),
      ],
      idea,
      hints: [hints[0], "Take away the angles you know to see what the equal pair share.", "They are equal, so split what is left in two."],
      mistakes: sensible(pair, wrong),
      keyWords: ["straight", "same size"],
      answer: { kind: "number", value: pair, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
      scene: { groups: [], props, caption: `${total} angles fill ${where}`, people: c.people },
      diagram: angleDiagram(around, [...knownValues.map((v, i) => ({ degrees: v, label: `${v}°`, ref: known[i].id })), { degrees: pair, label: "?", ref: "u" }, { degrees: pair, label: "?", ref: "u" }]),
    };
  },
};

/* ---------- Triangles ---------- */

type TriangleFrame = "flowerbed" | "ramp" | "sail" | "slide";

type TriangleShape = "two-known" | "right" | "ratio";

const TRIANGLE_SHAPES: Record<TriangleFrame, TriangleShape[]> = {
  flowerbed: ["two-known", "ratio"],
  ramp: ["right"],
  sail: ["two-known", "ratio"],
  slide: ["right"],
};

/** Ratios of three angles whose parts divide 180 evenly. */
const RATIOS: [number, number, number][] = [
  [1, 2, 3],
  [2, 3, 4],
  [1, 3, 5],
  [3, 4, 5],
  [1, 4, 5],
  [2, 3, 7],
  [1, 2, 6],
  [2, 5, 8],
];

const triangle: Generator = {
  id: "middle.angles.triangle",
  level: "middle",
  topic: TOPIC,
  title: "Inside a triangle",
  frames: ["flowerbed", "ramp", "sail", "slide"],
  make(ctx, frame) {
    const { c } = kitFor(ctx);
    const w = worldOf(ctx.world);
    const f = frame as TriangleFrame;
    const shape = ctx.rng.pick(TRIANGLE_SHAPES[f]);
    const props: Record<TriangleFrame, Prop[]> = { flowerbed: [{ kind: "garden-bed" }], ramp: [{ kind: "ramp" }], sail: [{ kind: "sail" }], slide: [{ kind: "slide" }] };
    const opening: Record<TriangleFrame, Paragraph> = {
      flowerbed: para`${c.friend.run} digs a triangular flower bed in the corner of the garden by ${w.places[0]}.`,
      ramp: para`A loading ramp by ${w.places[0]} is a triangle seen from the side: it has a ${key("right angle")} where it meets the wall.`,
      sail: para`${c.local.name}, ${c.local.role}, sews a triangular sail for a small boat.`,
      slide: para`A garden slide makes a triangle with the ground and its ladder, and the ladder stands at a ${key("right angle")} to the ground.`,
    };
    const idea = "The three angles inside any triangle add up to 180°.";
    const hint = "The three angles of a triangle always make 180° together.";

    if (shape === "ratio") {
      const [r1, r2, r3] = ctx.rng.pick(RATIOS);
      const partsTotal = r1 + r2 + r3;
      const each = 180 / partsTotal;
      const ask = ctx.rng.float() < 0.5 ? "largest" : "smallest";
      const target = ask === "largest" ? r3 : r1;
      const rs = [r1, r2, r3].map((v, i) => quantity(`r${i + 1}`, `ratio part ${i + 1}`, v, "none"));
      const partsQ = quantity("parts", "equal parts in all", partsTotal, "none", "between");
      const one = degreesQuantity("each", "size of one part", each, "between");
      const answerQ = degreesQuantity("angle", `the ${ask} angle`, target * each, "asked");
      const story = [opening[f], para`Its three angles are in the ratio ${given(rs[0])} : ${given(rs[1])} : ${given(rs[2])}.`];
      const quantities = [...rs, partsQ, one, answerQ];
      const closed = withClosingAside(ctx, quantities, story);
      const wrong: Mistake[] = [
        mistake(each, "That's the size of one part. The angle is several parts.", 2),
        mistake((ask === "largest" ? r1 : r3) * each, `That's the ${ask === "largest" ? "smallest" : "largest"} angle, the other end of the ratio.`, 2),
        mistake(r2 * each, "That's the middle angle, not the one the question asks for.", 2),
        mistake(Math.round(180 / target), "That shares 180° by the angle's own parts instead of by all the parts.", 1),
      ];
      return {
        story: closed.story,
        question: para`How many ${asked("degrees")} is the ${ask} angle?`,
        quantities: closed.quantities,
        asked: answerQ,
        equations: [
          equation("parts = the ratio numbers added", ["parts", "r1", "r2", "r3"], (v) => v.parts - v.r1 - v.r2 - v.r3),
          equation("one part × parts = 180°", ["each", "parts"], (v) => v.each * v.parts - 180),
          equation(`${ask} angle = its parts × one part`, ["angle", ask === "largest" ? "r3" : "r1", "each"], (v) => v.angle - v[ask === "largest" ? "r3" : "r1"] * v.each),
        ],
        relations: relations("angle = (180° ÷ all the parts) × its parts", ["angle = 180° ÷ its parts", "All three parts share the 180°, not just this angle's."], ["angle = 180° × its parts", "The angles must add to 180°, so the answer can't be bigger than that."]),
        steps: [
          step("Add up the parts of the ratio.", `${r1} + ${r2} + ${r3}`, partsTotal, "none", "parts"),
          step("The three angles share 180°, so one part is:", `180 ÷ ${partsTotal}`, each, "deg", "each"),
          step(`The ${ask} angle has ${target} parts.`, `${target} × ${each}`, target * each, "deg", "angle"),
        ],
        idea: `${idea} A ratio splits that 180° into equal parts.`,
        hints: ["How many equal parts does the ratio make in all?", hint, "Find one part, then multiply by the parts the angle has."],
        mistakes: sensible(target * each, wrong),
        keyWords: ["ratio"],
        answer: { kind: "number", value: target * each, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
        scene: { groups: [], props: props[f], caption: `Angles in the ratio ${r1} : ${r2} : ${r3}`, people: c.people },
        diagram: angleDiagram(180, [r1, r2, r3].map((r, i) => ({ degrees: r * each, label: r === target && ((ask === "largest" && i === 2) || (ask === "smallest" && i === 0)) ? "?" : `${r} parts`, ref: r === target && ((ask === "largest" && i === 2) || (ask === "smallest" && i === 0)) ? "angle" : `r${i + 1}` }))),
      };
    }

    if (shape === "right") {
      const a = 5 * between(ctx.rng, 3, 15);
      const rightAngle = a === 45 ? a + 5 : a;
      const other = 90 - rightAngle;
      const known = degreesQuantity("a", "the known angle", rightAngle);
      const sum = degreesQuantity("sum", "the two known angles together", rightAngle + 90, "between");
      const last = degreesQuantity("u", "the third angle", other, "asked");
      const story = [opening[f], para`One of the other two angles measures ${given(known)}.`];
      const closed = withClosingAside(ctx, [known, sum, last], story);
      const wrong: Mistake[] = [
        mistake(180 - rightAngle, "That forgets the right angle. A right angle is 90° and it is one of the three.", 1),
        mistake(rightAngle + 90, "That's the two known angles added together. The third is what is left of 180°.", 1),
        mistake(90, "That is what is left after the right angle only. The known angle is one of the three, too.", 1),
      ];
      return {
        story: closed.story,
        question: para`How many ${asked("degrees")} is the third angle?`,
        quantities: closed.quantities,
        asked: last,
        equations: [equation("two known angles = 90° + known", ["sum", "a"], (v) => v.sum - (90 + v.a)), equation("third = 180° − the two known", ["u", "sum"], (v) => v.u - (180 - v.sum))],
        relations: relations("third = 180° − 90° − known angle", ["third = 180° − known angle", "A right angle is also one of the three: take its 90° off too."], ["third = 90° + known angle", "The three angles must add to 180°, so the third is what is left."]),
        steps: [step("A right angle is 90°. Add the known angle.", `90 + ${rightAngle}`, rightAngle + 90, "deg", "sum"), step("The three angles make 180°. What is left?", `180 − ${rightAngle + 90}`, other, "deg", "u")],
        idea: `${idea} A right angle is one of them.`,
        hints: ["How big is a right angle?", hint, "Add the two angles you know, then take them from 180°."],
        mistakes: sensible(other, wrong),
        keyWords: ["right angle"],
        answer: { kind: "number", value: other, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
        scene: { groups: [], props: props[f], caption: "A triangle with a right angle", people: c.people },
        diagram: angleDiagram(180, [{ degrees: 90, label: "90°" }, { degrees: rightAngle, label: `${rightAngle}°`, ref: "a" }, { degrees: other, label: "?", ref: "u" }]),
      };
    }

    const [a, b, third] = ((): number[] => {
      for (let tries = 0; tries < 200; tries++) {
        const [p, q, r] = partition(ctx, 180, 3, 20);
        if (new Set([p, q, r]).size === 3) return [p, q, r];
      }
      return [40, 60, 80];
    })();
    const first = degreesQuantity("a", "the first known angle", a);
    const second = degreesQuantity("b", "the second known angle", b);
    const sum = degreesQuantity("sum", "the two known angles together", a + b, "between");
    const last = degreesQuantity("u", "the third angle", third, "asked");
    const story = [opening[f], para`Two of its angles measure ${given(first)} and ${given(second)}.`];
    const closed = withClosingAside(ctx, [first, second, sum, last], story);
    const wrong: Mistake[] = [
      mistake(a + b, "That's the two known angles added up. The third is what is left of 180°.", 1),
      mistake(360 - a - b, "That takes the known angles from 360°. A triangle's angles add to 180°.", 1),
      mistake(Math.round(180 / 3), "That shares 180° equally, but the angles are different sizes.", 1),
    ];
    return {
      story: closed.story,
      question: para`How many ${asked("degrees")} is the third angle?`,
      quantities: closed.quantities,
      asked: last,
      equations: [equation("two known angles = sum", ["sum", "a", "b"], (v) => v.sum - v.a - v.b), equation("third = 180° − sum", ["u", "sum"], (v) => v.u - (180 - v.sum))],
      relations: relations("third = 180° − the two known angles", ["third = the two known angles added", "They don't fill the whole triangle: the third is what's left."], ["third = 360° − the two known angles", "A triangle's angles make 180°, not 360°."]),
      steps: [step("Add the two angles you know.", `${a} + ${b}`, a + b, "deg", "sum"), step("The three angles make 180°. What is left?", `180 − ${a + b}`, third, "deg", "u")],
      idea,
      hints: ["How many degrees do the three angles of a triangle make together?", "Add the two you know.", "Take that from the total."],
      mistakes: sensible(third, wrong),
      keyWords: ["triangular"],
      answer: { kind: "number", value: third, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
      scene: { groups: [], props: props[f], caption: "Three angles, one unknown", people: c.people },
      diagram: angleDiagram(180, [{ degrees: a, label: `${a}°`, ref: "a" }, { degrees: b, label: `${b}°`, ref: "b" }, { degrees: third, label: "?", ref: "u" }]),
    };
  },
};

/* ---------- Isosceles triangles ---------- */

type IsoFrame = "pennant" | "gable" | "tent" | "bunting";

type IsoShape = "from-apex" | "from-base";

const BASE_RANGES: Record<IsoFrame, [number, number]> = { pennant: [65, 80], gable: [25, 45], tent: [50, 68], bunting: [55, 75] };

const isosceles: Generator = {
  id: "middle.angles.isosceles",
  level: "middle",
  topic: TOPIC,
  title: "Two equal angles",
  frames: ["pennant", "gable", "tent", "bunting"],
  make(ctx, frame) {
    const { c } = kitFor(ctx);
    const w = worldOf(ctx.world);
    const f = frame as IsoFrame;
    const shape: IsoShape = ctx.rng.pick(["from-apex", "from-base"]);
    const [lo, hi] = BASE_RANGES[f];
    const base = between(ctx.rng, lo, hi);
    const apex = 180 - 2 * base;
    const props: Record<IsoFrame, Prop[]> = { pennant: [{ kind: "pennant" }], gable: [{ kind: "gable-roof" }], tent: [{ kind: "tent-rope" }], bunting: [{ kind: "pennant" }] };
    const opening: Record<IsoFrame, Paragraph> = {
      pennant: para`${c.friend.run} cuts a pennant from felt in the shape of an ${key("isosceles")} triangle: two of its sides are the same length.`,
      gable: para`The end wall of the shed by ${w.places[0]} has a triangular ${key("gable")} under the roof, with two sloping sides of the same length.`,
      tent: para`The front of ${c.local.name}'s tent is an ${key("isosceles")} triangle: the two sloping sides are equal.`,
      bunting: para`${c.friend.run} hangs bunting made of ${key("isosceles")} triangles, each with two equal sides.`,
    };
    const fact = "That makes the two angles at the ends of the base equal, too.";
    const idea = "In an isosceles triangle the two angles at the ends of the base are equal, and all three angles add up to 180°.";

    if (shape === "from-apex") {
      const apexQ = degreesQuantity("apex", "the angle at the top", apex);
      const rest = degreesQuantity("rest", "left for the two base angles", 2 * base, "between");
      const baseQ = degreesQuantity("u", "each base angle", base, "asked");
      const story = [opening[f], para`The angle at the very top, between the two equal sides, measures ${given(apexQ)}. ${fact}`];
      const closed = withClosingAside(ctx, [apexQ, rest, baseQ], story);
      const wrong: Mistake[] = [
        mistake(2 * base, "That's both base angles together. They're equal, so share it between the two.", 1),
        mistake(Math.round(apex / 2), "That halves the angle at the top, but it's the base angles that share what is left of 180°.", 0),
        mistake(Math.round((180 - 2 * apex) > 0 ? 180 - 2 * apex : 0), "That treats the top angle as one of the equal pair. The equal angles are at the ends of the base.", 0),
      ];
      return {
        story: closed.story,
        question: para`How many ${asked("degrees")} is each of the two equal base angles?`,
        quantities: closed.quantities,
        asked: baseQ,
        equations: [equation("left = 180° − top angle", ["rest", "apex"], (v) => v.rest - (180 - v.apex)), equation("2 × base angle = left", ["u", "rest"], (v) => 2 * v.u - v.rest)],
        relations: relations("base angle = (180° − top angle) ÷ 2", ["base angle = 180° − top angle", "That is both base angles together: split it in two."], ["base angle = top angle ÷ 2", "The top angle is only one of the three: the base angles share what is left of 180°."]),
        steps: [step("The three angles make 180°. What is left once the top is taken off?", `180 − ${apex}`, 2 * base, "deg", "rest"), step("The two base angles are equal, so share it.", `${2 * base} ÷ 2`, base, "deg", "u")],
        idea,
        hints: ["How many degrees do the three angles of a triangle make?", "Take the top angle away. What is left belongs to two angles.", "The two base angles are equal: split it in two."],
        mistakes: sensible(base, wrong),
        keyWords: ["isosceles", "gable", "same length", "equal"],
        answer: { kind: "number", value: base, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
        scene: { groups: [], props: props[f], caption: "An isosceles triangle", people: c.people },
        diagram: angleDiagram(180, [{ degrees: base, label: "?", ref: "u" }, { degrees: apex, label: `${apex}°`, ref: "apex" }, { degrees: base, label: "?", ref: "u" }]),
      };
    }

    const baseQ = degreesQuantity("b", "each base angle", base);
    const both = degreesQuantity("both", "the two base angles together", 2 * base, "between");
    const apexQ = degreesQuantity("u", "the angle at the top", apex, "asked");
    const story = [opening[f], para`Each of the two angles at the ends of the base measures ${given(baseQ)}. ${fact}`];
    const closed = withClosingAside(ctx, [baseQ, both, apexQ], story);
    const wrong: Mistake[] = [
      mistake(180 - base, "That takes only one base angle from 180°. There are two of them.", 1),
      mistake(2 * base, "That's the two base angles added up. The angle at the top is what is left of 180°.", 1),
      mistake(Math.round(90 - base), "That's half way: the angle at the top is the whole of what is left, not half of it.", 1),
    ];
    return {
      story: closed.story,
      question: para`How many ${asked("degrees")} is the angle at the top?`,
      quantities: closed.quantities,
      asked: apexQ,
      equations: [equation("both base angles = 2 × base angle", ["both", "b"], (v) => v.both - 2 * v.b), equation("top angle = 180° − both base angles", ["u", "both"], (v) => v.u - (180 - v.both))],
      relations: relations("top angle = 180° − 2 × base angle", ["top angle = 180° − base angle", "There are two base angles, and both come off the 180°."], ["top angle = 2 × base angle", "The angle at the top is what is left, not the base angles added."]),
      steps: [step("There are two equal base angles.", `2 × ${base}`, 2 * base, "deg", "both"), step("The three angles make 180°. What is left for the top?", `180 − ${2 * base}`, apex, "deg", "u")],
      idea,
      hints: ["How many base angles are there, and are they the same size?", "Add the two base angles together.", "Take that from the 180° of the whole triangle."],
      mistakes: sensible(apex, wrong),
      keyWords: ["isosceles", "gable", "same length", "equal"],
      answer: { kind: "number", value: apex, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
      scene: { groups: [], props: props[f], caption: "An isosceles triangle", people: c.people },
      diagram: angleDiagram(180, [{ degrees: base, label: `${base}°`, ref: "b" }, { degrees: apex, label: "?", ref: "u" }, { degrees: base, label: `${base}°`, ref: "b" }]),
    };
  },
};

/* ---------- Four-sided shapes ---------- */

type QuadFrame = "paddock" | "patio" | "park" | "tile";

type QuadShape = "three-known" | "kite" | "parallelogram";

const quadrilateral: Generator = {
  id: "middle.angles.quadrilateral",
  level: "middle",
  topic: TOPIC,
  title: "Four corners",
  frames: ["paddock", "patio", "park", "tile"],
  make(ctx, frame) {
    const { c } = kitFor(ctx);
    const w = worldOf(ctx.world);
    const f = frame as QuadFrame;
    const shape: QuadShape = ctx.rng.pick(["three-known", "kite", "parallelogram"]);
    const props: Record<QuadFrame, Prop[]> = { paddock: [{ kind: "paddock-fence" }], patio: [{ kind: "patio" }], park: [{ kind: "park-paths" }], tile: [{ kind: "tiled-floor" }] };
    const opening: Record<QuadFrame, Paragraph> = {
      paddock: para`${c.friend.run} walks round a four-sided paddock behind ${w.places[0]}.`,
      patio: para`${c.local.name}, ${c.local.role}, is laying a four-sided patio.`,
      park: para`A four-sided lawn lies in the middle of the park near ${w.places[1]}.`,
      tile: para`${c.local.name}, ${c.local.role}, cuts a four-sided tile for a mosaic.`,
    };
    const idea = "The four angles inside any four-sided shape add up to 360°.";

    if (shape === "three-known") {
      const [a, b, third, fourth] = ((): number[] => {
        for (let tries = 0; tries < 300; tries++) {
          const parts = partition(ctx, 360, 4, 40);
          if (parts.every((p) => p <= 150)) return parts;
        }
        return [80, 90, 100, 90];
      })();
      const known = [a, b, third].map((v, i) => degreesQuantity(`a${i + 1}`, `angle ${i + 1}`, v));
      const sum = degreesQuantity("sum", "the three known angles together", a + b + third, "between");
      const last = degreesQuantity("u", "the fourth angle", fourth, "asked");
      const story = [opening[f], para`Three of its corners measure ${listOf(known.map((q) => [given(q)]))}.`];
      const closed = withClosingAside(ctx, [...known, sum, last], story);
      const wrong: Mistake[] = [
        mistake(a + b + third, "That's the three known angles added up. The fourth is what is left of 360°.", 1),
        mistake(180 - a - b - third > 0 ? 180 - a - b - third : 360 - (a + b), "That uses a total of 180°, which is for a triangle. A four-sided shape makes 360°.", 1),
        mistake(Math.round(360 / 4), "That shares 360° equally, but the corners are different sizes.", 1),
      ];
      return {
        story: closed.story,
        question: para`How many ${asked("degrees")} is the fourth corner?`,
        quantities: closed.quantities,
        asked: last,
        equations: [equation("three known angles = sum", ["sum", "a1", "a2", "a3"], (v) => v.sum - v.a1 - v.a2 - v.a3), equation("fourth = 360° − sum", ["u", "sum"], (v) => v.u - (360 - v.sum))],
        relations: relations("fourth = 360° − the three known angles", ["fourth = 180° − the three known angles", "180° is for a triangle. A four-sided shape makes 360°."], ["fourth = the three known angles added", "They don't fill the whole shape: the fourth is what's left."]),
        steps: [step("Add the three angles you know.", `${a} + ${b} + ${third}`, a + b + third, "deg", "sum"), step("The four angles make 360°. What is left?", `360 − ${a + b + third}`, fourth, "deg", "u")],
        idea,
        hints: ["A four-sided shape can be cut into two triangles. How many degrees is that?", "Add the three angles you know.", "Take that from the total."],
        mistakes: sensible(fourth, wrong),
        keyWords: ["four-sided"],
        answer: { kind: "number", value: fourth, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
        scene: { groups: [], props: props[f], caption: "Four corners, one unknown", people: c.people },
        diagram: angleDiagram(360, [...known.map((q) => ({ degrees: q.value, label: `${q.value}°`, ref: q.id })), { degrees: fourth, label: "?", ref: "u" }]),
      };
    }

    if (shape === "kite") {
      const [equal, a, b] = ((): number[] => {
        for (let tries = 0; tries < 300; tries++) {
          const pair = 5 * between(ctx.rng, 8, 22);
          const first = 5 * between(ctx.rng, 8, 28);
          const second = 360 - 2 * pair - first;
          if (second >= 30 && second <= 150 && second !== first) return [pair, first, second];
        }
        return [90, 70, 110];
      })();
      const first = degreesQuantity("a", "the first known angle", a);
      const second = degreesQuantity("b", "the second known angle", b);
      const sum = degreesQuantity("sum", "the two known angles together", a + b, "between");
      const left = degreesQuantity("rest", "left for the equal pair", 2 * equal, "between");
      const each = degreesQuantity("u", "each of the equal corners", equal, "asked");
      const story = [opening[f], para`It is a ${key("kite")} shape: two opposite corners measure ${given(first)} and ${given(second)}, and the other two corners are the same size as each other.`];
      const closed = withClosingAside(ctx, [first, second, sum, left, each], story);
      const wrong: Mistake[] = [
        mistake(2 * equal, "That's the two equal corners added together. Share it between them.", 2),
        mistake(Math.round((180 - a - b) / 2) > 0 ? Math.round((180 - a - b) / 2) : Math.round(360 / 4), "That uses a total of 180°, which is for a triangle. A four-sided shape makes 360°.", 1),
        mistake(Math.round((360 - a) / 3), "That shares what is left after one corner between three. Only the equal pair shares what remains after both known corners.", 1),
      ];
      return {
        story: closed.story,
        question: para`How many ${asked("degrees")} is each of the other two corners?`,
        quantities: closed.quantities,
        asked: each,
        equations: [equation("sum = a + b", ["sum", "a", "b"], (v) => v.sum - v.a - v.b), equation("left = 360° − sum", ["rest", "sum"], (v) => v.rest - (360 - v.sum)), equation("2 × each = left", ["u", "rest"], (v) => 2 * v.u - v.rest)],
        relations: relations("each = (360° − the two known angles) ÷ 2", ["each = 360° − the two known angles", "That's what both of them share. Split it in two."], ["each = (180° − the two known angles) ÷ 2", "180° is for a triangle. A four-sided shape makes 360°."]),
        steps: [step("Add the two angles you know.", `${a} + ${b}`, a + b, "deg", "sum"), step("The four angles make 360°. What is left for the equal pair?", `360 − ${a + b}`, 2 * equal, "deg", "rest"), step("The pair are equal, so share it.", `${2 * equal} ÷ 2`, equal, "deg", "u")],
        idea,
        hints: ["How many degrees do the four angles of a four-sided shape make?", "Take the two angles you know away from the total.", "The other two are equal: split what is left in two."],
        mistakes: sensible(equal, wrong),
        keyWords: ["kite", "same size"],
        answer: { kind: "number", value: equal, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
        scene: { groups: [], props: props[f], caption: "A kite shape", people: c.people },
        diagram: angleDiagram(360, [{ degrees: a, label: `${a}°`, ref: "a" }, { degrees: equal, label: "?", ref: "u" }, { degrees: b, label: `${b}°`, ref: "b" }, { degrees: equal, label: "?", ref: "u" }]),
      };
    }

    const a = 5 * between(ctx.rng, 10, 26);
    const corner = a === 90 ? 95 : a;
    const other = 180 - corner;
    const known = degreesQuantity("a", "the known corner", corner);
    const twice = degreesQuantity("two", "two of the corners together", 2 * corner, "between");
    const left = degreesQuantity("rest", "left for the other two", 360 - 2 * corner, "between");
    const next = degreesQuantity("u", "the corner next to it", other, "asked");
    const story = [opening[f], para`It is a ${key("parallelogram")}: opposite corners are equal. One corner measures ${given(known)}.`];
    const closed = withClosingAside(ctx, [known, twice, left, next], story);
    const wrong: Mistake[] = [
      mistake(360 - 2 * corner, "That's the other two corners together. Share it between them.", 2),
      mistake(360 - corner, "That takes only one corner from 360°. Its opposite corner is the same size, so there are two of them.", 1),
      mistake(corner, "That's the opposite corner, which is equal to the known one. The question asks for the next corner.", 0),
    ];
    return {
      story: closed.story,
      question: para`How many ${asked("degrees")} is the corner next to it?`,
      quantities: closed.quantities,
      asked: next,
      equations: [equation("two equal corners = 2 × a", ["two", "a"], (v) => v.two - 2 * v.a), equation("left = 360° − two", ["rest", "two"], (v) => v.rest - (360 - v.two)), equation("2 × next = left", ["u", "rest"], (v) => 2 * v.u - v.rest)],
      relations: relations("next = (360° − 2 × known) ÷ 2", ["next = 360° − known", "The known corner has an equal opposite one, and the other pair is equal too."], ["next = known", "Only the opposite corner is equal to the known one."]),
      steps: [step("Opposite corners are equal, so two corners are the known size.", `2 × ${corner}`, 2 * corner, "deg", "two"), step("The four angles make 360°. What is left for the other pair?", `360 − ${2 * corner}`, 360 - 2 * corner, "deg", "rest"), step("The other pair are equal, so share it.", `${360 - 2 * corner} ÷ 2`, other, "deg", "u")],
      idea: `${idea} In a parallelogram opposite angles are equal.`,
      hints: ["Which corners are equal in a parallelogram?", "Two corners are the known size. What is left for the other two?", "Those two are equal: share what is left."],
      mistakes: sensible(other, wrong),
      keyWords: ["parallelogram", "opposite"],
      answer: { kind: "number", value: other, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
      scene: { groups: [], props: props[f], caption: "A parallelogram", people: c.people },
      diagram: angleDiagram(360, [{ degrees: corner, label: `${corner}°`, ref: "a" }, { degrees: other, label: "?", ref: "u" }, { degrees: corner, label: `${corner}°`, ref: "a" }, { degrees: other, label: "?", ref: "u" }]),
    };
  },
};

/* ---------- The hands of a clock ---------- */

type ClockFrame = "wall" | "station" | "tower" | "oven";

const clock: Generator = {
  id: "middle.angles.clock",
  level: "middle",
  topic: TOPIC,
  title: "The hands of a clock",
  frames: ["wall", "station", "tower", "oven"],
  make(ctx, frame) {
    const { c } = kitFor(ctx);
    const f = frame as ClockFrame;
    let time = 0;
    let hourAngle = 0;
    let minuteAngle = 0;
    let gap = 0;
    for (let tries = 0; tries < 200; tries++) {
      time = 10 * between(ctx.rng, 36, 125);
      hourAngle = 0.5 * (time % 720);
      minuteAngle = 6 * (time % 60);
      gap = Math.abs(hourAngle - minuteAngle);
      if (gap % 360 !== 0) break;
    }
    const smaller = gap > 180 ? 360 - gap : gap;
    const folded = gap > 180;
    const hours12 = Math.floor(time / 60) % 12;
    const minutes = time % 60;

    const at = quantity("time", "time shown", time, "clock");
    const hour = degreesQuantity("hour", "angle of the hour hand from 12", hourAngle, "between");
    const minute = quantity("minute", "angle of the minute hand from 12", minuteAngle, "deg", "between", true);
    const diff = degreesQuantity("diff", "angle between the hands, the long way or the short", gap, folded ? "between" : "asked");
    const small = degreesQuantity("angle", "the smaller angle between the hands", smaller, "asked");
    const decoys: Record<ClockFrame, Decoy> = {
      wall: decoy("rim", "width of the clock", between(ctx.rng, 25, 45), "cm", (q) => para`The clock is ${given(q)} across.`),
      station: decoy("platform", "platform number", between(ctx.rng, 2, 9), "item", (q) => para`It hangs above platform ${given(q, String(q.value))}.`),
      tower: decoy("tower", "height of the tower", between(ctx.rng, 18, 60), "m", (q) => para`The tower is ${given(q)} high.`),
      oven: decoy("timer", "minutes on the oven timer", 5 * between(ctx.rng, 2, 12), "min", (q) => para`The oven timer is set for ${given(q)}.`),
    };
    const extra = ctx.rng.float() < 0.5 ? decoys[f] : undefined;
    const opening: Record<ClockFrame, Paragraph> = {
      wall: para`The round clock on the wall above the door shows ${given(at)}.`,
      station: para`${c.friend.run} looks up at the platform clock, which shows ${given(at)}.`,
      tower: para`The clock on the town tower shows ${given(at)} to ${c.local.name}, ${c.local.role}.`,
      oven: para`The round clock on the kitchen wall shows ${given(at)}.`,
    };
    const story = [opening[f], ...(extra ? [extra.line] : []), para`The hands of the clock make an ${key("angle")} at the centre.`];
    const quantities = [at, ...(extra ? [extra.quantity] : []), hour, minute, ...(folded ? [diff, small] : [diff])];

    const nearMiss = Math.abs(30 * hours12 - minuteAngle);
    const noDrift = nearMiss > 180 ? 360 - nearMiss : nearMiss;
    const answer = smaller;
    const wrong: Mistake[] = [
      mistake(360 - smaller, "That's the bigger angle, going the long way round. The question asks for the smaller one between the hands.", folded ? 3 : 2),
      mistake(noDrift, "That puts the hour hand exactly on the hour. It moves as the minutes pass: half a degree every minute.", 0),
      ...(folded ? [mistake(gap, "That's the angle going the long way round. Take it from 360° to get the smaller angle.", 3)] : []),
    ];
    return {
      story,
      question: para`What is the ${asked("angle")} between the two hands, in degrees (the smaller one)?`,
      quantities,
      asked: folded ? small : diff,
      equations: [
        equation("hour hand = ½° for every minute since 12", ["hour", "time"], (v) => v.hour - 0.5 * (v.time % 720)),
        equation("minute hand = 6° for every minute past the hour", ["minute", "time"], (v) => v.minute - 6 * (v.time % 60)),
        equation("angle between = bigger − smaller", ["diff", "hour", "minute"], (v) => v.diff - Math.abs(v.hour - v.minute)),
        ...(folded ? [equation("smaller angle = 360° − the angle the long way", ["angle", "diff"], (v) => v.angle - Math.min(v.diff, 360 - v.diff))] : []),
      ],
      relations: relations("angle = difference between the hands' positions (the smaller way round)", ["angle = hour × 30° − minutes × 6°", "The hour hand also moves between the hours, so it isn't exactly on a number."], ["angle = hour × minute", "Angles are found by subtraction, not multiplication."]),
      steps: [
        step("The hour hand moves 30° for each hour and half a degree for each minute.", `30 × ${hours12} + 0.5 × ${minutes}`, hourAngle, "deg", "hour"),
        step("The minute hand moves 6° for each minute.", `6 × ${minutes}`, minuteAngle, "deg", "minute"),
        step("The angle between them is the difference.", `${Math.max(hourAngle, minuteAngle)} − ${Math.min(hourAngle, minuteAngle)}`, gap, "deg", "diff"),
        ...(folded ? [step("That is more than a half turn, so the smaller angle is the rest of the full turn.", `360 − ${gap}`, smaller, "deg", "angle")] : []),
      ],
      idea: "A clock face is a full turn of 360°: 30° for each hour mark, 6° for each minute mark, with the hour hand creeping on half a degree every minute.",
      hints: ["How many degrees is each hour mark on a clock? And each minute mark?", "Where is each hand, measured from 12? Remember the hour hand moves between the numbers.", "Subtract the two positions. If it is more than 180°, the smaller angle is the other way round."],
      mistakes: sensible(answer, wrong),
      keyWords: ["angle"],
      answer: { kind: "number", value: answer, unit: "deg", form: "whole", tolerance: EXACT, units: [] },
      scene: { groups: [], props: [{ kind: "clock-face", label: clockTime(time) }], caption: `${clockTime(time)} on the clock`, people: c.people },
      diagram: angleDiagram(360, [{ degrees: smaller, label: "?", ref: folded ? "angle" : "diff" }, { degrees: 360 - smaller, label: "" }]),
    };
  },
};

/** A fact that belongs to the situation but isn't needed: the quantity and the sentence that states it. */
type Decoy = { quantity: Quantity; line: Paragraph };

function decoy(id: string, label: string, value: number, unit: Quantity["unit"], say: (q: Quantity) => Paragraph): Decoy {
  const q = quantity(id, label, value, unit, "distractor");
  return { quantity: q, line: say(q) };
}

export const ANGLES: Generator[] = [atAPoint, triangle, isosceles, quadrilateral, clock];
