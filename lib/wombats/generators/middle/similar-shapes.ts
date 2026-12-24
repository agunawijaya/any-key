import { withAside } from "../../asides";
import { asked, between, castFor, equation, given, key, mistake, para, quantity, quantityText, relations, step } from "../../author";
import { clean, shown } from "../../numbers";
import type { Answer, Draft, Generator, MakeContext, Prop, PropKind, Quantity } from "../../types";
import { unitInfo, type UnitId } from "../../units";
import { article } from "../../words";
import { worldOf, type WorldId } from "../../worlds";
import { pairCase, pairDiagram, pairEquations, pairMistakes, pairQuantities, pairSteps, type Pair, type Side } from "./similar-support";
import { sensibleMistakes } from "./sensible-mistakes";

/*
 * Similar shapes and scale: a pole and a tree casting shadows at the same
 * moment, maps and plans read in both directions with the unit conversion
 * they need, and enlargements where a length grows by a factor and an area by
 * the factor squared. Every number is chosen so the answer is exact (at most
 * two decimals), so the book can mark it exactly.
 */

const TOPIC = "similar-shapes";

/* ---------- Shared pieces ---------- */

const OUTDOORS: WorldId[] = ["construction", "farm", "school", "harbour", "rainforest", "football", "market", "circus"];

/** A decimal with at most two places, which the book can print and mark exactly. */
const twoPlaces = (n: number) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-9;

/** Decimal even when the answer is whole: the slips are not whole, and the book shows them as exactly as the slip gives. */
const exact = (value: number, unit: UnitId): Answer => ({ kind: "number", value, unit, form: "decimal", tolerance: { kind: "exact" }, units: [] });

const propOf = (kind: PropKind, label?: string): Prop[] => [{ kind, label }];

/** A length as a picture label: "1.75 km", "7 cm". */
const marked = (unit: UnitId) => (n: number) => `${shown(n)} ${unitInfo(unit).symbol}`;

const scaleText = (denominator: number) => `1 : ${shown(denominator)}`;

/** A pick from a list of tenths: a length that needs one decimal at most. */
const tenths = (ctx: MakeContext, from: number, to: number) => between(ctx.rng, Math.ceil(from * 10 - 1e-9), Math.floor(to * 10 + 1e-9)) / 10;

const SIMILAR_RELATIONS = (right: string) =>
  relations(
    right,
    ["large side = small side + the gap between the other two sides", "Similar shapes grow by a factor, which multiplies. Adding the gap treats them as if they were just longer."],
    ["a side of the small shape ÷ the other kind of side of the large shape", "Match like with like: heights with heights, widths or shadows with widths or shadows."],
  );

/* ---------- Shadows and similar triangles ---------- */

type ShadowFrame = "tree" | "tower" | "giraffe" | "mast" | "flagpole" | "ramp";

type ShadowSpec = {
  unknown: Side;
  /** Heights of the small object, and how many times taller the large one is. */
  heights: number[];
  factors: number[];
  worlds: WorldId[];
};

const SHADOW_FRAMES: Record<ShadowFrame, ShadowSpec> = {
  tree: { unknown: "largeHeight", heights: [1, 1.5, 2, 2.5, 3], factors: [3, 4, 5, 6, 8, 10], worlds: OUTDOORS },
  tower: { unknown: "largeHeight", heights: [1.5, 1.6, 1.7, 1.8, 1.9], factors: [8, 10, 12, 15, 20, 25], worlds: ["construction", "school", "harbour", "market", "football", "circus"] },
  giraffe: { unknown: "largeBase", heights: [1.6, 1.7, 1.8, 1.9], factors: [2.5, 3], worlds: ["circus", "rainforest", "farm", "school"] },
  mast: { unknown: "smallHeight", heights: [1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8], factors: [5, 6, 7.5, 8, 10], worlds: ["harbour", "school", "market", "construction", "football"] },
  flagpole: { unknown: "smallBase", heights: [0.8, 1, 1.2, 1.5], factors: [4, 5, 6, 8, 10], worlds: OUTDOORS },
  ramp: { unknown: "smallHeight", heights: [0.2, 0.3, 0.4, 0.5], factors: [2, 2.5, 3, 4], worlds: ["construction", "school", "harbour", "market", "football", "circus"] },
};

/** What casts each shadow in the picture: the small one and the large one, as the story tells them. */
const SHADOW_OBJECTS = {
  tree: { small: "pole", large: "tree" },
  tower: { small: "person", large: "tower" },
  giraffe: { small: "person", large: "giraffe" },
  mast: { small: "person", large: "mast" },
  flagpole: { small: "signpost", large: "flagpole" },
} as const;

/** The prop the story names: a ramp, a mast, a flagpole, or the tape that measured the shadow in the other frames. */
function shadowProps(frame: ShadowFrame, labelled: Quantity, shadow: Quantity): Prop[] {
  if (frame === "ramp") return propOf("ramp");
  if (frame === "mast") return propOf("radio-mast", quantityText(labelled));
  if (frame === "flagpole") return propOf("flagpole-rope", quantityText(labelled));
  return propOf("tape-measure", quantityText(shadow));
}

/** The ramp's strut stands 1 to 2 m from the foot; for everything else the small shadow is about as long as the thing is tall. */
function shadowPair(ctx: MakeContext, spec: ShadowSpec, ramp: boolean): Pair {
  const small = ctx.rng.pick(spec.heights);
  const factor = ctx.rng.pick(spec.factors);
  const base = ramp ? ctx.rng.pick([1, 1.5, 2]) : tenths(ctx, small * 0.5, small * 1.5);
  return { smallHeight: small, smallBase: base, largeHeight: clean(small * factor), largeBase: clean(base * factor) };
}

const shadows: Generator = {
  id: "middle.similar.shadows",
  level: "middle",
  topic: TOPIC,
  title: "Shadows and similar triangles",
  frames: Object.keys(SHADOW_FRAMES),
  frameWorlds: Object.fromEntries(Object.entries(SHADOW_FRAMES).map(([frame, spec]) => [frame, spec.worlds])),
  make(ctx, rawFrame) {
    const frame = rawFrame as ShadowFrame;
    const spec = SHADOW_FRAMES[frame];
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const ramp = frame === "ramp";
    const kase = pairCase(shadowPair(ctx, spec, ramp), spec.unknown);
    const labels = {
      tree: { smallHeight: "height of the pole", smallBase: "length of the pole's shadow", largeHeight: "height of the tree", largeBase: "length of the tree's shadow" },
      tower: { smallHeight: "height of the person", smallBase: "length of the person's shadow", largeHeight: "height of the tower", largeBase: "length of the tower's shadow" },
      giraffe: { smallHeight: "height of the keeper", smallBase: "length of the keeper's shadow", largeHeight: "height of the giraffe", largeBase: "length of the giraffe's shadow" },
      mast: { smallHeight: "height of the person", smallBase: "length of the person's shadow", largeHeight: "height of the mast", largeBase: "length of the mast's shadow" },
      flagpole: { smallHeight: "height of the signpost", smallBase: "length of the signpost's shadow", largeHeight: "height of the flagpole", largeBase: "length of the flagpole's shadow" },
      ramp: { smallHeight: "height of the strut", smallBase: "distance of the strut from the foot", largeHeight: "height of the top of the ramp", largeBase: "length of the ramp along the ground" },
    }[frame];
    const { sides, scale, asked: target } = pairQuantities(kase, labels, "m");
    const { smallHeight: sh, smallBase: sb, largeHeight: lh, largeBase: lb } = sides;
    const tell = {
      tree: () => [
        para`${c.friend.run} pushes a pole ${given(sh)} tall into the ground ${w.at}, and a tape measure shows that its shadow is ${given(sb)} long.`,
        para`Nearby, a tree casts a shadow ${given(lb)} long ${key("at the same moment")}. The sun's rays are parallel, so the pole and the tree each make a triangle with their shadow, and the two triangles are ${key("similar")}.`,
      ],
      tower: () => [
        para`${c.local.name}, ${c.local.role}, is ${given(sh)} tall and stands in the sun ${w.at}, casting a shadow that a tape measure shows to be ${given(sb)} long.`,
        para`The tower next to ${c.local.them} throws a shadow ${given(lb)} long ${key("at the same moment")}. Both shadows come from the same parallel sunlight, so the two triangles are ${key("similar")}.`,
      ],
      giraffe: () => [
        para`${c.friend.run} is ${given(sh)} tall, and in the afternoon sun ${c.friend.their} shadow on the ground, measured with a tape, is ${given(sb)} long.`,
        para`A giraffe stands next to ${c.friend.them}, ${given(lh)} tall, in the same sunshine, so ${key("at the same moment")} the giraffe makes a triangle ${key("similar")} to ${c.friend.their} own.`,
      ],
      mast: () => [
        para`A mast ${w.at} is ${given(lh)} tall, and the sun throws its shadow ${given(lb)} along the flat ground.`,
        para`${c.friend.run} stands beside it, and ${key("at the same moment")} ${c.friend.their} own shadow is ${given(sb)} long. The sun's rays are parallel, so the two triangles are ${key("similar")}.`,
      ],
      flagpole: () => [
        para`A flagpole ${w.at} stands ${given(lh)} tall, and its shadow is ${given(lb)} long.`,
        para`A signpost ${given(sh)} tall stands close by. The sun's rays are parallel, so ${key("at the same moment")} the signpost and its shadow make a triangle ${key("similar")} to the flagpole's.`,
      ],
      ramp: () => [
        para`A ramp ${w.at} rises ${given(lh)} over a stretch of ground ${given(lb)} long, with a vertical strut propping up the sloping surface.`,
        para`${c.local.name}, ${c.local.role}, stands the strut ${given(sb)} from the foot of the ramp. The strut, the ground and the slope make a small triangle ${key("similar")} to the whole ramp.`,
      ],
    }[frame];
    const question = {
      tree: para`How ${asked("tall")} is the tree?`,
      tower: para`How ${asked("tall")} is the tower?`,
      giraffe: para`How ${asked("long")} is the giraffe's shadow?`,
      mast: para`How ${asked("tall")} is ${c.friend.run}?`,
      flagpole: para`How ${asked("long")} is the signpost's shadow?`,
      ramp: para`How ${asked("tall")} is the strut?`,
    }[frame];
    const told = withAside(ctx, [sh, sb, lh, lb, scale], tell());
    const largeUnknown = spec.unknown.startsWith("large");
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: target,
      equations: pairEquations(kase),
      relations: SIMILAR_RELATIONS("matching sides of similar shapes are in the same ratio: large ÷ small is the same for every pair"),
      steps: pairSteps(
        kase,
        "m",
        "How many times bigger is the large triangle? Compare the two sides you know in both.",
        largeUnknown ? "Use that same factor to scale the matching side of the small triangle up." : "Use that same factor to scale the matching side of the large triangle down.",
      ),
      idea: "Things that cast shadows at the same moment make similar triangles: one is the other scaled by a single factor, for heights and shadows alike.",
      hints: [
        "Draw each object and its shadow as a right triangle. Which sides match up?",
        "Two matching sides are known in both triangles. How many times longer is one than the other?",
        "That same factor works on the side you want.",
      ],
      mistakes: sensibleMistakes(target.value, pairMistakes(kase, {
          shape: "triangle",
          thing: "triangles",
          large: "large triangle",
          small: "small triangle",
          flip: ramp ? "distance along the ground ÷ height where height ÷ distance along the ground was needed, say" : "shadow ÷ height where height ÷ shadow was needed, say",
        })),
      keyWords: ["at the same moment", "similar"],
      answer: exact(target.value, "m"),
      scene: {
        groups: [],
        props: shadowProps(frame, lh, sb),
        caption: `${shown(sh.value)} m and ${shown(lh.value)} m, with their shadows`,
        people: c.people,
      },
      diagram: pairDiagram(ramp ? "ramp" : "shadows", kase, marked("m"), ramp ? {} : { objects: SHADOW_OBJECTS[frame as Exclude<ShadowFrame, "ramp">] }),
    } satisfies Draft;
  },
};

/* ---------- Maps and scale drawings ---------- */

type MapFrame = "hike" | "route" | "plan" | "furniture" | "carriage" | "model";

type MapSpec = {
  /** Whether the question goes from the drawing to the real thing, or back. */
  toReal: boolean;
  /** The unit the real distance is stated in. */
  real: "km" | "m";
  scales: number[];
  /** What the drawing measures, in centimetres, and the realistic size of the real thing. */
  drawing: [number, number];
  realRange: [number, number];
  /** Whole centimetres for models, half centimetres for maps and plans. */
  half: boolean;
  worlds?: WorldId[];
};

const MAP_FRAMES: Record<MapFrame, MapSpec> = {
  hike: { toReal: true, real: "km", scales: [25000, 50000], drawing: [3, 30], realRange: [0.5, 15], half: true, worlds: OUTDOORS },
  route: { toReal: false, real: "km", scales: [25000, 50000, 100000, 200000], drawing: [3, 40], realRange: [1, 60], half: true, worlds: OUTDOORS },
  plan: { toReal: true, real: "m", scales: [20, 50, 100], drawing: [3, 40], realRange: [1, 30], half: true },
  furniture: { toReal: false, real: "m", scales: [20, 50, 100], drawing: [2, 30], realRange: [1, 4.5], half: true },
  carriage: { toReal: true, real: "m", scales: [76, 87, 148], drawing: [5, 30], realRange: [3, 40], half: false },
  model: { toReal: false, real: "m", scales: [76, 87, 148], drawing: [5, 30], realRange: [3, 40], half: false },
};

/** What the drawing is of: a map, a plan with a wall or a sofa, a model beside the real carriage or locomotive. */
const MAP_SCENES: Record<MapFrame, { scene: "map" | "plan" | "model"; objects?: { large: "wall" | "sofa" | "carriage" | "locomotive" } }> = {
  hike: { scene: "map" },
  route: { scene: "map" },
  plan: { scene: "plan", objects: { large: "wall" } },
  furniture: { scene: "plan", objects: { large: "sofa" } },
  carriage: { scene: "model", objects: { large: "carriage" } },
  model: { scene: "model", objects: { large: "locomotive" } },
};

/** Centimetres in the unit the real distance is written in. */
const CM_IN = { km: 100000, m: 100 } as const;

type MapNumbers = { map: number; scale: number; real: number };

/** A map length and scale whose real distance comes out in at most two decimals and a sensible size. */
function mapNumbers(ctx: MakeContext, spec: MapSpec): MapNumbers {
  for (let tries = 0; tries < 200; tries++) {
    const scale = ctx.rng.pick(spec.scales);
    const steps = spec.half ? between(ctx.rng, spec.drawing[0] * 2, spec.drawing[1] * 2) / 2 : between(ctx.rng, spec.drawing[0], spec.drawing[1]);
    const real = clean((steps * scale) / CM_IN[spec.real]);
    if (twoPlaces(real) && real >= spec.realRange[0] && real <= spec.realRange[1]) return { map: steps, scale, real };
  }
  return spec.real === "km" ? { map: 8, scale: 25000, real: 2 } : { map: 6, scale: 50, real: 3 };
}

const mapScale: Generator = {
  id: "middle.similar.map-scale",
  level: "middle",
  topic: TOPIC,
  title: "Maps and scale drawings",
  frames: Object.keys(MAP_FRAMES),
  frameWorlds: Object.fromEntries(Object.entries(MAP_FRAMES).flatMap(([frame, spec]) => (spec.worlds ? [[frame, spec.worlds]] : []))),
  make(ctx, rawFrame) {
    const frame = rawFrame as MapFrame;
    const spec = MAP_FRAMES[frame];
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const { map, scale, real } = mapNumbers(ctx, spec);
    const unit: UnitId = spec.real;
    const perUnit = CM_IN[spec.real];
    const drawingNoun = { hike: "map", route: "map", plan: "plan", furniture: "plan", carriage: "model", model: "model" }[frame];
    const onDrawing = quantity("drawn", { hike: "distance on the map", route: "length of the route on the map", plan: "length on the plan", furniture: "length on the plan", carriage: "length of the model", model: "length of the model" }[frame], map, "cm", spec.toReal ? "given" : "asked");
    const ratio = quantity("scale", "the scale: real size per unit on the drawing", scale, "none");
    const onGround = quantity("groundCm", "the real distance in centimetres", clean(map * scale), "cm", "between");
    const inReal = quantity("real", { hike: "length of the walk", route: "length of the route", plan: "length of the wall", furniture: "length of the sofa", carriage: "length of the carriage", model: "length of the locomotive" }[frame], real, unit, spec.toReal ? "asked" : "given");
    const text = scaleText(scale);
    const tell = {
      hike: () => [
        para`A map pinned up ${w.at} shows the walking trails, drawn to a scale of ${given(ratio, text)}.`,
        para`${c.friend.run} measures the path from the car park to the lake and finds ${given(onDrawing)} on the map.`,
      ],
      route: () => [
        para`${c.local.name}, ${c.local.role}, is drawing a map of a cycle route, using a scale of ${given(ratio, text)}.`,
        para`The real route is ${given(inReal)} long, and every bend of it has to fit on the page.`,
      ],
      plan: () => [
        para`${c.local.name}, ${c.local.role}, has drawn a floor plan of the building ${w.at}, to a scale of ${given(ratio, text)}.`,
        para`On the plan, the longest wall is ${given(onDrawing)} long.`,
      ],
      furniture: () => [
        para`${c.friend.run} is checking that a sofa will fit, using a floor plan of the room drawn to a scale of ${given(ratio, text)}.`,
        para`The real sofa is ${given(inReal)} long, and a paper cut-out of it has to go on the plan.`,
      ],
      carriage: () => [
        para`${c.friend.run} has a model railway whose trains are built to a scale of ${given(ratio, text)}.`,
        para`A model carriage on the track measures ${given(onDrawing)} long.`,
      ],
      model: () => [
        para`${c.local.name}, ${c.local.role}, is making a model railway locomotive to a scale of ${given(ratio, text)}.`,
        para`The real locomotive is ${given(inReal)} long.`,
      ],
    }[frame];
    const question = {
      hike: para`How far is the walk in real life, in ${asked("kilometres")}?`,
      route: para`How many ${asked("centimetres")} long is the route on the map?`,
      plan: para`How long is the real wall, in ${asked("metres")}?`,
      furniture: para`How long must the cut-out be, in ${asked("centimetres")}?`,
      carriage: para`How long is the real carriage, in ${asked("metres")}?`,
      model: para`How long should the model be, in ${asked("centimetres")}?`,
    }[frame];
    const told = withAside(ctx, [onDrawing, ratio, onGround, inReal], tell());
    const target = spec.toReal ? inReal : onDrawing;
    const groundCm = onGround.value;
    const steps = spec.toReal
      ? [
          step(`Every 1 cm on the ${drawingNoun} stands for ${shown(scale)} cm in real life.`, `${shown(map)} × ${shown(scale)}`, groundCm, "cm", "groundCm"),
          step(`Change centimetres into ${spec.real === "km" ? "kilometres: 100 cm make a metre and 1,000 m a kilometre" : "metres: 100 cm make a metre"}.`, `${shown(groundCm)} ÷ ${shown(perUnit)}`, real, unit, "real"),
        ]
      : [
          step(`Change the real length into centimetres: ${spec.real === "km" ? "1 km is 100,000 cm" : "1 m is 100 cm"}.`, `${shown(real)} × ${shown(perUnit)}`, groundCm, "cm", "groundCm"),
          step(`Every ${shown(scale)} cm in real life is 1 cm on the ${drawingNoun}.`, `${shown(groundCm)} ÷ ${shown(scale)}`, map, "cm", "drawn"),
        ];
    const mistakes = spec.toReal
      ? [
          mistake(groundCm, `That is the real distance in centimetres. The question wants ${spec.real === "km" ? "kilometres" : "metres"}, so convert.`, 1),
          mistake(clean(groundCm / (spec.real === "km" ? 100 : 1000)), `That ${spec.real === "km" ? "stops at metres" : "slips a zero"} in the conversion. ${spec.real === "km" ? "A kilometre is 100,000 cm" : "A metre is 100 cm"}.`, 1),
          mistake(clean(groundCm / (spec.real === "km" ? 1000 : 10)), `That is a power of ten out in the unit conversion. Count the zeros again.`, 1),
          mistake(clean(map / scale / perUnit), "That divides by the scale. The scale says 1 cm on the drawing is that many cm on the ground, so multiply.", 0),
        ]
      : [
          mistake(clean(real / scale), `That divides before changing ${spec.real === "km" ? "kilometres" : "metres"} into centimetres. Convert first.`, 0),
          mistake(clean((real * perUnit) / scale / 10), "That is a power of ten out in the unit conversion. Count the zeros again.", 0),
          mistake(clean(real * perUnit * scale), "That multiplies by the scale. The drawing is smaller than the real thing, so divide.", 1),
          mistake(clean((real * perUnit) / scale) * 10, `That is a power of ten out in the unit conversion. ${spec.real === "km" ? "A kilometre is 100,000 cm" : "A metre is 100 cm"}.`, 0),
        ];
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: target,
      equations: [
        equation("real distance in cm = distance on the drawing × scale", ["groundCm", "drawn", "scale"], (v) => v.groundCm - v.drawn * v.scale),
        equation(`real distance in ${spec.real} × ${shown(perUnit)} = real distance in cm`, ["real", "groundCm"], (v) => v.real * perUnit - v.groundCm),
      ],
      relations: relations(
        "real distance = distance on the drawing × the scale, then change the units",
        ["real distance = distance on the drawing ÷ the scale", "The real thing is bigger than the drawing, so going to real life multiplies by the scale."],
        ["real distance = distance on the drawing × the scale, with no change of units", "The scale gives centimetres, but the answer is wanted in a bigger or different unit."],
      ),
      steps,
      idea: "A scale is a factor: multiply to go from the drawing to real life, divide to go back, and mind the units on the way.",
      hints: ["What does the scale say 1 cm on the drawing stands for?", "Do you go from the small drawing to the big thing, or back? Multiply or divide by the scale.", "Check the unit the answer is wanted in, and convert."],
      mistakes: sensibleMistakes(target.value, mistakes),
      keyWords: ["scale"],
      answer: exact(target.value, spec.toReal ? unit : "cm"),
      scene: {
        groups: [],
        props: propOf({ hike: "map", route: "map", plan: "room-floor", furniture: "room-floor", carriage: "train", model: "train" }[frame] as PropKind, text),
        caption: `Scale ${text}`,
        people: c.people,
      },
      diagram: {
        kind: "similar",
        scene: MAP_SCENES[frame].scene,
        small: { base: { label: spec.toReal ? marked("cm")(map) : "?", ref: "drawn" } },
        large: { base: { label: spec.toReal ? "?" : marked(unit)(real), ref: "real" } },
        factor: { label: text, ref: "scale" },
        ...(MAP_SCENES[frame].objects ? { objects: MAP_SCENES[frame].objects } : {}),
      },
    } satisfies Draft;
  },
};

/* ---------- Enlargements: length, and area ---------- */

type EnlargementFrame = "photo" | "thumbnail" | "model-up" | "model-down" | "photo-paper" | "sign-paint" | "mural" | "poster-area";

const PHOTO_SIZES: [number, number][] = [
  [10, 15],
  [12, 18],
  [15, 20],
  [20, 25],
  [20, 30],
  [9, 13],
  [13, 18],
  [21, 30],
];

/** Beyond this the inverted answer is more than forty times off, which no one would type. */
const SMALL_ENOUGH_TO_INVERT = 5.4;

const ENLARGEMENT_FACTORS = [1.5, 2, 2.5, 3, 4, 5];

/** A real print or poster is rarely taller than a metre, so the factor stops where the long side would pass it. */
const LONGEST_PRINT_CM = 100;

const factorsFor = (longSide: number) => ENLARGEMENT_FACTORS.filter((k) => longSide * k <= LONGEST_PRINT_CM);

const enlargement: Generator = {
  id: "middle.similar.enlargement",
  level: "middle",
  topic: TOPIC,
  title: "Enlargements and scale factor",
  frames: ["photo", "thumbnail", "model-up", "model-down", "photo-paper", "sign-paint", "mural", "poster-area"],
  make(ctx, rawFrame) {
    const frame = rawFrame as EnlargementFrame;
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    if (frame === "photo" || frame === "thumbnail") return enlargedPhoto(ctx, frame, c);
    if (frame === "model-up" || frame === "model-down") return modelSail(ctx, frame, c, w.at);
    return areaProblem(ctx, frame, c, w.at);
  },
};

type CastOf = ReturnType<typeof castFor>;

/** A photo and its enlargement (or a poster and its thumbnail): the new height from the new width. */
function enlargedPhoto(ctx: MakeContext, frame: "photo" | "thumbnail", c: CastOf): Draft {
  const [a, b] = ctx.rng.pick(PHOTO_SIZES);
  const k = ctx.rng.pick(factorsFor(Math.max(a, b)));
  const pair: Pair = { smallBase: a, smallHeight: b, largeBase: clean(a * k), largeHeight: clean(b * k) };
  const kase = pairCase(pair, frame === "photo" ? "largeHeight" : "smallHeight");
  const subject = frame === "photo" ? "print" : "poster";
  const labels = {
    smallBase: frame === "photo" ? "width of the photo" : "width of the thumbnail",
    smallHeight: frame === "photo" ? "height of the photo" : "height of the thumbnail",
    largeBase: frame === "photo" ? "width of the enlargement" : "width of the poster",
    largeHeight: frame === "photo" ? "height of the enlargement" : "height of the poster",
  };
  const { sides, scale, asked: target } = pairQuantities(kase, labels, "cm");
  const { smallBase: sb, smallHeight: sh, largeBase: lb, largeHeight: lh } = sides;
  const tell =
    frame === "photo"
      ? [
          para`${c.friend.run} has a photo of ${article(c.thing.name)}, ${given(sb)} wide and ${given(sh)} tall.`,
          para`${c.local.name}, ${c.local.role}, enlarges it ${key("without stretching")} it, so the ${subject} keeps its shape, until it is ${given(lb)} wide.`,
        ]
      : [
          para`${c.friend.run} has a photo poster of ${article(c.thing.name)}, ${given(lb)} wide and ${given(lh)} tall.`,
          para`${c.local.name}, ${c.local.role}, shrinks it ${key("without stretching")} it, so the copy keeps its shape, to a small card ${given(sb)} wide.`,
        ];
  const question = frame === "photo" ? para`How ${asked("tall")} is the enlargement?` : para`How ${asked("tall")} is the small card?`;
  const told = withAside(ctx, [sb, sh, lb, lh, scale], tell);
  const largeUnknown = frame === "photo";
  return {
    story: told.story,
    question,
    quantities: told.quantities,
    asked: target,
    equations: pairEquations(kase),
    relations: SIMILAR_RELATIONS("new height ÷ old height = new width ÷ old width"),
    steps: pairSteps(kase, "cm", "Compare the two widths: how many times as big is the large one as the small one?", largeUnknown ? "A shape that keeps its shape grows by the same factor in every direction: scale the height." : "The small card shrinks by the same factor in every direction: divide the height."),
    idea: "An enlargement or a reduction multiplies every length by one scale factor, so find it from the widths and apply it to the heights.",
    hints: [largeUnknown ? "What happens to the width? How many times as big does it become?" : "What happens to the width? How many times smaller does it become?", "Every length changes by the same factor when a shape keeps its shape. Use that on the height."],
    mistakes: sensibleMistakes(target.value, pairMistakes(kase, {
      shape: "photo",
      thing: "sizes",
      large: frame === "photo" ? "enlargement" : "poster",
      small: frame === "photo" ? "photo" : "small card",
      flip: "width ÷ height where height ÷ width was needed, say",
    })),
    keyWords: ["without stretching"],
    answer: exact(target.value, "cm"),
    scene: { groups: [], props: propOf("picture-frame", quantityText(frame === "photo" ? sb : lb)), caption: `${shown(a)} by ${shown(b)} cm, scaled`, people: c.people },
    diagram: pairDiagram("photo", kase, marked("cm"), { aspect: a / b }),
  };
}

const MODEL_SIZES = [4, 5, 6, 8, 10, 12, 15, 20];
const MODEL_FACTORS = [20, 25, 30, 40, 50];

/** A model and the real thing, built a given number of times larger: one factor, with centimetres changed to metres. */
function modelSail(ctx: MakeContext, frame: "model-up" | "model-down", c: CastOf, at: string): Draft {
  const up = frame === "model-up";
  let size = ctx.rng.pick(MODEL_SIZES);
  let factor = ctx.rng.pick(MODEL_FACTORS);
  for (let tries = 0; tries < 40 && !twoPlaces((size * factor) / 100); tries++) {
    size = ctx.rng.pick(MODEL_SIZES);
    factor = ctx.rng.pick(MODEL_FACTORS);
  }
  const groundCm = size * factor;
  const real = clean(groundCm / 100);
  const model = quantity("model", "height of the model sail", size, "cm", up ? "given" : "asked");
  const times = quantity("k", "how many times as big the real boat is", factor, "none");
  const realCm = quantity("realCm", "height of the real sail in centimetres", groundCm, "cm", "between");
  const onBoat = quantity("real", "height of the real sail", real, "m", up ? "asked" : "given");
  const timesText = `${factor} times`;
  const tell = up
    ? [
        para`${c.friend.run} has a model sailing boat ${at}, and its triangular sail is ${given(model)} tall.`,
        para`The real boat is ${given(times, timesText)} as big as the model in every direction, so its sail is a bigger triangle of the same shape.`,
      ]
    : [
        para`The sail of a real sailing boat ${at} is ${given(onBoat)} tall.`,
        para`${c.friend.run} builds a model of the boat that is ${given(times, timesText)} smaller in every direction, so its sail is the same triangle, made small.`,
      ];
  const question = up ? para`How tall is the ${asked("real sail")}, in metres?` : para`How tall is the ${asked("model sail")}, in centimetres?`;
  const told = withAside(ctx, up ? [model, times, realCm, onBoat] : [onBoat, times, realCm, model], tell);
  const target = up ? onBoat : model;
  const steps = up
    ? [step(`The real sail is ${factor} times as tall as the model's.`, `${size} × ${factor}`, groundCm, "cm", "realCm"), step("Change centimetres into metres.", `${shown(groundCm)} ÷ 100`, real, "m", "real")]
    : [step("Change metres into centimetres.", `${shown(real)} × 100`, groundCm, "cm", "realCm"), step(`The model sail is ${factor} times smaller.`, `${shown(groundCm)} ÷ ${factor}`, size, "cm", "model")];
  const mistakes = up
    ? [
        mistake(groundCm, "That is the real height in centimetres. The question wants metres, so divide by 100.", 1),
        mistake(clean(groundCm / 10), "That is a power of ten out in the unit conversion. There are 100 cm in a metre.", 1),
        mistake(clean((size + factor) / 100), "That adds the factor to the height. A factor multiplies.", 0),
        mistake(clean(size * factor * 100), "That changes centimetres into metres the wrong way round. A metre is bigger than a centimetre, so there are fewer metres.", 1),
      ]
    : [
        mistake(clean(real / factor), "That divides before changing metres into centimetres. Convert first.", 0),
        mistake(clean((real * 10) / factor), "That is a power of ten out in the unit conversion. There are 100 cm in a metre.", 0),
        mistake(clean(groundCm - factor), "That takes the factor away. A factor divides when the model is smaller.", 1),
        mistake(clean(real * factor), "That multiplies by the factor. The model is smaller than the real boat, so divide.", 1),
      ];
  return {
    story: told.story,
    question,
    quantities: told.quantities,
    asked: target,
    equations: [
      equation("real height in cm = model height × scale factor", ["realCm", "model", "k"], (v) => v.realCm - v.model * v.k),
      equation("real height in m × 100 = real height in cm", ["real", "realCm"], (v) => v.real * 100 - v.realCm),
    ],
    relations: relations(
      "real height = model height × scale factor, then change the units",
      ["real height = model height + scale factor", "A scale factor multiplies every length; it is not added."],
      ["real height = model height ÷ scale factor", "The real thing is the bigger one, so going to it multiplies."],
    ),
    steps,
    idea: "A model and the real thing are similar: every length differs by the same factor. Multiply to go up, divide to come down.",
    hints: ["Is the sail you want the bigger or the smaller one? Multiply or divide by the factor.", "Check the units: the model is in centimetres and the real sail is in metres."],
    mistakes: sensibleMistakes(target.value, mistakes),
    keyWords: ["times", "same shape"],
    answer: exact(target.value, up ? "m" : "cm"),
    scene: { groups: [], props: propOf("sail", up ? quantityText(model) : quantityText(onBoat)), caption: `${factor} times as big`, people: c.people },
    diagram: {
      kind: "similar",
      scene: "triangles",
      small: { height: { label: up ? marked("cm")(size) : "?", ref: "model" } },
      large: { height: { label: up ? "?" : marked("m")(real), ref: "real" } },
      factor: { label: `× ${factor}`, ref: "k" },
    },
  };
}

/** Area grows with the square of the length factor: how many times the paper, how much paint, how big a poster. */
function areaProblem(ctx: MakeContext, frame: "photo-paper" | "sign-paint" | "mural" | "poster-area", c: CastOf, at: string): Draft {
  const signs = frame === "sign-paint" || frame === "mural";
  const [a, b] = signs ? [ctx.rng.pick([1, 1.2, 1.5, 2]), 0] : ctx.rng.pick(PHOTO_SIZES);
  const k = ctx.rng.pick(signs ? [2, 2.5, 3, 4] : factorsFor(Math.max(a, b)));
  const bigWidth = clean(a * k);
  const widthUnit = signs ? "m" : "cm";
  const small = quantity("a", signs ? "width of the small sign" : "width of the photo", a, widthUnit);
  const large = quantity("W", signs ? "width of the big sign" : "width of the enlargement", bigWidth, widthUnit);
  const length = quantity("k", "the length factor", k, "none", "between");
  const factorEquation = equation("length factor = new width ÷ old width", ["k", "a", "W"], (v) => v.k * v.a - v.W);
  const factorStep = step(signs ? "Find the length factor: how many times wider the big sign is." : "Find the length factor: how many times wider the enlargement is.", `${shown(bigWidth)} ÷ ${shown(a)}`, k, "none", "k");
  const common = { idea: "Lengths grow by the factor, but areas grow by the factor squared: twice as wide and twice as tall is four times the area." };
  const kSquared = clean(k * k);

  if (frame === "photo-paper") {
    const height = quantity("b", "height of the photo", b, "cm", "distractor");
    const areaFactor = quantity("f", "how many times as much paper", kSquared, "none", "asked");
    const told = withAside(
      ctx,
      [small, height, large, length, areaFactor],
      [
        para`${c.friend.run} has a photo of ${article(c.thing.name)} that is ${given(small)} wide and ${given(height)} tall, printed on photo paper.`,
        para`${c.local.name}, ${c.local.role}, prints an ${key("enlargement")} of it ${given(large)} wide, with the same shape, on the same kind of paper.`,
      ],
    );
    return {
      story: told.story,
      question: para`How many ${asked("times as much paper")} does the enlargement cover?`,
      quantities: told.quantities,
      asked: areaFactor,
      equations: [factorEquation, equation("area factor = length factor squared", ["f", "k"], (v) => v.f - v.k * v.k)],
      relations: relations(
        "area factor = (length factor)²",
        ["area factor = length factor", "Length grows one way, but area grows in two directions at once."],
        ["area factor = length factor × 2", "Doubling the factor is not the same as squaring it."],
      ),
      steps: [factorStep, step("Area grows by the factor multiplied by itself.", `${shown(k)}^2`, kSquared, "none", "f")],
      ...common,
      hints: ["How many times wider is the enlargement?", "It grows in height by that same factor, too. What does that do to the area?"],
      mistakes: sensibleMistakes(kSquared, [
        mistake(k, "That is the length factor. Area grows with the factor squared, since both the width and the height grow.", 1),
        mistake(clean(k * 2), "That doubles the factor. Area needs the factor multiplied by itself.", 1),
        mistake(clean(k ** 3), "That cubes the factor, which is for volume. A flat sheet of paper grows in two directions only.", 1),
        ...(kSquared <= SMALL_ENOUGH_TO_INVERT ? [mistake(clean(1 / kSquared), "That is upside down: the enlargement needs more paper, not less.", 1)] : []),
      ]),
      keyWords: ["enlargement"],
      answer: exact(kSquared, "none"),
      scene: { groups: [], props: propOf("picture-frame", quantityText(small)), caption: `${shown(a)} cm wide, enlarged to ${shown(bigWidth)} cm`, people: c.people },
      diagram: {
        kind: "similar",
        scene: "photo",
        aspect: a / b,
        small: { base: { label: marked("cm")(a), ref: "a" }, height: { label: marked("cm")(b), ref: "b" } },
        large: { base: { label: marked("cm")(bigWidth), ref: "W" } },
        factor: { label: "paper: ? times as much", ref: "f" },
      },
    };
  }

  if (frame === "poster-area") {
    const height = quantity("b", "height of the photo", b, "cm");
    const area = quantity("area", "area of the enlargement", clean(a * b * kSquared), "cm2", "asked");
    const told = withAside(
      ctx,
      [small, height, large, length, area],
      [
        para`${c.friend.run} has a photo of ${article(c.thing.name)} that is ${given(small)} wide and ${given(height)} tall.`,
        para`${c.local.name}, ${c.local.role}, makes an ${key("enlargement")} of it with the same shape, ${given(large)} wide.`,
      ],
    );
    const original = clean(a * b);
    return {
      story: told.story,
      question: para`What is the ${asked("area")} of the enlargement?`,
      quantities: told.quantities,
      asked: area,
      equations: [factorEquation, equation("area of the enlargement = old width × old height × length factor²", ["area", "a", "b", "k"], (v) => v.area - v.a * v.b * v.k * v.k)],
      relations: relations(
        "new area = old area × (length factor)²",
        ["new area = old area × length factor", "Both the width and the height grow, so the area grows by the factor twice."],
        ["new area = new width × old height", "That stretches the photo one way only; the enlargement grows in both directions."],
      ),
      steps: [factorStep, step("The old area grows by the factor squared.", `${shown(a)} × ${shown(b)} × ${shown(k)}^2`, area.value, "cm2", "area")],
      ...common,
      hints: ["What is the length factor, found from the widths?", "Find the old area, then think how much an area grows when both sides grow by that factor."],
      mistakes: sensibleMistakes(area.value, [
        mistake(clean(original * k), "That multiplies the area by the length factor only. Area grows by the factor squared.", 1),
        mistake(clean(bigWidth * b), "That scales the width but leaves the height alone. The whole shape grows.", 1),
        mistake(original, "That is the area of the original photo. The question asks about the enlargement.", 1),
        mistake(clean(original * k ** 3), "That cubes the factor, which is for volume. Paper grows in two directions only.", 1),
      ]),
      keyWords: ["enlargement"],
      answer: exact(area.value, "cm2"),
      scene: { groups: [], props: propOf("picture-frame", quantityText(small)), caption: `${shown(a)} by ${shown(b)} cm, enlarged`, people: c.people },
      diagram: {
        kind: "similar",
        scene: "photo",
        aspect: a / b,
        small: { base: { label: marked("cm")(a), ref: "a" }, height: { label: marked("cm")(b), ref: "b" } },
        large: { base: { label: marked("cm")(bigWidth), ref: "W" } },
        factor: { label: "area: ?", ref: "area" },
      },
    };
  }

  const paintSmall = ctx.rng.pick([150, 200, 250, 300, 400, 500]);
  const paint = quantity("p", "paint for the small sign", paintSmall, "ml");
  const total = quantity("total", "paint for the big sign", clean(paintSmall * kSquared), "ml", frame === "mural" ? "between" : "asked");
  const extra = quantity("more", "extra paint for the big sign", clean(paintSmall * (kSquared - 1)), "ml", "asked");
  const target = frame === "mural" ? extra : total;
  const told = withAside(
    ctx,
    frame === "mural" ? [small, paint, large, length, total, extra] : [small, paint, large, length, total],
    [
      para`${c.local.name}, ${c.local.role}, paints a square sign ${given(small)} wide ${at}, and it takes ${given(paint)} of paint to cover it.`,
      para`The same design is to be painted ${key("in the same shape")}, but larger, on a square sign ${given(large)} wide.`,
    ],
  );
  const mistakes =
    frame === "mural"
      ? [
          mistake(total.value, "That is all the paint the big sign needs. The question asks how much more than the small one used.", 1),
          mistake(clean(paintSmall * (k - 1)), "That uses the length factor. Area grows by the factor squared, so the paint does too.", 1),
          mistake(clean(paintSmall * k), "That scales the paint by the length factor and forgets the paint already used.", 1),
        ]
      : [
          mistake(clean(paintSmall * k), "That scales the paint by the length factor. Paint covers area, which grows by the factor squared.", 1),
          mistake(clean(paintSmall * k ** 3), "That cubes the factor, which is for volume. A flat sign grows in two directions.", 1),
          mistake(clean(paintSmall * k * 2), "That doubles the factor. Area needs the factor multiplied by itself.", 1),
          ...(kSquared <= SMALL_ENOUGH_TO_INVERT ? [mistake(clean(paintSmall / kSquared), "That is upside down: the bigger sign needs more paint, not less.", 1)] : []),
        ];
  return {
    story: told.story,
    question: frame === "mural" ? para`How much ${asked("more paint")} does the big sign need than the small one?` : para`How much ${asked("paint")} does the big sign need?`,
    quantities: told.quantities,
    asked: target,
    equations: [
      factorEquation,
      equation("paint for the big sign = paint for the small sign × length factor²", ["total", "p", "k"], (v) => v.total - v.p * v.k * v.k),
      ...(frame === "mural" ? [equation("extra paint = big sign's paint − small sign's paint", ["more", "total", "p"], (v) => v.more - (v.total - v.p))] : []),
    ],
    relations: relations(
      frame === "mural" ? "extra paint = old paint × (length factor² − 1)" : "new paint = old paint × (length factor)²",
      ["new paint = old paint × length factor", "Paint covers area, and area grows in two directions at once."],
      ["new paint = old paint + length factor", "A factor multiplies; adding it makes no sense of the units."],
    ),
    steps: [
      factorStep,
      frame === "mural"
        ? step("Paint grows with the area: the factor squared. Take away the paint the small sign used.", `${shown(paintSmall)} × (${shown(k)}^2 − 1)`, extra.value, "ml", "more")
        : step("Paint covers area, so it grows by the factor squared.", `${shown(paintSmall)} × ${shown(k)}^2`, total.value, "ml", "total"),
    ],
    ...common,
    hints: ["How many times wider is the big sign?", "Paint covers area. How much does the area of a square grow when each side grows by that factor?"],
    mistakes: sensibleMistakes(target.value, mistakes),
    keyWords: ["in the same shape"],
    answer: exact(target.value, "ml"),
    scene: { groups: [], props: propOf(frame === "mural" ? "paint-pots" : "banner", quantityText(paint)), caption: `${shown(a)} m sign, then ${shown(bigWidth)} m`, people: c.people },
    diagram: {
      kind: "similar",
      scene: "sign",
      aspect: 1,
      small: { base: { label: marked("m")(a), ref: "a" }, height: { label: marked("m")(a), ref: "a" } },
      large: { base: { label: marked("m")(bigWidth), ref: "W" }, height: { label: marked("m")(bigWidth), ref: "W" } },
      factor: frame === "mural" ? { label: "extra paint = ?", ref: "more" } : { label: `paint: ${marked("ml")(paintSmall)} → ?`, ref: "p" },
    },
  };
}

export const SIMILAR_SHAPES: Generator[] = [shadows, mapScale, enlargement];
