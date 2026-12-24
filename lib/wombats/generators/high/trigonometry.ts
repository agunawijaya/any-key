import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step, type Cast } from "../../author";
import type { Diagram, Draft, Generator, MakeContext, Mistake, Prop, Quantity, Step } from "../../types";
import type { UnitId } from "../../units";
import { worldOf, type World, type WorldId } from "../../worlds";
import { article, capitalise } from "../../words";
import { TRIGONOMETRY_BEARINGS } from "./trigonometry-bearings";
import { aOrAn, degreesText, mistakesFor, num, numberAnswer, onGrid, toDegrees, toRadians } from "./mechanics-kit";

/*
 * Trigonometry in the field: the angle of elevation or depression of a crane
 * jib, a kite string, a flagpole, a lighthouse lamp, a loading ramp. Each
 * problem is a right-angled triangle; the story names the sides a surveyor
 * could measure and asks for the one that cannot be reached, or for the angle.
 * The cosine rule has its own generator below.
 */

const TOPIC = "trigonometry";

type Kit = { ctx: MakeContext; c: Cast; w: World };

const kitFor = (ctx: MakeContext): Kit => ({ ctx, c: castFor(ctx), w: worldOf(ctx.world) });

type Parts = Omit<Draft, "answer">;

const finish = (parts: Parts): Draft => ({ ...parts, answer: numberAnswer(parts.asked) });

const sinOf = (degrees: number) => Math.sin(toRadians(degrees));
const cosOf = (degrees: number) => Math.cos(toRadians(degrees));
const tanOf = (degrees: number) => Math.tan(toRadians(degrees));

/** The right-angled triangle behind the story: `rise` is opposite the marked angle, `run` beside it, `hyp` the long side. */
function triangleDiagram(rise: number, run: number, hyp: number, labels: { a: string; b: string; c: string }, refs: { a?: string; b?: string; c?: string }, angle: { text: string; ref: string }, extra: TriangleExtras = {}): Diagram {
  const named = Object.fromEntries(Object.entries(labels).filter(([, text]) => text !== ""));
  return { kind: "triangle", a: rise, b: run, c: hyp, unit: "m", labels: named, refs, right: true, angles: { A: angle.text }, angleRefs: { A: angle.ref }, ...extra };
}

type TriangleDiagram = Extract<Diagram, { kind: "triangle" }>;

/** What the picture adds beside the bare triangle: a post, tower or person it stands on, or a depression angle. */
type TriangleExtras = Partial<Pick<TriangleDiagram, "stand" | "total" | "depression" | "base">>;

/** The ground the sight line starts above: a tower, a hand or a pair of eyes, and the whole height asked for. */
function standingOn(what: NonNullable<TriangleDiagram["stand"]>["what"], height: Quantity, asks: Quantity): TriangleExtras {
  return { stand: { height: height.value, label: `${num(height.value)} m`, ref: height.id, what }, total: { label: "?", ref: asks.id } };
}

const props = (...kinds: Prop["kind"][]): Prop[] => kinds.map((kind) => ({ kind }));

/** Sine, cosine or tangent said in the same words every time a step names it. */
const SOH = "sin θ = opposite ÷ long side";
const TOA = "tan θ = opposite ÷ adjacent";

/* ---------- A jib, a kite, a flagpole: the height at the top ---------- */

type ElevationFrame = "crane" | "kite" | "flagpole" | "lighthouse" | "gallery" | "mast" | "ramp";

const SQUARE_WORLDS: WorldId[] = ["bakery", "construction", "farm", "school", "hospital", "harbour", "music-hall", "garage", "football", "market", "circus"];

const KITE_WORLDS: WorldId[] = ["farm", "school", "harbour", "football", "market", "circus", "rainforest", "music-hall"];

const MAST_WORLDS: WorldId[] = ["harbour", "circus", "construction", "football"];

function craneJib({ ctx, c }: Kit): Draft {
  const jib = quantity("jib", "length of the jib", between(ctx.rng, 18, 46), "m");
  const angle = quantity("angle", "angle of elevation of the jib", between(ctx.rng, 25, 70), "deg");
  const tower = quantity("tower", "height of the tower", between(ctx.rng, 20, 48), "m");
  const load = quantity("load", "mass of the load", onGrid(ctx.rng, 800, 2800, 100), "kg", "distractor");
  const rise = quantity("rise", "height of the jib's tip above the top of the tower", jib.value * sinOf(angle.value), "m", "between");
  const tip = quantity("tip", "height of the jib's tip above the ground", tower.value + rise.value, "m", "asked");
  const reach = jib.value * cosOf(angle.value);
  return finish({
    story: [
      para`${c.friend.run} watches from the ground as ${c.local.name}, ${c.local.role}, raises the jib of the tower crane to an ${key("angle of elevation")} of ${given(angle)}.`,
      para`The jib is ${given(jib)} long and pivots at the top of ${aOrAn(tower)} ${given(tower)} tower. ${aOrAn(load, true)} ${given(load)} load hangs from its tip.`,
    ],
    question: para`How high above the ground is the ${asked("tip of the jib")}?`,
    quantities: [jib, angle, tower, load, rise, tip],
    asked: tip,
    equations: [
      equation("rise = jib × sin(angle)", ["rise", "jib", "angle"], (v) => v.rise - v.jib * sinOf(v.angle)),
      equation("tip = tower + rise", ["tip", "tower", "rise"], (v) => v.tip - v.tower - v.rise),
    ],
    relations: relations("rise = jib × sin(angle)", ["rise = jib × cos(angle)", "Cosine finds the side next to the angle, which is the sideways reach, not the rise."], ["rise = jib ÷ sin(angle)", "The jib is the longest side, so the rise must be smaller than it, not bigger."]),
    steps: [
      { ...step("The jib, the rise and the sideways reach make a right-angled triangle. The rise is opposite the angle, the jib is the long side.", `${num(jib.value)} × sin(${degreesText(angle.value)})`, rise.value, "m", "rise"), show: `${SOH}, so rise = jib × sin θ`, wrong: [[`${num(jib.value)} × cos(${degreesText(angle.value)})`, "That uses cosine, which gives the reach sideways rather than the rise."], [`${num(jib.value)} × tan(${degreesText(angle.value)})`, "Tangent compares the rise with the reach, not with the jib."]] },
      { ...step("The jib starts at the top of the tower, so add the tower's height.", `${num(tower.value)} + ${num(rise.value)}`, tip.value, "m", "tip"), wrong: [[`${num(rise.value)}`, "That is only the rise above the top of the tower."], [`${num(tower.value)} − ${num(rise.value)}`, "The tip is higher than the tower's top, so the rise is added, not taken away."]] },
    ],
    idea: "The sine of an angle is the opposite side over the long side, so a length at an angle rises by length × sine.",
    hints: ["Sketch the jib as the long side of a right-angled triangle. Which side is the rise: opposite the angle or beside it?", "You know the long side and the angle and want the side opposite. Which of sine, cosine and tangent joins those three?", "Find the rise first, then remember the jib starts at the top of the tower, not on the ground."],
    mistakes: mistakesFor(tip.value, [
      mistake(tower.value + reach, "That uses the cosine, which gives the sideways reach. The height needs the sine.", 0),
      mistake(rise.value, "That is the rise above the top of the tower. Add the tower's own height.", 1),
      mistake(tower.value + jib.value * Math.sin(angle.value), "That has the calculator in radian mode. The angle is in degrees, so switch it.", 0),
    ]),
    keyWords: ["angle of elevation", "jib", "tower"],
    scene: { groups: [], props: props("crane-load"), caption: `A jib of ${jib.value} m at ${angle.value}°`, people: c.people },
    diagram: triangleDiagram(rise.value, reach, jib.value, { a: "rise", b: "", c: `${jib.value} m` }, { a: "rise", c: "jib" }, { text: degreesText(angle.value), ref: "angle" }, standingOn("tower", tower, tip)),
  });
}

function kiteString({ ctx, c, w }: Kit): Draft {
  const string = quantity("string", "length of the string", between(ctx.rng, 30, 95), "m");
  const angle = quantity("angle", "angle of elevation of the string", between(ctx.rng, 25, 65), "deg");
  const hand = quantity("hand", "height of the hand above the ground", onGrid(ctx.rng, 1, 1.6, 0.1), "m");
  const wind = quantity("wind", "speed of the wind", between(ctx.rng, 14, 38), "kmh", "distractor");
  const rise = quantity("rise", "height of the kite above the hand", string.value * sinOf(angle.value), "m", "between");
  const height = quantity("height", "height of the kite above the ground", hand.value + rise.value, "m", "asked");
  const reach = string.value * cosOf(angle.value);
  return finish({
    story: [
      para`${c.friend.run} flies a kite shaped like ${article(c.thing.name)} on a flat patch of ground ${w.at}. ${aOrAn(wind, true)} ${given(wind)} wind holds the string perfectly straight.`,
      para`The string is ${given(string)} long and, held in ${c.friend.their} hand ${given(hand)} above the ground, it climbs at an ${key("angle of elevation")} of ${given(angle)}.`,
    ],
    question: para`How high above the ground is the ${asked("kite")}?`,
    quantities: [string, angle, hand, wind, rise, height],
    asked: height,
    equations: [
      equation("rise = string × sin(angle)", ["rise", "string", "angle"], (v) => v.rise - v.string * sinOf(v.angle)),
      equation("height = hand + rise", ["height", "hand", "rise"], (v) => v.height - v.hand - v.rise),
    ],
    relations: relations("rise = string × sin(angle)", ["rise = string × tan(angle)", "Tangent would need the sideways distance, which the story doesn't give. The string is the long side."], ["rise = string × cos(angle)", "Cosine gives the distance along the ground, not the height."]),
    steps: [
      { ...step("The string is the long side of a right-angled triangle and the rise is opposite the angle.", `${num(string.value)} × sin(${degreesText(angle.value)})`, rise.value, "m", "rise"), show: `${SOH}, so rise = string × sin θ`, wrong: [[`${num(string.value)} × cos(${degreesText(angle.value)})`, "That uses cosine, which gives the distance along the ground."], [`${num(string.value)} ÷ sin(${degreesText(angle.value)})`, "Dividing makes the rise longer than the string itself."]] },
      { ...step("The string is held above the ground, so add the height of the hand.", `${num(hand.value)} + ${num(rise.value)}`, height.value, "m", "height"), wrong: [[`${num(rise.value)}`, "That is the rise above the hand, not above the ground."]] },
    ],
    idea: "Split a slanting line into a rise and a run: the rise is the line's length times the sine of its angle.",
    hints: ["Draw the string as the slanting side of a right-angled triangle. Which side do you want?", "You have the long side and an angle, and you want the side opposite the angle.", "The triangle starts at the hand, not at the ground. Add that height at the end."],
    mistakes: mistakesFor(height.value, [
      mistake(hand.value + reach, "That uses cosine, which gives the distance along the ground. The height needs the sine.", 0),
      mistake(hand.value + string.value * tanOf(angle.value), "That uses the tangent, which needs the distance along the ground. The string is the long side, so the sine is wanted.", 0),
      mistake(hand.value + string.value * Math.sin(angle.value), "That has the calculator in radian mode. Put it in degrees.", 0),
    ]),
    keyWords: ["angle of elevation", "string", "above the ground"],
    scene: { groups: [], props: props("kite-string"), caption: `A string of ${string.value} m climbing at ${angle.value}°`, people: c.people },
    diagram: triangleDiagram(rise.value, reach, string.value, { a: "rise", b: "", c: `${string.value} m` }, { a: "rise", c: "string" }, { text: degreesText(angle.value), ref: "angle" }, standingOn("hand", hand, height)),
  });
}

function flagpoleHeight({ ctx, c, w }: Kit): Draft {
  const run = quantity("run", "distance from the flagpole", between(ctx.rng, 12, 60), "m");
  const angle = quantity("angle", "angle of elevation of the top", between(ctx.rng, 20, 62), "deg");
  const eye = quantity("eye", "height of the eye above the ground", onGrid(ctx.rng, 1.4, 1.8, 0.1), "m");
  const square = quantity("square", "width of the square", between(ctx.rng, 70, 150), "m", "distractor");
  const rise = quantity("rise", "height of the top above eye level", run.value * tanOf(angle.value), "m", "between");
  const height = quantity("height", "height of the flagpole", eye.value + rise.value, "m", "asked");
  return finish({
    story: [
      para`A flagpole stands in a paved square ${w.at}. The square is ${given(square)} wide, and the flagpole has a flag at the very top.`,
      para`${c.friend.run} stands ${given(run)} from the foot of the pole, with ${c.friend.their} eyes ${given(eye)} above the ground. Looking at the top of the pole, ${c.friend.they} ${c.friend.does("measure")} an ${key("angle of elevation")} of ${given(angle)}.`,
    ],
    question: para`How tall is the ${asked("flagpole")}?`,
    quantities: [run, angle, eye, square, rise, height],
    asked: height,
    equations: [
      equation("rise = distance × tan(angle)", ["rise", "run", "angle"], (v) => v.rise - v.run * tanOf(v.angle)),
      equation("height = eye + rise", ["height", "eye", "rise"], (v) => v.height - v.eye - v.rise),
    ],
    relations: relations("rise = distance × tan(angle)", ["rise = distance × sin(angle)", "Sine needs the slanting line of sight, which nobody measured. The distance is the side beside the angle."], ["rise = distance ÷ tan(angle)", "Dividing by the tangent would make a steeper look give a lower pole."]),
    steps: [
      { ...step("The distance along the ground is beside the angle and the rise is opposite it, so use the tangent.", `${num(run.value)} × tan(${degreesText(angle.value)})`, rise.value, "m", "rise"), show: `${TOA}, so rise = distance × tan θ`, wrong: [[`${num(run.value)} × sin(${degreesText(angle.value)})`, "Sine would use the slanting line of sight, which isn't known."], [`${num(run.value)} ÷ tan(${degreesText(angle.value)})`, "That divides where the tangent multiplies."]] },
      { ...step("That rise starts at eye level, so add the height of the eyes.", `${num(eye.value)} + ${num(rise.value)}`, height.value, "m", "height"), wrong: [[`${num(rise.value)}`, "That is the height above eye level, not above the ground."]] },
    ],
    idea: "Tangent links the rise to the run, so a rise is the distance along the ground times the tangent of the angle.",
    hints: ["Which two sides of the triangle do you know, and which one do you want?", "The distance is beside the angle and the rise is opposite it. Tangent joins exactly those two.", "The angle is measured from eye level, so the flagpole is taller than the rise."],
    mistakes: mistakesFor(height.value, [
      mistake(rise.value, "That is the height above eye level. Add the height of the eyes.", 1),
      mistake(eye.value + run.value * sinOf(angle.value), "That uses the sine, which needs the line of sight. The ground distance goes with the tangent.", 0),
      mistake(eye.value + run.value * Math.tan(angle.value), "That has the calculator in radian mode. Put it in degrees.", 0),
    ]),
    keyWords: ["angle of elevation", "flagpole", "eyes"],
    scene: { groups: [], props: props("flagpole-rope"), caption: `A pole seen at ${angle.value}° from ${run.value} m away`, people: c.people },
    diagram: triangleDiagram(rise.value, run.value, Math.hypot(rise.value, run.value), { a: "rise", b: `${run.value} m`, c: "" }, { a: "rise", b: "run" }, { text: degreesText(angle.value), ref: "angle" }, standingOn("person", eye, height)),
  });
}

function lighthouseAngle({ ctx, c }: Kit): Draft {
  const run = quantity("run", "distance of the boat from the lighthouse", onGrid(ctx.rng, 120, 520, 20), "m");
  // A ratio below a tenth would print with four decimals, so the lamp is kept high enough above the boat.
  const lamp = quantity("lamp", "height of the lamp above eye level", between(ctx.rng, Math.ceil(run.value * 0.12), Math.min(60, Math.floor(run.value * 0.45))), "m");
  const stairs = quantity("stairs", "steps up the lighthouse", between(ctx.rng, 90, 190), "item", "distractor");
  const slope = quantity("slope", "rise per metre of distance", lamp.value / run.value, "ratio", "between");
  const angle = quantity("angle", "angle of elevation of the lamp", toDegrees(Math.atan(slope.value)), "deg", "asked");
  return finish({
    story: [
      para`The lighthouse stands at the end of the quay, and its lamp is reached by ${given(stairs, `${stairs.value} steps`)}.`,
      para`${c.friend.run} sits in a boat ${given(run)} from the foot of the lighthouse. The lamp is ${given(lamp)} above the level of ${c.friend.their} eyes, and ${c.friend.they} ${c.friend.does("look")} up at it.`,
    ],
    question: para`What is the ${asked("angle of elevation")} of the lamp, in degrees?`,
    quantities: [run, lamp, stairs, slope, angle],
    asked: angle,
    equations: [
      equation("tan(angle) = lamp height ÷ distance", ["slope", "lamp", "run"], (v) => v.slope - v.lamp / v.run),
      equation("angle = tan⁻¹(rise ÷ run)", ["angle", "slope"], (v) => v.angle - toDegrees(Math.atan(v.slope))),
    ],
    relations: relations("tan(angle) = lamp height ÷ distance", ["tan(angle) = distance ÷ lamp height", "That ratio is run over rise, which gives the angle at the lamp, not at the boat."], ["sin(angle) = lamp height ÷ distance", "Sine uses the slanting line of sight, but the distance given is along the water."]),
    steps: [
      { ...step("The lamp's height is opposite the angle and the distance is beside it, so divide the first by the second.", `${num(lamp.value)} ÷ ${num(run.value)}`, slope.value, "ratio", "slope"), show: `${TOA}`, wrong: [[`${num(run.value)} ÷ ${num(lamp.value)}`, "That is run over rise, the wrong way up."]] },
      { ...step("The angle is the number whose tangent is that ratio.", `tan⁻¹(${num(slope.value)})`, angle.value, "deg", "angle"), show: "θ = tan⁻¹(opposite ÷ adjacent)", wrong: [[`sin⁻¹(${num(slope.value)})`, "Inverse sine would match a ratio to the slanting side, not to the distance along the water."], [`tan(${num(slope.value)})`, "You need the inverse button, tan⁻¹, to go from a ratio back to an angle."]] },
    ],
    idea: "When you know two sides and want the angle, take the inverse trig button of their ratio.",
    hints: ["Which two sides do you know: the opposite and adjacent, or the long side?", "Opposite over adjacent is the tangent of the angle.", "Use the inverse tangent button, with the calculator in degrees."],
    mistakes: mistakesFor(angle.value, [
      mistake(toDegrees(Math.atan(run.value / lamp.value)), "That has the ratio upside down, which gives the other angle of the triangle.", 0),
      mistake(toDegrees(Math.asin(slope.value)), "That uses inverse sine, but the distance given is along the water, not along the line of sight.", 1),
      mistake(slope.value * 100, "That is the ratio as a percentage. You still need the inverse tangent to get an angle.", 1),
    ]),
    keyWords: ["lamp", "above the level", "boat"],
    scene: { groups: [], props: props("quay-wall"), caption: `A lamp ${lamp.value} m up, seen from ${run.value} m away`, people: c.people },
    diagram: triangleDiagram(lamp.value, run.value, Math.hypot(lamp.value, run.value), { a: `${lamp.value} m`, b: `${run.value} m`, c: "" }, { a: "lamp", b: "run" }, { text: "?", ref: "angle" }),
  });
}

function lighthouseGallery({ ctx, c }: Kit): Draft {
  const height = quantity("height", "height of the gallery above the sea", between(ctx.rng, 24, 72), "m");
  const angle = quantity("angle", "angle of depression of the boat", between(ctx.rng, 6, 26), "deg");
  const speed = quantity("speed", "speed of the ferry", onGrid(ctx.rng, 2, 6, 0.5), "ms");
  const slope = quantity("slope", "tangent of the angle", tanOf(angle.value), "ratio", "between");
  const run = quantity("run", "distance of the ferry from the foot of the lighthouse", height.value / slope.value, "m", "asked");
  const hyp = Math.hypot(height.value, run.value);
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, stands on the gallery of the lighthouse, ${given(height)} above the level of the sea.`,
      para`A ferry is steaming past at ${given(speed)}. Looking down at it, ${c.local.they} ${c.local.does("measure")} an ${key("angle of depression")} of ${given(angle)} below the horizontal.`,
    ],
    question: para`How far is the ferry from the ${asked("foot of the lighthouse")}, along the water?`,
    quantities: [height, angle, speed, slope, run],
    asked: run,
    equations: [
      equation("tan(angle) = height ÷ distance", ["slope", "angle"], (v) => v.slope - tanOf(v.angle)),
      equation("distance = height ÷ tan(angle)", ["run", "height", "slope"], (v) => v.run * v.slope - v.height),
    ],
    relations: relations("tan(angle) = height ÷ distance", ["tan(angle) = distance ÷ height", "The angle below the horizontal is opposite the height, so the height goes on top."], ["sin(angle) = height ÷ distance", "Sine would divide by the slanting line of sight, but the question asks along the water."]),
    steps: [
      { ...step("The angle below the horizontal equals the angle of elevation from the boat, so tan(angle) = height ÷ distance. Find the tangent first.", `tan(${degreesText(angle.value)})`, slope.value, "ratio", "slope"), show: `${TOA}, so distance = height ÷ tan θ` },
      { ...step("Divide the height by that tangent.", `${num(height.value)} ÷ ${num(slope.value)}`, run.value, "m", "run"), wrong: [[`${num(height.value)} × ${num(slope.value)}`, "Multiplying would give a distance smaller than the height for any gentle angle."]] },
    ],
    idea: "An angle of depression from a height equals the angle of elevation from the thing below, so the same right-angled triangle applies.",
    hints: ["Sketch a right-angled triangle: the lighthouse is vertical, the water is horizontal.", "The angle below the horizontal equals the angle at the boat, between the water and the line of sight.", "Tangent is opposite over adjacent, so the distance is the height divided by the tangent."],
    mistakes: mistakesFor(run.value, [
      mistake(height.value * slope.value, "That multiplies by the tangent. The distance is the height divided by the tangent.", 1),
      mistake(hyp, "That is the length of the line of sight, not the distance along the water.", 1),
      mistake(height.value / Math.tan(angle.value), "That has the calculator in radian mode. Put it in degrees.", 0),
    ]),
    keyWords: ["angle of depression", "gallery", "ferry"],
    scene: { groups: [], props: props("ferry"), caption: `A boat seen ${angle.value}° below the horizontal from ${height.value} m up`, people: c.people },
    diagram: { kind: "triangle", a: height.value, b: run.value, c: hyp, unit: "m", labels: { a: `${height.value} m`, b: "?" }, refs: { a: "height", b: "run" }, right: true, depression: { label: degreesText(angle.value), ref: "angle" } },
  });
}

function mastStay({ ctx, c, w }: Kit): Draft {
  const mast = quantity("mast", "height of the mast", between(ctx.rng, 8, 26), "m");
  const angle = quantity("angle", "angle between the rope and the ground", between(ctx.rng, 45, 75), "deg");
  const weight = quantity("weight", "mass of the mast", onGrid(ctx.rng, 300, 900, 20), "kg", "distractor");
  const sine = quantity("sine", "sine of the angle", sinOf(angle.value), "ratio", "between");
  const rope = quantity("rope", "length of the stay rope", mast.value / sine.value, "m", "asked");
  const foot = mast.value / tanOf(angle.value);
  return finish({
    story: [
      para`A mast ${w.at} is held upright by steel stay ropes. ${c.local.name}, ${c.local.role}, weighs the mast: it has a mass of ${given(weight)}. It stands ${given(mast)} tall.`,
      para`One stay rope runs from the very top of the mast down to an anchor in the ground. It makes an ${key("angle")} of ${given(angle)} with the level ground.`,
    ],
    question: para`How long is the ${asked("stay rope")}?`,
    quantities: [mast, angle, weight, sine, rope],
    asked: rope,
    equations: [
      equation("sine = sin(angle)", ["sine", "angle"], (v) => v.sine - sinOf(v.angle)),
      equation("rope × sine = mast height", ["rope", "sine", "mast"], (v) => v.rope * v.sine - v.mast),
    ],
    relations: relations("sin(angle) = mast height ÷ rope", ["sin(angle) = rope ÷ mast height", "The rope is the longest side, so it goes underneath, never on top."], ["tan(angle) = mast height ÷ rope", "Tangent compares the mast with the distance along the ground, but the rope is the slanting side."]),
    steps: [
      { ...step("The mast is opposite the angle and the rope is the long side, so the sine joins them. Find the sine.", `sin(${degreesText(angle.value)})`, sine.value, "ratio", "sine"), show: `${SOH}, so rope = mast ÷ sin θ` },
      { ...step("Divide the mast's height by that sine.", `${num(mast.value)} ÷ ${num(sine.value)}`, rope.value, "m", "rope"), wrong: [[`${num(mast.value)} × ${num(sine.value)}`, "Multiplying would make the rope shorter than the mast, which can't be: it is the long side."]] },
    ],
    idea: "The long side of a right-angled triangle is the opposite side divided by the sine of the angle.",
    hints: ["Sketch the mast, the ground and the rope as a right-angled triangle. Which side is the rope?", "The rope is the longest side and the mast is opposite the angle.", "A longer side comes from dividing by a sine, because a sine is never more than one."],
    mistakes: mistakesFor(rope.value, [
      mistake(mast.value * sine.value, "That multiplies by the sine. The rope is longer than the mast, so divide.", 1),
      mistake(mast.value / cosOf(angle.value), "That divides by the cosine, which would be right if the angle were measured at the top of the mast.", 0),
      mistake(foot, "That is how far the anchor is from the mast's foot. The rope is the slanting side.", 0),
    ]),
    keyWords: ["stay rope", "mast", "angle"],
    scene: { groups: [], props: props("mast-rope"), caption: `A ${mast.value} m mast with a rope at ${angle.value}°`, people: c.people },
    diagram: triangleDiagram(mast.value, foot, rope.value, { a: `${mast.value} m`, b: "", c: "?" }, { a: "mast", c: "rope" }, { text: degreesText(angle.value), ref: "angle" }),
  });
}

function loadingRamp({ ctx, c, w }: Kit): Draft {
  const board = quantity("board", "length of the ramp", onGrid(ctx.rng, 3, 8, 0.5), "m");
  // Steep enough that sine and tangent give visibly different angles, so a slip between them shows.
  const rise = quantity("rise", "height of the doorway above the ground", onGrid(ctx.rng, board.value * 0.25, board.value * 0.45, 0.1), "m");
  const width = quantity("width", "width of the ramp", onGrid(ctx.rng, 0.8, 1.6, 0.1), "m", "distractor");
  const sine = quantity("sine", "sine of the ramp's angle", rise.value / board.value, "ratio", "between");
  const angle = quantity("angle", "angle of the ramp to the ground", toDegrees(Math.asin(sine.value)), "deg", "asked");
  const run = Math.sqrt(board.value ** 2 - rise.value ** 2);
  return finish({
    story: [
      para`${capitalise(w.at)}, a loading ramp leads up to a delivery door. The door sits ${given(rise)} above the ground, and the ramp is a single board ${given(width)} wide.`,
      para`${c.local.name}, ${c.local.role}, lays the board so that its top end rests exactly at the doorway. The board is ${given(board)} ${key("long")}.`,
    ],
    question: para`What ${asked("angle")} does the ramp make with the ground, in degrees?`,
    quantities: [rise, board, width, sine, angle],
    asked: angle,
    equations: [
      equation("sin(angle) = rise ÷ ramp length", ["sine", "rise", "board"], (v) => v.sine - v.rise / v.board),
      equation("angle = sin⁻¹(sine)", ["angle", "sine"], (v) => v.angle - toDegrees(Math.asin(v.sine))),
    ],
    relations: relations("sin(angle) = rise ÷ ramp length", ["tan(angle) = rise ÷ ramp length", "Tangent needs the distance along the ground, but the board's length is the slanting side."], ["cos(angle) = rise ÷ ramp length", "Cosine goes with the side beside the angle, and the rise is opposite it."]),
    steps: [
      { ...step("The doorway's height is opposite the angle and the board is the long side, so divide the first by the second.", `${num(rise.value)} ÷ ${num(board.value)}`, sine.value, "ratio", "sine"), show: SOH, wrong: [[`${num(board.value)} ÷ ${num(rise.value)}`, "That is the ratio upside down; a sine can never be bigger than one."]] },
      { ...step("The angle is the number whose sine is that ratio.", `sin⁻¹(${num(sine.value)})`, angle.value, "deg", "angle"), show: "θ = sin⁻¹(opposite ÷ long side)", wrong: [[`tan⁻¹(${num(sine.value)})`, "Inverse tangent would match the ratio to the ground distance, not to the board."]] },
    ],
    idea: "When the long side is one of the two you know, the inverse sine of opposite over long side gives the angle.",
    hints: ["Which sides of the triangle are given: the long side, the opposite or the adjacent?", "The doorway is opposite the angle and the board is the long side.", "Opposite over long is the sine, so use the inverse sine button in degrees."],
    mistakes: mistakesFor(angle.value, [
      mistake(toDegrees(Math.atan(rise.value / board.value)), "That uses inverse tangent. The board is the slanting side, so the sine is the right ratio.", 1),
      mistake(toDegrees(Math.acos(sine.value)), "That is the angle at the top of the ramp, the other sharp angle of the triangle. The ground angle is wanted.", 1),
    ]),
    keyWords: ["loading ramp", "long", "above the ground"],
    scene: { groups: [], props: props("ramp"), caption: `A board of ${board.value} m up to a door ${rise.value} m high`, people: c.people },
    diagram: triangleDiagram(rise.value, run, board.value, { a: `${rise.value} m`, b: "", c: `${board.value} m` }, { a: "rise", c: "board" }, { text: "?", ref: "angle" }),
  });
}

const BUILDERS: Record<ElevationFrame, (kit: Kit) => Draft> = {
  crane: craneJib,
  kite: kiteString,
  flagpole: flagpoleHeight,
  lighthouse: lighthouseAngle,
  gallery: lighthouseGallery,
  mast: mastStay,
  ramp: loadingRamp,
};

const elevation: Generator = {
  id: "high.trig.elevation",
  level: "high",
  topic: TOPIC,
  title: "Angles of elevation",
  frames: ["crane", "kite", "flagpole", "lighthouse", "gallery", "mast", "ramp"],
  frameWorlds: { crane: ["construction"], kite: KITE_WORLDS, flagpole: SQUARE_WORLDS, lighthouse: ["harbour"], gallery: ["harbour"], mast: MAST_WORLDS },
  make: (ctx, frame) => BUILDERS[frame as ElevationFrame](kitFor(ctx)),
};

/* ---------- The cosine rule: two sides and the angle between, or three sides ---------- */

type CosineFrame = "paths" | "beam" | "ships" | "field" | "gable";

const OPEN_WORLDS: WorldId[] = ["bakery", "construction", "farm", "school", "hospital", "harbour", "music-hall", "garage", "rainforest", "football", "market", "circus"];

const FIELD_WORLDS: WorldId[] = ["farm", "school", "football", "rainforest", "market", "circus", "construction"];

/** A triangle drawn from two sides and the angle between them (C), or from three sides. */
function obliqueDiagram(a: number, b: number, c: number, unit: UnitId, labels: { a?: string; b?: string; c?: string }, refs: { a?: string; b?: string; c?: string }, angle: { text: string; ref?: string }, base?: "a" | "b" | "c"): Diagram {
  return { kind: "triangle", a, b, c, unit, labels, refs, right: false, angles: { C: angle.text }, ...(angle.ref ? { angleRefs: { C: angle.ref } } : {}), ...(base ? { base } : {}) };
}

const COSINE_RULE = "c² = a² + b² − 2ab cos C";

/** The third side's square, written out the way a step shows it. */
const squareWork = (a: number, b: number, angle: number, sign: "−" | "+" = "−") => `${num(a)}^2 + ${num(b)}^2 ${sign} 2 × ${num(a)} × ${num(b)} × cos(${degreesText(angle)})`;

const cosineSquare = (a: number, b: number, angle: number) => a * a + b * b - 2 * a * b * cosOf(angle);

type TwoSides = { first: Quantity; second: Quantity; angle: Quantity; square: Quantity; third: Quantity };

/** The slips that go with finding a third side, in the shape every two-sides frame shares. */
function thirdSideMistakes(t: TwoSides): Mistake[] {
  const [a, b, angle] = [t.first.value, t.second.value, t.angle.value];
  return mistakesFor(t.third.value, [
    mistake(Math.hypot(a, b), "That treats the angle as a right angle. The cosine rule's last term corrects for the real angle.", 0),
    mistake(Math.sqrt(a * a + b * b + 2 * a * b * cosOf(angle)), "That has a plus in front of 2ab cos C. The sign is a minus.", 0),
    mistake(t.square.value, "That is the square of the distance. Take the square root to get the distance itself.", 1),
    mistake(Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(angle)), "That has the calculator in radian mode. Put it in degrees.", 0),
  ]);
}

function twoSidesSteps(t: TwoSides, unit: UnitId, areaUnit: UnitId): Step[] {
  const [a, b, angle] = [t.first.value, t.second.value, t.angle.value];
  return [
    { ...step("Put the two sides and the angle between them into the cosine rule, to find the square of the third side.", squareWork(a, b, angle), t.square.value, areaUnit, t.square.id), show: COSINE_RULE, wrong: [[squareWork(a, b, angle, "+"), "The sign in front of 2ab cos C is a minus."], [`${num(a)}^2 + ${num(b)}^2 − ${num(a)} × ${num(b)} × cos(${degreesText(angle)})`, "The 2 is missing: the term is 2ab cos C."]] },
    { ...step("The third side is the square root of that.", `√${num(t.square.value)}`, t.third.value, unit, t.third.id), wrong: [[`${num(t.square.value)} ÷ 2`, "Halving doesn't undo a square: take the square root."]] },
  ];
}

/** The beam's length for two chains and the angle between them at the hook. */
const beamLength = (chain: number, other: number, angle: number) => Math.sqrt(cosineSquare(chain, other, angle));

/**
 * Chains and an angle for a beam that can really hang from one hook: the hook sits between the beam's two ends
 * (both angles at the beam are acute), so the drawing, with the beam along the bottom, is a beam under a hook.
 */
function beamSetup(ctx: MakeContext, span: { min: number; max: number; step: number }) {
  for (let tries = 0; tries < 400; tries++) {
    const first = onGrid(ctx.rng, span.min, span.max, span.step);
    const second = onGrid(ctx.rng, span.min, span.max, span.step);
    const angle = between(ctx.rng, 40, 125);
    const across = beamLength(first, second, angle);
    if (first ** 2 < second ** 2 + across ** 2 && second ** 2 < first ** 2 + across ** 2) return { first, second, angle };
  }
  return { first: 5, second: 5, angle: 60 };
}

function twoSidesFrame(kit: Kit, frame: "paths" | "beam"): Draft {
  const { ctx, c, w } = kit;
  const beam = frame === "beam";
  const span = beam ? { min: 3, max: 9, step: 0.1 } : { min: 40, max: 180, step: 5 };
  const unit: UnitId = "m";
  const setup = beam ? beamSetup(ctx, span) : { first: onGrid(ctx.rng, span.min, span.max, span.step), second: onGrid(ctx.rng, span.min, span.max, span.step), angle: between(ctx.rng, 40, 125) };
  const first = quantity("legA", beam ? "length of the first chain" : "length of the first path", setup.first, unit);
  const second = quantity("legB", beam ? "length of the second chain" : "length of the second path", setup.second, unit);
  const angle = quantity("angle", beam ? "angle between the chains at the hook" : "angle between the paths", setup.angle, "deg");
  // Steel beams run from about 30 to 80 kg for each metre of length (a 150 mm to 400 mm deep section), so the mass follows the length.
  const beamMass = onGrid(ctx.rng, 30, 80, 5) * beamLength(setup.first, setup.second, setup.angle);
  const extra = beam ? quantity("mass", "mass of the beam", Math.max(20, Math.round(beamMass / 10) * 10), "kg", "distractor") : quantity("walk", "time to walk the first path", between(ctx.rng, 3, 14), "min", "distractor");
  const square = quantity("square", beam ? "square of the beam's length" : "square of the distance between the ends", cosineSquare(first.value, second.value, angle.value), "m2", "between");
  const third = quantity("across", beam ? "length of the beam" : "straight-line distance between the ends", Math.sqrt(square.value), unit, "asked");
  const parts: TwoSides = { first, second, angle, square, third };
  const story = beam
    ? [
        para`${c.local.name}, ${c.local.role}, is lifting a steel beam ${w.at}. The ${given(extra)} beam hangs from a crane hook by two chains, one fixed to each end.`,
        para`The chains are ${given(first)} and ${given(second)} long, and they meet at the hook with an ${key("angle")} of ${given(angle)} between them.`,
      ]
    : [
        para`Two straight paths leave the same junction ${w.at}, with an ${key("angle")} of ${given(angle)} between them. The first path is ${given(first)} long, and ${c.friend.run} ${c.friend.does("take")} ${given(extra)} to walk along it.`,
        para`The second path is ${given(second)} long. A new fence will run in a straight line from the far end of one path to the far end of the other.`,
      ];
  return finish({
    story,
    question: para`How long is the ${asked(beam ? "beam" : "fence")}?`,
    quantities: [first, second, angle, extra, square, third],
    asked: third,
    equations: [
      equation("c² = a² + b² − 2ab cos C", ["square", "legA", "legB", "angle"], (v) => v.square - cosineSquare(v.legA, v.legB, v.angle)),
      equation("c = √(c²)", ["across", "square"], (v) => v.across * v.across - v.square),
    ],
    relations: relations("c² = a² + b² − 2ab cos C", ["c² = a² + b²", "That is Pythagoras, which only works when the angle between the sides is exactly 90°."], ["c² = a² + b² + 2ab cos C", "The last term is taken away, not added."]),
    steps: twoSidesSteps(parts, unit, "m2"),
    idea: "The cosine rule is Pythagoras with a correction for the angle: c² = a² + b² − 2ab cos C.",
    hints: ["Sketch the triangle: two sides you know, the angle between them, and the side you want across from that angle.", "The angle is not 90°, so Pythagoras alone won't do. Which rule joins three sides and one angle?", "Work out c² first, then take the square root."],
    mistakes: thirdSideMistakes(parts),
    keyWords: beam ? ["chains", "angle", "beam"] : ["angle", "straight line", "junction"],
    scene: { groups: [], props: props(beam ? "crane-load" : "park-paths"), caption: `${first.value} m and ${second.value} m with ${angle.value}° between`, people: c.people },
    diagram: obliqueDiagram(first.value, second.value, third.value, unit, { a: `${first.value} m`, b: `${second.value} m`, c: "?" }, { a: "legA", b: "legB", c: "across" }, { text: degreesText(angle.value), ref: "angle" }, beam ? "c" : undefined),
  });
}

function shipsApart(kit: Kit): Draft {
  const { ctx, c } = kit;
  const speedA = quantity("speedA", "speed of the first ferry", between(ctx.rng, 14, 36), "kmh");
  const speedB = quantity("speedB", "speed of the second ferry", between(ctx.rng, 14, 36), "kmh");
  const time = quantity("time", "time since leaving the harbour", onGrid(ctx.rng, 1, 3, 0.5), "h");
  const bearingA = quantity("bearingA", "bearing of the first ferry", between(ctx.rng, 10, 200), "deg");
  const gap = between(ctx.rng, 40, 140);
  const bearingB = quantity("bearingB", "bearing of the second ferry", bearingA.value + gap, "deg");
  const passengers = quantity("passengers", "passengers on the first ferry", between(ctx.rng, 40, 190), "item", "distractor");
  const distA = quantity("distA", "distance sailed by the first ferry", speedA.value * time.value, "km", "between");
  const distB = quantity("distB", "distance sailed by the second ferry", speedB.value * time.value, "km", "between");
  const apart = quantity("apart", "distance between the ferries", Math.sqrt(cosineSquare(distA.value, distB.value, gap)), "km", "asked");
  const rootWork = (angleText: string, sign: "−" | "+" = "−") => `√(${num(distA.value)}^2 + ${num(distB.value)}^2 ${sign} 2 × ${num(distA.value)} × ${num(distB.value)} × cos(${angleText}))`;
  const radianGap = Math.sqrt(distA.value ** 2 + distB.value ** 2 - 2 * distA.value * distB.value * Math.cos(gap));
  return finish({
    story: [
      para`Two ferry boats leave the same pier at the harbour together. The first carries ${given(passengers, `${passengers.value} passengers`)} and sails at ${given(speedA)} on a ${key("bearing")} of ${given(bearingA)}.`,
      para`The second sails at ${given(speedB)} on a bearing of ${given(bearingB)}. Both keep a straight course, and ${c.local.name}, ${c.local.role}, checks their positions after ${given(time)}.`,
    ],
    question: para`How far ${asked("apart")} are the ferries then?`,
    quantities: [speedA, speedB, time, bearingA, bearingB, passengers, distA, distB, apart],
    asked: apart,
    equations: [
      equation("distance = speed × time", ["distA", "speedA", "time"], (v) => v.distA - v.speedA * v.time),
      equation("distance = speed × time", ["distB", "speedB", "time"], (v) => v.distB - v.speedB * v.time),
      equation("c² = a² + b² − 2ab cos C, with C the difference of the bearings", ["apart", "distA", "distB", "bearingA", "bearingB"], (v) => v.apart * v.apart - cosineSquare(v.distA, v.distB, v.bearingB - v.bearingA)),
    ],
    relations: relations("c² = a² + b² − 2ab cos C, with C the angle between the two courses", ["c² = a² + b² − 2ab cos C, with C the second bearing", "A bearing is measured from north. The angle between the courses is the difference of the bearings."], ["c² = a² + b²", "That is Pythagoras, which only works when the courses are at exactly 90°."]),
    steps: [
      { ...step("Distance is speed times time, so find how far the first ferry has sailed.", `${num(speedA.value)} × ${num(time.value)}`, distA.value, "km", "distA"), wrong: [[`${num(speedA.value)} ÷ ${num(time.value)}`, "Dividing gives a speed again. Distance is speed times time."]] },
      { ...step("The same for the second ferry.", `${num(speedB.value)} × ${num(time.value)}`, distB.value, "km", "distB") },
      { ...step(`The angle between the two courses is the difference of the bearings, ${gap}°. Put both distances and that angle into the cosine rule.`, rootWork(degreesText(gap)), apart.value, "km", "apart"), show: `${COSINE_RULE}, with C = ${bearingB.value}° − ${bearingA.value}°`, wrong: [[rootWork(degreesText(bearingB.value)), "The angle in the rule is between the courses, not the second bearing on its own."], [rootWork(degreesText(gap), "+"), "The sign in front of 2ab cos C is a minus."]] },
    ],
    idea: "Two courses from the same point make a triangle: the distances sailed are two sides, and the angle between them is the difference of the bearings.",
    hints: ["Find how far each ferry has gone first: speed times time.", "Both start at the pier, so the pier and the two ferries make a triangle. What is the angle at the pier?", "Use the cosine rule with the two distances and the angle between the courses."],
    mistakes: mistakesFor(apart.value, [
      mistake(Math.hypot(distA.value, distB.value), "That treats the courses as at right angles. The angle between them here is not 90°.", 2),
      mistake(Math.sqrt(cosineSquare(distA.value, distB.value, bearingB.value)), `That puts the second bearing, ${bearingB.value}°, in as the angle. Use the difference of the bearings, ${gap}°.`, 2),
      mistake(Math.sqrt(speedA.value ** 2 + speedB.value ** 2 - 2 * speedA.value * speedB.value * cosOf(gap)), "That uses the speeds instead of the distances sailed. Multiply by the time first.", 0),
      mistake(radianGap, "That has the calculator in radian mode. Put it in degrees.", 2),
    ]),
    keyWords: ["bearing", "ferries", "pier"],
    scene: { groups: [], props: props("ferry"), caption: `Two ferries ${gap}° apart in course`, people: c.people },
    diagram: obliqueDiagram(distA.value, distB.value, apart.value, "km", { a: `${shownKm(distA.value)}`, b: `${shownKm(distB.value)}`, c: "?" }, { a: "distA", b: "distB", c: "apart" }, { text: degreesText(gap) }),
  });
}

/** A distance in kilometres as the picture labels it. */
const shownKm = (km: number) => `${num(km)} km`;

/** Sides, on a grid, of a triangle whose angle between the first two lies in a pleasant range. */
function threeSidesFor(ctx: MakeContext, span: { min: number; max: number; step: number }, acuteAtBase = false): [number, number, number] {
  for (let tries = 0; tries < 200; tries++) {
    const a = onGrid(ctx.rng, span.min, span.max, span.step);
    const b = onGrid(ctx.rng, span.min, span.max, span.step);
    const target = between(ctx.rng, 40, 125);
    const c = Number((Math.round(Math.sqrt(cosineSquare(a, b, target)) / span.step) * span.step).toFixed(6));
    // A cosine under a tenth would print with four decimals, so right angles are steered clear of.
    const cosine = (a * a + b * b - c * c) / (2 * a * b);
    // A roof's ridge stands between its two feet, so both angles at the feet are acute.
    const standing = !acuteAtBase || (a * a < b * b + c * c && b * b < a * a + c * c);
    if (a < b + c && b < a + c && c < a + b && Math.abs(a - b) > span.step && Math.abs(cosine) >= 0.1 && standing) return [a, b, c];
  }
  return [span.min * 3, span.min * 4, span.min * 5];
}

function threeSidesFrame(kit: Kit, frame: "field" | "gable"): Draft {
  const { ctx, c, w } = kit;
  const gable = frame === "gable";
  const [sa, sb, sc] = threeSidesFor(ctx, gable ? { min: 3, max: 6.5, step: 0.1 } : { min: 40, max: 160, step: 5 }, gable);
  const a = quantity("sideA", gable ? "length of the first rafter" : "length of the first fence", sa, "m");
  const b = quantity("sideB", gable ? "length of the second rafter" : "length of the second fence", sb, "m");
  const side = quantity("sideC", gable ? "width of the roof" : "length of the third fence", sc, "m");
  const extra = gable ? quantity("tiles", "tiles on the roof", between(ctx.rng, 600, 1800), "item", "distractor") : quantity("sheep", "sheep in the field", between(ctx.rng, 8, 60), "item", "distractor");
  const cosine = quantity("cosine", "cosine of the angle", (a.value ** 2 + b.value ** 2 - side.value ** 2) / (2 * a.value * b.value), "ratio", "between", true);
  const angle = quantity("angle", gable ? "angle at the ridge" : "angle at the gate", toDegrees(Math.acos(cosine.value)), "deg", "asked");
  const cosineWork = (inner: string) => `(${inner}) ÷ (2 × ${num(a.value)} × ${num(b.value)})`;
  const squares = (sign: "−" | "+") => `${num(a.value)}^2 + ${num(b.value)}^2 ${sign} ${num(side.value)}^2`;
  const story = gable
    ? [
        para`${c.local.name}, ${c.local.role}, is building a lopsided roof ${w.at}. The two sloping rafters are ${given(a)} and ${given(b)} long, and the roof carries ${given(extra, `${extra.value} tiles`)}.`,
        para`The rafters meet at the ridge, and their lower ends are fixed ${given(side)} apart across the ${key("width of the roof")}.`,
      ]
    : [
        para`A triangular field ${w.at} is fenced on all three sides, and ${given(extra, `${extra.value} sheep`)} graze inside it. The fences are ${given(a)}, ${given(b)} and ${given(side)} long.`,
        para`The ${key("gate")} is where the ${given(a)} fence meets the ${given(b)} fence.`,
      ];
  return finish({
    story,
    question: para`What is the ${asked(gable ? "angle at the ridge" : "angle at the gate")}, in degrees?`,
    quantities: [a, b, side, extra, cosine, angle],
    asked: angle,
    equations: [
      equation("cos C = (a² + b² − c²) ÷ 2ab", ["cosine", "sideA", "sideB", "sideC"], (v) => v.cosine * 2 * v.sideA * v.sideB - (v.sideA ** 2 + v.sideB ** 2 - v.sideC ** 2)),
      equation("C = cos⁻¹(cos C)", ["angle", "cosine"], (v) => v.angle - toDegrees(Math.acos(v.cosine))),
    ],
    relations: relations("cos C = (a² + b² − c²) ÷ 2ab, with c the side opposite the angle", ["cos C = (c² − a² − b²) ÷ 2ab", "The signs are the wrong way round: that gives the angle's supplement."], ["cos C = (a² + b² + c²) ÷ 2ab", "The side opposite the angle is subtracted, not added."]),
    steps: [
      { ...step(`Rearrange the cosine rule for the angle between the ${gable ? "rafters" : "two fences"}; the side opposite it is ${num(side.value)} m.`, cosineWork(squares("−")), cosine.value, "ratio", "cosine"), show: "cos C = (a² + b² − c²) ÷ 2ab", wrong: [[cosineWork(squares("+")), "The side opposite the angle is taken away, not added."], [`(${squares("−")}) ÷ (${num(a.value)} × ${num(b.value)})`, "The bottom is 2ab, with the 2."]] },
      { ...step("The angle is the number whose cosine is that ratio.", `cos⁻¹(${num(cosine.value)})`, angle.value, "deg", "angle"), wrong: [[`cos(${num(cosine.value)})`, "You need the inverse button, cos⁻¹, to go from a ratio to an angle."]] },
    ],
    idea: "When all three sides are known, rearrange the cosine rule to find an angle: cos C = (a² + b² − c²) ÷ 2ab.",
    hints: ["Which side is opposite the angle you want? That one plays the part of c.", "Rearrange c² = a² + b² − 2ab cos C so that cos C is on its own.", "Finish with the inverse cosine button, with the calculator in degrees."],
    mistakes: mistakesFor(angle.value, [
      mistake(180 - angle.value, "That has the signs of the top line the wrong way round, which gives the supplementary angle.", 0),
      mistake(toDegrees(Math.acos((b.value ** 2 + side.value ** 2 - a.value ** 2) / (2 * b.value * side.value))), "That finds the angle opposite a different side. The one you want is opposite the third side.", 0),
      mistake(toDegrees(Math.asin(side.value / Math.max(a.value, b.value))), "That reads the triangle as right-angled, with the longer rafter or fence as the long side. It isn't, so use the cosine rule.", 0),
    ]),
    keyWords: gable ? ["rafters", "ridge", "width of the roof"] : ["fences", "gate", "triangular field"],
    scene: { groups: [], props: props(gable ? "gable-roof" : "field-paths"), caption: `A triangle with sides ${a.value} m, ${b.value} m and ${side.value} m`, people: c.people },
    diagram: obliqueDiagram(a.value, b.value, side.value, "m", { a: `${a.value} m`, b: `${b.value} m`, c: `${side.value} m` }, { a: "sideA", b: "sideB", c: "sideC" }, { text: "?", ref: "angle" }, gable ? "c" : undefined),
  });
}

const COSINE_BUILDERS: Record<CosineFrame, (kit: Kit) => Draft> = {
  paths: (kit) => twoSidesFrame(kit, "paths"),
  beam: (kit) => twoSidesFrame(kit, "beam"),
  ships: shipsApart,
  field: (kit) => threeSidesFrame(kit, "field"),
  gable: (kit) => threeSidesFrame(kit, "gable"),
};

const cosineRule: Generator = {
  id: "high.trig.cosine-rule",
  level: "high",
  topic: TOPIC,
  title: "The cosine rule",
  frames: ["paths", "beam", "ships", "field", "gable"],
  frameWorlds: { paths: OPEN_WORLDS, beam: ["construction", "harbour"], ships: ["harbour"], field: FIELD_WORLDS, gable: OPEN_WORLDS },
  make: (ctx, frame) => COSINE_BUILDERS[frame as CosineFrame](kitFor(ctx)),
};

export const TRIGONOMETRY: Generator[] = [elevation, cosineRule, ...TRIGONOMETRY_BEARINGS];
