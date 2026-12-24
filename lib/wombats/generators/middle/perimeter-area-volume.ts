import { asked, between, castFor, equation, given, key, mistake, para, quantity, quantityText, relations, step, type Cast } from "../../author";
import { clean } from "../../numbers";
import type { Draft, Generator, MakeContext, Prop, PropKind, Quantity, Run, Tolerance } from "../../types";
import { unitInfo, type UnitId } from "../../units";
import { article } from "../../words";
import { worldOf, type World } from "../../worlds";
import { sensibleMistakes } from "./sensible-mistakes";

/*
 * Perimeter, area and volume: fences and frames, carpets and tiles, paint,
 * L-shaped patios, sails, round tables, fish tanks and crates. Several
 * stories carry a fact the answer does not need (a ceiling height when only
 * the floor is asked, a notch that never changes the way round), and tiles,
 * tins, litres and boxes take two or three linked steps.
 */

const TOPIC = "perimeter-area-volume";

/** The value the book shows for pi, so every answer is exact and the checker can solve it. */
const PI = 3.14;

type Units = { len: UnitId; area: UnitId };

/** Metric or imperial lengths and areas, following the player's setting. */
const unitsFor = (ctx: MakeContext): Units => (ctx.units === "imperial" ? { len: "ft", area: "ft2" } : { len: "m", area: "m2" });

type Kit = { ctx: MakeContext; c: Cast; w: World; u: Units };

const kitFor = (ctx: MakeContext, opts?: { smallThing?: boolean }): Kit => ({ ctx, c: castFor(ctx, opts), w: worldOf(ctx.world), u: unitsFor(ctx) });

const unitWord = (id: UnitId) => unitInfo(id).many;

/** A prop for the picture, labelled with a measurement the story gives. */
const prop = (kind: PropKind, given: Quantity): Prop[] => [{ kind, label: quantityText(given) }];

type Parts = Omit<Draft, "answer" | "scene"> & { scene: Draft["scene"]; tolerance?: Tolerance; places?: number };

const EXACT: Tolerance = { kind: "exact" };
const NEAREST_PERCENT: Tolerance = { kind: "relative", share: 0.01 };

/** The answer is the asked quantity itself; the engine offers the unit choices. */
function finish({ tolerance = EXACT, places, ...rest }: Parts): Draft {
  const { value, unit } = rest.asked;
  const whole = Number.isInteger(value);
  return { ...rest, mistakes: sensibleMistakes(value, rest.mistakes, whole ? 0 : places), answer: { kind: "number", value, unit, form: whole ? "whole" : "decimal", tolerance, units: [], ...(places === undefined ? {} : { places }) } };
}

/* ---------- Rectangles: the way round, the space inside ---------- */

type RectangleFrame = "fence" | "frame" | "carpet" | "tiles" | "paint";

const rectangle: Generator = {
  id: "middle.pav.rectangle",
  level: "middle",
  topic: TOPIC,
  title: "Round and inside",
  frames: ["fence", "frame", "carpet", "tiles", "paint"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as RectangleFrame) {
      case "fence":
        return paddockFence(kit);
      case "frame":
        return pictureFrame(kit);
      case "carpet":
        return carpetRoom(kit);
      case "tiles":
        return floorTiles(kit);
      default:
        return paintTins(kit);
    }
  },
};

/** Perimeter wrong turns every rectangle story shares. */
function perimeterMistakes(l: number, wd: number, perimeter: number, atStep = 0) {
  return sensibleMistakes(perimeter, [
    mistake(l * wd, "That's the area, the space inside. The fence goes round the edge, so add up all four sides.", atStep),
    mistake(l + wd, "That's only two of the four sides. A rectangle has two lengths and two widths: double it.", atStep),
    mistake(2 * l + wd, "That counts one width too few. Both widths and both lengths are part of the way round.", atStep),
  ]);
}

function paddockFence({ ctx, c, w, u }: Kit): Draft {
  const long = between(ctx.rng, 14, 60);
  const wide = between(ctx.rng, 8, Math.min(40, long - 2));
  const sheep = between(ctx.rng, 6, 40);
  const length = quantity("length", "length of the paddock", long, u.len);
  const width = quantity("width", "width of the paddock", wide, u.len);
  const flock = quantity("flock", "sheep in the flock", sheep, "item", "distractor");
  const perimeter = quantity("perimeter", "fence all the way round", 2 * (long + wide), u.len, "asked");
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, is fencing a rectangular paddock next to ${w.places[0]}.`,
      para`The paddock is ${given(length)} long and ${given(width)} wide, and ${given(flock, `${sheep} sheep`)} are waiting to move in.`,
      para`The fence ${key("goes all the way round")} the edge, with no gaps.`,
    ],
    question: para`How many ${unitWord(u.len)} of ${asked("fence")} does ${c.local.name} need?`,
    quantities: [length, width, flock, perimeter],
    asked: perimeter,
    equations: [equation("perimeter = 2 × (length + width)", ["perimeter", "length", "width"], (v) => v.perimeter - 2 * (v.length + v.width))],
    relations: relations("fence = 2 × (length + width)", ["fence = length × width", "That's the area inside, not the length of the edge."], ["fence = length + width", "That covers two sides only."]),
    steps: [step(`Two lengths and two widths: ${long} + ${wide}, doubled.`, `2 × (${long} + ${wide})`, perimeter.value, u.len, "perimeter")],
    idea: "The way round a rectangle is its perimeter: two lengths and two widths.",
    hints: ["Picture walking along the fence once round. Which sides do you pass?", "A rectangle's opposite sides are equal. How many sides is that altogether?", "Does the number of sheep change the length of the fence?"],
    mistakes: perimeterMistakes(long, wide, perimeter.value),
    keyWords: ["goes all the way round", "fence"],
    scene: { groups: [], props: prop("paddock-fence", length), caption: `A ${long} by ${wide} paddock, ${sheep} sheep on the waiting list`, people: c.people },
    diagram: {
      kind: "rectangle",
      width: long,
      height: wide,
      unit: u.len,
      labels: { width: quantityText(length), height: quantityText(width), inside: "paddock" },
      refs: { width: "length", height: "width" },
    },
  });
}

function pictureFrame({ ctx, c, w }: Kit): Draft {
  const wide = between(ctx.rng, 4, 12) * 5;
  const high = between(ctx.rng, 3, 10) * 5;
  const centsPerMetre = between(ctx.rng, 3, 12) * 50;
  const priceUnit = ctx.currency === "pound" ? "penny" : "cent";
  const painting = quantity("painting", "width of the picture", wide, "cm");
  const tall = quantity("tall", "height of the picture", high, "cm");
  const price = quantity("price", "price of wood per metre", centsPerMetre, priceUnit, "distractor");
  const wood = quantity("wood", "wood for the frame", 2 * (wide + high), "cm", "asked");
  return finish({
    story: [
      para`${c.friend.run} painted a portrait of ${c.friend.their} pet ${c.thing.name} for ${w.places[1]}, and it needs a frame.`,
      para`The picture is ${given(painting)} wide and ${given(tall)} high. The wood costs ${given(price)} a metre.`,
      para`The frame is made from four strips that ${key("run along every edge")} of the picture.`,
    ],
    question: para`What length of ${asked("wood")} does the frame need, in centimetres?`,
    quantities: [painting, tall, price, wood],
    asked: wood,
    equations: [equation("wood = 2 × (width + height)", ["wood", "painting", "tall"], (v) => v.wood - 2 * (v.painting + v.tall))],
    relations: relations("wood = 2 × (width + height)", ["wood = width × height", "That's the area of the picture, not the length of the edge."], ["wood = width + height", "That's half of the way round."]),
    steps: [step(`Add the width and height, then double: two of each.`, `2 × (${wide} + ${high})`, wood.value, "cm", "wood")],
    idea: "A frame runs along the whole edge, so its length is the perimeter.",
    hints: ["How many strips does a frame have, and how long is each one?", "Does the price of the wood matter for how long the frame is?"],
    mistakes: perimeterMistakes(wide, high, wood.value),
    keyWords: ["every edge", "frame"],
    scene: { groups: [], props: prop("picture-frame", painting), caption: `A ${wide} by ${high} cm portrait of ${article(c.thing.name)}`, people: c.people },
    diagram: { kind: "rectangle", width: wide, height: high, unit: "cm", labels: { width: quantityText(painting), height: quantityText(tall), inside: "picture" }, refs: { width: "painting", height: "tall" } },
  });
}

function carpetRoom({ ctx, c, w, u }: Kit): Draft {
  const long = between(ctx.rng, 4, 12);
  const wide = between(ctx.rng, 3, Math.min(9, long - 1));
  const ceiling = ctx.units === "imperial" ? between(ctx.rng, 8, 10) : (between(ctx.rng, 22, 30) / 10);
  const length = quantity("length", "length of the room", long, u.len);
  const width = quantity("width", "width of the room", wide, u.len);
  const high = quantity("ceiling", "height of the ceiling", ceiling, u.len, "distractor");
  const area = quantity("area", "floor to carpet", long * wide, u.area, "asked");
  return finish({
    story: [
      para`The rehearsal room near ${w.places[2]} has a rectangular floor ${given(length)} long and ${given(width)} wide.`,
      para`Its ceiling is ${given(high)} high. ${c.friend.run} is ordering a carpet to cover the ${key("whole floor")}, edge to edge.`,
    ],
    question: para`What ${asked("area")} of carpet is needed?`,
    quantities: [length, width, high, area],
    asked: area,
    equations: [equation("area = length × width", ["area", "length", "width"], (v) => v.area - v.length * v.width)],
    relations: relations("area = length × width", ["area = 2 × (length + width)", "That's the way round the edge. A carpet covers the inside."], ["area = length × width × height", "The ceiling isn't part of the floor."]),
    steps: [step(`The floor is ${long} by ${wide}, so multiply.`, `${long} × ${wide}`, area.value, u.area, "area")],
    idea: "Covering a flat surface is area: length times width.",
    hints: ["Which surface does the carpet cover: the floor, the walls or the ceiling?", "Square units count the little squares that fit inside. How many fit in one row, and how many rows?"],
    mistakes: sensibleMistakes(area.value, [
      mistake(2 * (long + wide), "That's the perimeter, the way round. The carpet covers the inside, so multiply the two sides.", 0),
      mistake(long * wide * ceiling, "That multiplies in the ceiling height, which is a volume. Carpet only covers the floor.", 0),
      mistake(long + wide, "That adds the sides. Area needs them multiplied.", 0),
    ]),
    keyWords: ["whole floor", "cover"],
    scene: { groups: [], props: prop("carpet", length), caption: `A ${long} by ${wide} floor with a very tall ceiling`, people: c.people },
    diagram: { kind: "rectangle", width: long, height: wide, unit: u.len, labels: { width: quantityText(length), height: quantityText(width), inside: "floor" }, refs: { width: "length", height: "width", inside: "area" } },
  });
}

/** Tile sides that cut a room into whole tiles, in centimetres. */
const TILE_SIDES = [20, 30, 40, 50];

function floorTiles({ ctx, c, w }: Kit): Draft {
  const side = ctx.rng.pick(TILE_SIDES);
  const along = between(ctx.rng, 6, 16);
  const across = between(ctx.rng, 4, Math.min(12, along - 1));
  const long = clean((along * side) / 100);
  const wide = clean((across * side) / 100);
  const tileArea = clean((side * side) / 10000);
  const length = quantity("length", "length of the floor", long, "m");
  const width = quantity("width", "width of the floor", wide, "m");
  const tile = quantity("tile", "side of one tile", side, "cm");
  const floor = quantity("floor", "area of the floor", clean(long * wide), "m2", "between");
  const one = quantity("one", "area of one tile", tileArea, "m2", "between");
  const count = quantity("count", "tiles needed", along * across, "item", "asked");
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, is tiling the floor of the ${c.thing.name} washroom ${w.at}. It measures ${given(length)} by ${given(width)}.`,
      para`Each tile is a square with sides of ${given(tile)}, and they fit the floor ${key("exactly")}, with none to cut.`,
    ],
    question: para`How many ${asked("tiles")} are needed?`,
    quantities: [length, width, tile, floor, one, count],
    asked: count,
    equations: [
      equation("floor = length × width", ["floor", "length", "width"], (v) => v.floor - v.length * v.width),
      equation("one tile = side × side, in m²", ["one", "tile"], (v) => v.one - (v.tile / 100) ** 2),
      equation("tiles = floor ÷ one tile", ["count", "floor", "one"], (v) => v.count * v.one - v.floor),
    ],
    relations: relations("tiles = area of floor ÷ area of one tile", ["tiles = area of floor ÷ side of a tile", "A side is a length; the floor's area needs a tile's area."], ["tiles = perimeter of floor ÷ side of a tile", "That would line tiles up round the edge only."]),
    steps: [
      step(`The floor is ${long} m by ${wide} m.`, `${long} × ${wide}`, floor.value, "m2", "floor"),
      step(`A tile with a ${side} cm side is ${side / 100} m, so its area is ${side / 100} × ${side / 100}.`, `${side / 100} × ${side / 100}`, tileArea, "m2", "one"),
      step(`Fit the tiles into the floor: ${floor.value} ÷ ${tileArea}.`, `${floor.value} ÷ ${tileArea}`, count.value, "item", "count"),
    ],
    idea: "To cover an area with tiles, divide the area to cover by the area of one tile. Keep every length in the same unit first.",
    hints: ["Two areas are involved: the floor's and one tile's. Which one is bigger?", "The floor is in metres and the tile is in centimetres. Change one so both match.", "How many tiles fit along one side? Then how many rows?"],
    mistakes: sensibleMistakes(count.value, [
      mistake(floor.value, "That's the area of the floor in square metres. Now see how many tiles fit into it.", 0),
      mistake(clean(floor.value / (side / 100)), "That divides by the tile's side instead of its area. Square the side first.", 2),
      mistake(clean(floor.value / side ** 2), "The floor is in metres and the tile in centimetres. Convert one of them before dividing.", 2),
    ]),
    keyWords: ["exactly", "each tile"],
    scene: { groups: [], props: prop("tiled-floor", tile), caption: `A ${long} by ${wide} m floor and ${side} cm tiles`, people: c.people },
    diagram: { kind: "rectangle", width: long, height: wide, unit: "m", labels: { width: quantityText(length), height: quantityText(width), inside: `${side} cm tiles` }, refs: { width: "length", height: "width" } },
  });
}

/** A wall whose area is a whole number of tins' worth, found by trying coverages and tin counts. */
function paintedWall(ctx: MakeContext) {
  for (let tries = 0; tries < 60; tries++) {
    const coverage = ctx.rng.pick([6, 8, 10, 12, 15]);
    const tins = between(ctx.rng, 2, 8);
    const area = coverage * tins;
    const heights = [2, 3, 4].filter((h) => area % h === 0 && area / h >= 3 && area / h <= 15);
    if (heights.length) {
      const height = ctx.rng.pick(heights);
      return { coverage, tins, height, length: area / height };
    }
  }
  return { coverage: 12, tins: 3, height: 3, length: 12 };
}

function paintTins({ ctx, c, w }: Kit): Draft {
  const { coverage, tins, height, length: long } = paintedWall(ctx);
  const roller = between(ctx.rng, 20, 30);
  const length = quantity("length", "length of the wall", long, "m");
  const tall = quantity("tall", "height of the wall", height, "m");
  const cover = quantity("cover", "area one tin covers", coverage, "m2");
  const roll = quantity("roller", "width of the roller", roller, "cm", "distractor");
  const wall = quantity("wall", "area of the wall", long * height, "m2", "between");
  const tinCount = quantity("tins", "tins of paint", tins, "item", "asked");
  return finish({
    story: [
      para`${c.friend.run} is painting a plain wall ${w.at} bright orange, in honour of ${article(c.thing.name)}. The wall is ${given(length)} long and ${given(tall)} high.`,
      para`${c.friend.They} ${c.friend.does("use")} a ${given(roll)} roller, and each tin of paint covers ${given(cover)}.`,
    ],
    question: para`How many ${asked("tins")} will ${c.friend.they} need, if the wall takes exactly a whole number of full tins?`,
    quantities: [length, tall, cover, roll, wall, tinCount],
    asked: tinCount,
    equations: [
      equation("wall = length × height", ["wall", "length", "tall"], (v) => v.wall - v.length * v.tall),
      equation("tins = wall ÷ one tin's cover", ["tins", "wall", "cover"], (v) => v.tins * v.cover - v.wall),
    ],
    relations: relations("tins = area of wall ÷ area one tin covers", ["tins = length of wall ÷ area one tin covers", "A length and an area can't be divided to count tins. Find the wall's area first."], ["tins = area of wall × area one tin covers", "More cover per tin means fewer tins, not more."]),
    steps: [
      step(`The wall is ${long} m by ${height} m.`, `${long} × ${height}`, wall.value, "m2", "wall"),
      step(`Each tin covers ${coverage} m², so divide.`, `${wall.value} ÷ ${coverage}`, tins, "item", "tins"),
    ],
    idea: "Find the area to paint, then see how many tins' worth of cover it is.",
    hints: ["What area does the paint have to cover?", "How many square metres does one tin cover? How many of those fit in the wall?", "The roller width only changes how quickly the wall is painted."],
    mistakes: sensibleMistakes(tins, [
      mistake(wall.value, "That's the wall's area, not the number of tins. Divide it by what one tin covers.", 1),
      mistake(clean(wall.value * coverage), "That multiplies by the cover. A tin that covers more means fewer tins: divide.", 1),
      mistake(clean(2 * (long + height) / coverage), "That uses the way round the wall. Paint covers the surface, so use its area.", 0),
    ]),
    keyWords: ["covers", "tin"],
    scene: { groups: [], props: [...prop("wall-paint", length), ...prop("paint-pots", cover)], caption: `A ${long} by ${height} m wall, ${tins} tins of orange`, people: c.people },
    diagram: { kind: "rectangle", width: long, height, unit: "m", labels: { width: quantityText(length), height: quantityText(tall), inside: "wall" }, refs: { width: "length", height: "tall", inside: "wall" } },
  });
}

/* ---------- The missing side ---------- */

type MissingFrame = "lawn" | "banner" | "run" | "mat";

const missingSide: Generator = {
  id: "middle.pav.missing-side",
  level: "middle",
  topic: TOPIC,
  title: "The missing side",
  frames: ["lawn", "banner", "run", "mat"],
  frameWorlds: { mat: ["music-hall"] },
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as MissingFrame) {
      case "lawn":
        return sideFromArea(kit, "lawn");
      case "banner":
        return sideFromArea(kit, "banner");
      case "run":
        return sideFromPerimeter(kit, { place: "run for the hens", unit: kit.u.len });
      default:
        return sideFromPerimeter(kit, { place: "mat for the stage", unit: "cm" });
    }
  },
};

function sideFromArea({ ctx, c, w, u }: Kit, kind: "lawn" | "banner"): Draft {
  const known = between(ctx.rng, 4, 16);
  const other = between(ctx.rng, 3, 14);
  const isBanner = kind === "banner";
  const subject = isBanner ? "banner" : "lawn";
  const area = quantity("area", `area of the ${subject}`, known * other, u.area);
  const side = quantity("side", isBanner ? "width of the banner" : "length of the lawn", known, u.len);
  const hidden = quantity("hidden", isBanner ? "length of the banner" : "width of the lawn", other, u.len, "asked");
  const gnome = quantity("gnome", "mass of the garden gnome", between(ctx.rng, 2, 9), "kg", "distractor");
  const story = isBanner
    ? [
        para`${c.friend.run} is sewing a rectangular banner for ${w.places[0]}. The cloth has an area of ${given(area)}, and ${c.friend.their} pattern makes it ${given(side)} wide.`,
        para`${c.friend.They} ${c.friend.does("want")} to know how long to cut it.`,
      ]
    : [
        para`${c.local.name}, ${c.local.role}, has a rectangular lawn with an area of ${given(area)}.`,
        para`It is ${given(side)} long, and a garden gnome that weighs ${given(gnome)} guards one corner of it.`,
      ];
  return finish({
    story,
    question: isBanner ? para`How ${asked("long")} should ${c.friend.they} cut the banner?` : para`How ${asked("wide")} is the lawn?`,
    quantities: isBanner ? [area, side, hidden] : [area, side, gnome, hidden],
    asked: hidden,
    equations: [equation("area = side × other side", ["area", "side", "hidden"], (v) => v.area - v.side * v.hidden)],
    relations: relations("other side = area ÷ the side you know", ["other side = area − the side you know", "Area comes from multiplying the sides, so undo it by dividing."], ["other side = area × the side you know", "That would make the area bigger, not find a side."]),
    steps: [step("Area = side × side, so divide the area by the side you know.", `${area.value} ÷ ${known}`, other, u.len, "hidden")],
    idea: "Area is one side times the other, so the missing side is the area divided by the side you know.",
    hints: ["Write the rectangle's area as a multiplication with the unknown side in it.", "What do you do to undo a multiplication?"],
    mistakes: sensibleMistakes(other, [
      mistake(known * other - known, "That subtracts the side from the area. Undo a multiplication by dividing.", 0),
      mistake(clean((known * other) / 2 / known), "That halves the area first, as if it were a triangle. This is a rectangle.", 0),
      mistake(known * known * other, "That multiplies instead of dividing. The area is already the product of the two sides.", 0),
    ]),
    keyWords: ["area"],
    scene: { groups: [], props: prop(isBanner ? "banner" : "garden-bed", area), caption: `A ${subject} of ${area.value} ${unitInfo(u.area).symbol}`, people: c.people },
    diagram: { kind: "rectangle", width: known, height: other, unit: u.len, labels: { width: quantityText(side), height: "?", inside: quantityText(area) }, refs: { width: "side", height: "hidden", inside: "area" } },
  });
}

type PerimeterSide = { place: string; unit: UnitId };

function sideFromPerimeter({ ctx, c, w }: Kit, { place, unit }: PerimeterSide): Draft {
  const small = unit === "cm";
  const long = small ? between(ctx.rng, 6, 16) * 10 : between(ctx.rng, 8, 30);
  const wide = small ? between(ctx.rng, 3, 5) * 10 : between(ctx.rng, 4, long - 2);
  const around = quantity("around", small ? "edge of the mat all the way round" : "fence all the way round", 2 * (long + wide), unit);
  const widths = quantity("widths", "both widths together", 2 * wide, unit, "between");
  const length = quantity("length", "length", long, unit);
  const width = quantity("width", "width", wide, unit, "asked");
  const chickens = between(ctx.rng, 4, 20);
  const hens = quantity("hens", "hens", chickens, "item", "distractor");
  const story = small
    ? [
        para`A rectangular ${place} at ${w.places[1]} has a ribbon sewn all the way ${key("round its edge")}. The ribbon is ${given(around)} long, and the mat is ${given(length)} from end to end.`,
        para`${c.local.name}, ${c.local.role}, wonders how wide it is.`,
      ]
    : [
        para`${c.friend.run} has ${given(around)} of fence to build a rectangular ${place}, and it goes ${key("all the way round")}.`,
        para`The run will be ${given(length)} long, and ${given(hens, `${chickens} hens`)} will live in it.`,
      ];
  return finish({
    story,
    question: para`How ${asked("wide")} is the ${small ? "mat" : "run"}?`,
    quantities: [around, length, widths, width, ...(small ? [] : [hens])],
    asked: width,
    equations: [
      equation("round = 2 × length + both widths", ["around", "length", "widths"], (v) => v.around - 2 * v.length - v.widths),
      equation("both widths = 2 × width", ["widths", "width"], (v) => v.widths - 2 * v.width),
    ],
    relations: relations("2 × (length + width) = distance round", ["length × width = distance round", "That's the area. The distance round comes from adding the sides."], ["length + width = distance round", "That forgets that each side appears twice."]),
    steps: [
      step(`The two lengths take ${2 * long}, so what is left is the two widths.`, `${around.value} − 2 × ${long}`, around.value - 2 * long, unit, "widths"),
      step(`Share the rest between two widths.`, `${around.value - 2 * long} ÷ 2`, wide, unit, "width"),
    ],
    idea: "The way round is two lengths and two widths. Take the lengths away, and the rest is two equal widths.",
    hints: ["How many lengths and how many widths make the way round?", "Take away the two lengths. What is left for the widths?", "That left-over bit is two widths. What is one?"],
    mistakes: sensibleMistakes(wide, [
      mistake(around.value - 2 * long, "That's both widths together. Split it between the two sides.", 1),
      mistake(around.value - long, "That takes away only one length. There are two of them, and then two widths to share.", 0),
      mistake(clean(around.value / 2 - 2 * long), "Half the way round is length plus width, so take away one length, not two.", 0),
      mistake(clean(around.value / long), "That divides by the length, as if the perimeter were a product.", 0),
    ]),
    keyWords: ["all the way round", "round its edge"],
    scene: { groups: [], props: prop(small ? "mat" : "paddock-fence", around), caption: `${around.value} ${unitInfo(unit).symbol} all the way round, ${long} ${unitInfo(unit).symbol} long`, people: c.people },
    diagram: { kind: "rectangle", width: long, height: wide, unit, labels: { width: quantityText(length), height: "?", inside: `${quantityText(around)} round` }, refs: { width: "length", height: "width" } },
  });
}

/* ---------- L-shapes: a rectangle with a corner cut away ---------- */

type LFrame = "patio" | "fence" | "floor" | "track";

const L_PROPS: Record<LFrame, PropKind> = { patio: "patio", fence: "paddock-fence", floor: "room-floor", track: "running-track" };

const lShape: Generator = {
  id: "middle.pav.l-shape",
  level: "middle",
  topic: TOPIC,
  title: "An L-shaped plot",
  frames: ["patio", "fence", "floor", "track"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const { u } = kit;
    const outerLong = between(ctx.rng, 8, 20);
    const outerWide = between(ctx.rng, 6, Math.min(14, outerLong - 1));
    const notchLong = between(ctx.rng, 2, outerLong - 3);
    const notchWide = between(ctx.rng, 2, outerWide - 3);
    const dims = {
      outerLong: quantity("outerLong", "full length", outerLong, u.len),
      outerWide: quantity("outerWide", "full width", outerWide, u.len),
      notchLong: quantity("notchLong", "length of the missing corner", notchLong, u.len),
      notchWide: quantity("notchWide", "width of the missing corner", notchWide, u.len),
    };
    const wayRound = (frame as LFrame) === "fence" || (frame as LFrame) === "track";
    return wayRound ? lShapeWayRound(kit, frame as LFrame, dims) : lShapeInside(kit, frame as LFrame, dims);
  },
};

type LDims = Record<"outerLong" | "outerWide" | "notchLong" | "notchWide", Quantity>;

function lShapeDiagram(u: Units, d: LDims, inside?: string): Draft["diagram"] {
  return {
    kind: "l-shape",
    width: d.outerLong.value,
    height: d.outerWide.value,
    cutWidth: d.notchLong.value,
    cutHeight: d.notchWide.value,
    unit: u.len,
    labels: {
      width: quantityText(d.outerLong),
      height: quantityText(d.outerWide),
      cutWidth: quantityText(d.notchLong),
      cutHeight: quantityText(d.notchWide),
      ...(inside ? { inside } : {}),
    },
    refs: { width: "outerLong", height: "outerWide", ...(inside ? { inside: "area" } : {}) },
  };
}

function lShapeInside({ c, w, u }: Kit, frame: LFrame, d: LDims): Draft {
  const whole = quantity("whole", "area of the full rectangle", d.outerLong.value * d.outerWide.value, u.area, "between");
  const cut = quantity("cut", "area of the missing corner", d.notchLong.value * d.notchWide.value, u.area, "between");
  const area = quantity("area", frame === "patio" ? "area of the patio" : "area of the floor", whole.value - cut.value, u.area, "asked");
  const intro =
    frame === "patio"
      ? para`${c.local.name}, ${c.local.role}, is laying an L-shaped patio by ${w.places[3]}. It began as a rectangle ${given(d.outerLong)} by ${given(d.outerWide)}.`
      : para`The ${c.thing.name} workshop floor is L-shaped, because a stubborn pillar got in the way. It began as a rectangle ${given(d.outerLong)} by ${given(d.outerWide)}.`;
  return finish({
    story: [intro, para`A corner measuring ${given(d.notchLong)} by ${given(d.notchWide)} ${key("is cut away")} to make the L, and the rest has to be covered with ${frame === "patio" ? "paving slabs" : "lino"}.`],
    question: para`What ${asked("area")} has to be covered?`,
    quantities: [d.outerLong, d.outerWide, d.notchLong, d.notchWide, whole, cut, area],
    asked: area,
    equations: [
      equation("full rectangle = length × width", ["whole", "outerLong", "outerWide"], (v) => v.whole - v.outerLong * v.outerWide),
      equation("missing corner = length × width", ["cut", "notchLong", "notchWide"], (v) => v.cut - v.notchLong * v.notchWide),
      equation("area = full rectangle − missing corner", ["area", "whole", "cut"], (v) => v.area - (v.whole - v.cut)),
    ],
    relations: relations("area = whole rectangle − missing corner", ["area = whole rectangle + missing corner", "The corner has been cut away, so take it off."], ["area = 2 × (whole length + whole width)", "That's the way round, not the space inside."]),
    steps: [
      step("The full rectangle, before the corner is cut.", `${d.outerLong.value} × ${d.outerWide.value}`, whole.value, u.area, "whole"),
      step("The corner that is missing.", `${d.notchLong.value} × ${d.notchWide.value}`, cut.value, u.area, "cut"),
      step("Take the missing corner from the full rectangle.", `${whole.value} − ${cut.value}`, area.value, u.area, "area"),
    ],
    idea: "An L-shape is a big rectangle with a smaller one taken out. Find both areas and subtract.",
    hints: ["Picture the whole rectangle first, as if nothing were cut away.", "How big is the piece that is missing?", "Could you instead split the L into two rectangles and add them?"],
    mistakes: sensibleMistakes(area.value, [
      mistake(whole.value + cut.value, "That adds the missing corner. It was cut away, so subtract it.", 2),
      mistake(whole.value, "That's the full rectangle. Don't forget to take the missing corner off.", 2),
      mistake(cut.value, "That's only the missing corner, the piece that isn't there.", 1),
    ]),
    keyWords: ["cut away", "L-shaped"],
    scene: { groups: [], props: prop(L_PROPS[frame], d.outerLong), caption: `An L cut from a ${d.outerLong.value} by ${d.outerWide.value} rectangle`, people: c.people },
    diagram: lShapeDiagram(u, d, "?"),
  });
}

function lShapeWayRound({ c, w, u }: Kit, frame: LFrame, d: LDims): Draft {
  const wayRound = quantity("wayRound", frame === "fence" ? "fence all the way round" : "length of the track", 2 * (d.outerLong.value + d.outerWide.value), u.len, "asked");
  const distractors = { ...d.notchLong, role: "distractor" as const };
  const notchWide = { ...d.notchWide, role: "distractor" as const };
  const intro =
    frame === "fence"
      ? para`${c.friend.run}'s garden is L-shaped, near ${w.places[2]}. It began as a rectangle ${given(d.outerLong)} by ${given(d.outerWide)}.`
      : para`A running track for a very patient ${c.thing.name} is laid round an L-shaped yard. The yard began as a rectangle ${given(d.outerLong)} by ${given(d.outerWide)}.`;
  return finish({
    story: [intro, para`Then a corner measuring ${given(distractors)} by ${given(notchWide)} ${key("was cut away")}, and all the corners are right angles.`],
    question: frame === "fence" ? para`How much ${asked("fence")} goes ${key("all the way round")} the L?` : para`How long is the ${asked("track")}, once ${key("round")} the edge of the L?`,
    quantities: [d.outerLong, d.outerWide, distractors, notchWide, wayRound],
    asked: wayRound,
    equations: [equation("way round = 2 × (full length + full width)", ["wayRound", "outerLong", "outerWide"], (v) => v.wayRound - 2 * (v.outerLong + v.outerWide))],
    relations: relations("way round = 2 × (full length + full width)", ["way round = area of the L", "Area is the space inside, not the distance round."], ["way round = 2 × (full length + full width) − the corner's sides", "Cutting a right-angled corner doesn't shorten the way round."]),
    steps: [step("Slide the cut sides out to the edges: the way round is the same as for the full rectangle.", `2 × (${d.outerLong.value} + ${d.outerWide.value})`, wayRound.value, u.len, "wayRound")],
    idea: "Cutting a right-angled corner out of a rectangle leaves the way round unchanged: the two new sides add up to the two they replaced.",
    hints: ["Draw the L. The notch takes away one length and one width of the full rectangle. What does it put back?", "Do the cut sides add up to more or less than the edge they replaced?"],
    mistakes: sensibleMistakes(wayRound.value, [
      mistake(wayRound.value - 2 * (d.notchLong.value + d.notchWide.value), "That takes the corner's sides away without adding the new edges it creates. The way round stays the same.", 0),
      mistake(d.outerLong.value * d.outerWide.value - d.notchLong.value * d.notchWide.value, "That's the area of the L. The way round needs the lengths of the edges.", 0),
      mistake(wayRound.value + 2 * (d.notchLong.value + d.notchWide.value), "That adds the corner's sides twice. Slide them out to the edges and they are already counted.", 0),
    ]),
    keyWords: ["all the way round", "cut away"],
    scene: { groups: [], props: prop(L_PROPS[frame], d.outerLong), caption: `An L cut from a ${d.outerLong.value} by ${d.outerWide.value} rectangle`, people: c.people },
    diagram: lShapeDiagram(u, d),
  });
}

/* ---------- Right-angled triangles: half a rectangle ---------- */

/** Right triangles whose long side is a whole number, so a given slanted edge is tidy. */
const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [5, 12, 13],
  [8, 15, 17],
  [7, 24, 25],
];

type TriangleFrame = "sail" | "gable" | "flag" | "bed";

const TRIANGLE_PROPS: Record<Exclude<TriangleFrame, "bed">, PropKind> = { sail: "sail", gable: "gable-roof", flag: "pennant" };

const triangleArea: Generator = {
  id: "middle.pav.triangle",
  level: "middle",
  topic: TOPIC,
  title: "Half a rectangle",
  frames: ["sail", "gable", "flag", "bed"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    const [p, q, r] = ctx.rng.pick(TRIPLES);
    const scale = r > 17 ? 1 : ctx.rng.pick([1, 2]);
    const [base, tall, slant] = ctx.rng.float() < 0.5 ? [p * scale, q * scale, r * scale] : [q * scale, p * scale, r * scale];
    const shape = frame as TriangleFrame;
    return shape === "bed" ? baseFromArea(kit, base, tall, slant) : areaOfTriangle(kit, shape, base, tall, slant);
  },
};

const TRIANGLE_STORIES: Record<Exclude<TriangleFrame, "bed">, { thing: string; area: string }> = {
  sail: { thing: "a triangular sail", area: "sailcloth" },
  gable: { thing: "the triangular end wall under the roof of a shed", area: "wall" },
  flag: { thing: "a triangular flag", area: "flag" },
};

function areaOfTriangle({ c, w, u }: Kit, frame: Exclude<TriangleFrame, "bed">, base: number, tall: number, slant: number): Draft {
  const baseQ = quantity("base", "base of the triangle", base, u.len);
  const heightQ = quantity("height", "height of the triangle", tall, u.len);
  const slantQ = quantity("slant", "slanted edge", slant, u.len, "distractor");
  const area = quantity("area", `area of the ${TRIANGLE_STORIES[frame].area}`, (base * tall) / 2, u.area, "asked");
  const intro = {
    sail: para`${c.local.name}, ${c.local.role}, is sewing ${TRIANGLE_STORIES.sail.thing} for a boat that sails past ${w.places[0]}. Its straight bottom edge is ${given(baseQ)} long.`,
    gable: para`${c.local.name}, ${c.local.role}, is painting ${TRIANGLE_STORIES.gable.thing} at ${w.places[1]}. The bottom edge is ${given(baseQ)} long.`,
    flag: para`${c.friend.run} designed ${TRIANGLE_STORIES.flag.thing} for the ${c.thing.name} club. Its bottom edge is ${given(baseQ)} long.`,
  }[frame];
  return finish({
    story: [intro, para`It stands ${given(heightQ)} ${key("straight up")} from one end of the bottom edge, and the slanted edge is ${given(slantQ)} long.`],
    question: para`What is the ${asked("area")} of the ${TRIANGLE_STORIES[frame].area}?`,
    quantities: [baseQ, heightQ, slantQ, area],
    asked: area,
    equations: [equation("area = ½ × base × height", ["area", "base", "height"], (v) => v.area - (v.base * v.height) / 2)],
    relations: relations("area = ½ × base × height", ["area = base × height", "That's the whole rectangle. A triangle is half of it."], ["area = ½ × base × slanted edge", "The slanted edge leans over. Use the straight-up height."]),
    steps: [step("A triangle is half a rectangle with the same base and height.", `${base} × ${tall} ÷ 2`, area.value, u.area, "area")],
    idea: "Two copies of a right-angled triangle make a rectangle, so its area is half of base times height.",
    hints: ["Which sides meet at the right angle? Those are the base and the height.", "A triangle fills half of the rectangle around it.", "One of the numbers in the story isn't needed. Which edge leans?"],
    mistakes: sensibleMistakes(area.value, [
      mistake(base * tall, "That's the area of the full rectangle. A triangle is only half.", 0),
      mistake((base * slant) / 2, "That uses the slanted edge as the height. The height is the straight-up side.", 0),
      mistake(base + tall + slant, "That's the way round, the perimeter. Area is the space inside.", 0),
    ]),
    keyWords: ["straight up", "base"],
    scene: { groups: [], props: prop(TRIANGLE_PROPS[frame], baseQ), caption: `A triangle ${base} wide and ${tall} high`, people: c.people },
    diagram: { kind: "triangle", a: base, b: tall, c: slant, unit: u.len, labels: { a: quantityText(baseQ), b: quantityText(heightQ), c: quantityText(slantQ) }, refs: { a: "base", b: "height", c: "slant" }, right: true },
  });
}

function baseFromArea({ c, w, u }: Kit, base: number, tall: number, slant: number): Draft {
  const areaQ = quantity("area", "area of the flower bed", (base * tall) / 2, u.area);
  const heightQ = quantity("height", "height of the triangle", tall, u.len);
  const baseQ = quantity("base", "length of the base", base, u.len, "asked");
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, is planting a triangular flower bed by ${w.places[3]}, with a right angle in one corner. It has ${given(areaQ)} of soil.`,
      para`One of the two sides at the right angle is ${given(heightQ)} long, and the red flowers are going ${key("along the other one")}.`,
    ],
    question: para`How long is the ${asked("other side")} at the right angle?`,
    quantities: [areaQ, heightQ, baseQ],
    asked: baseQ,
    equations: [equation("area = ½ × base × height", ["area", "base", "height"], (v) => v.area - (v.base * v.height) / 2)],
    relations: relations("base = 2 × area ÷ height", ["base = area ÷ height", "That forgets the half: the area is half of base times height."], ["base = area × height ÷ 2", "Multiplying makes it bigger. Undo the multiplication by dividing."]),
    steps: [step("Double the area to get the rectangle, then divide by the known side.", `2 × ${areaQ.value} ÷ ${tall}`, base, u.len, "base")],
    idea: "The area is half of base times height, so double it and divide by the side you know.",
    hints: ["Write the area as ½ × base × height with the numbers you know.", "Double the area to get the whole rectangle first.", "Then undo the multiplication by the height."],
    mistakes: sensibleMistakes(base, [
      mistake(clean(areaQ.value / tall), "That forgets the half. The triangle is half the rectangle, so double the area before dividing.", 0),
      mistake(clean((areaQ.value * 2) / (tall * tall)), "That divides by the height twice. Once is enough.", 0),
      mistake(clean(areaQ.value * tall), "That multiplies. To find a side, divide.", 0),
      mistake(slant, "That's the slanted edge, which isn't part of the area sum.", 0),
    ]),
    keyWords: ["area", "right angle"],
    scene: { groups: [], props: prop("garden-bed", areaQ), caption: `A triangle bed of ${areaQ.value} ${unitInfo(u.area).symbol}`, people: c.people },
    diagram: { kind: "triangle", a: base, b: tall, c: slant, unit: u.len, labels: { a: "?", b: quantityText(heightQ) }, refs: { a: "base", b: "height" }, right: true },
  });
}

/* ---------- Circles: the diameter-or-radius trap ---------- */

type CircleFrame = "pond" | "roundabout" | "cloth" | "pizza" | "wheel";

const circle: Generator = {
  id: "middle.pav.circle",
  level: "middle",
  topic: TOPIC,
  title: "Round things",
  frames: ["pond", "roundabout", "cloth", "pizza", "wheel"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as CircleFrame) {
      case "pond":
        return aroundCircle(kit, { across: "diameter", place: "pond" });
      case "roundabout":
        return aroundCircle(kit, { across: "radius", place: "roundabout" });
      case "cloth":
        return insideCircle(kit, { across: "diameter", place: "cloth" });
      case "pizza":
        return insideCircle(kit, { across: "radius", place: "pizza" });
      default:
        return rolledWheel(kit);
    }
  },
};

type Round = { across: "diameter" | "radius"; place: string };

const PI_NOTE = "Using π ≈ 3.14";

/** Whole-centimetre or whole-metre sizes, so the radius is whole or a half. */
function roundSize(ctx: MakeContext, across: Round["across"], low: number, high: number): number {
  return across === "diameter" ? between(ctx.rng, low, high) * 2 : between(ctx.rng, low, high);
}

function aroundCircle({ ctx, c, w }: Kit, { across, place }: Round): Draft {
  const size = roundSize(ctx, across, across === "diameter" ? 2 : 2, across === "diameter" ? 14 : 12);
  const radius = across === "diameter" ? size / 2 : size;
  const diameter = radius * 2;
  const sizeQ = quantity("size", `${across} of the ${place}`, size, "m");
  const distance = quantity("distance", place === "pond" ? "fence round the pond" : "edge of the roundabout", clean(PI * diameter), "m", "asked");
  const story =
    place === "pond"
      ? [
          para`There is a perfectly round pond ${w.at}, and ${c.local.name}, ${c.local.role}, wants a fence ${key("right round")} it for the ducks.`,
          para`The pond has a ${across} of ${given(sizeQ)}.`,
        ]
      : [
          para`${c.friend.run} is planting ${c.thing.plural} ${key("all round")} the edge of a circular roundabout near ${w.places[3]}.`,
          para`The roundabout has a ${across} of ${given(sizeQ)}.`,
        ];
  const wrongForArea = clean(PI * radius * radius);
  return finish({
    story,
    question: para`${PI_NOTE}, how long is the ${place === "pond" ? asked("fence") : asked("edge")}?`,
    quantities: [sizeQ, distance],
    asked: distance,
    equations: [
      across === "diameter"
        ? equation("circumference = π × diameter", ["distance", "size"], (v) => v.distance - PI * v.size)
        : equation("circumference = 2 × π × radius", ["distance", "size"], (v) => v.distance - 2 * PI * v.size),
    ],
    relations: relations(
      across === "diameter" ? "round the edge = π × diameter" : "round the edge = 2 × π × radius",
      ["round the edge = π × radius × radius", "That's the area, the space inside. The edge is a length."],
      [across === "diameter" ? "round the edge = 2 × π × diameter" : "round the edge = π × radius", across === "diameter" ? "The diameter already goes all the way across; don't double it again." : "That's only half of the way round."],
    ),
    steps: [across === "diameter" ? step(`Circumference is π times the diameter.`, `3.14 × ${size}`, distance.value, "m", "distance") : step(`The way round is 2 × π × radius.`, `2 × 3.14 × ${size}`, distance.value, "m", "distance")],
    idea: "The way round a circle is its circumference: π times the diameter, which is 2 × π × radius.",
    hints: across === "diameter" ? ["Is the edge a length or an area?", "The diameter goes straight across. How many diameters long is the way round?"] : ["Is the edge a length or an area?", "The radius is half way across. Do you need the diameter first?"],
    mistakes: sensibleMistakes(distance.value, [
      mistake(wrongForArea, "That's the area formula, for the space inside. The way round is a length.", 0),
      mistake(clean(PI * radius), across === "diameter" ? "Close: that's what you get using the radius. The formula wants the diameter." : "That's π × radius, half of the way round. The way round is 2 × π × radius.", 0),
      mistake(clean(2 * PI * diameter), "That doubles the diameter. The diameter is already two radii.", 0),
    ]),
    keyWords: ["right round", "all round", across],
    scene: { groups: [], props: prop(place === "pond" ? "round-pond" : "roundabout", sizeQ), caption: `A round ${place} with a ${across} of ${size} m`, people: c.people },
    diagram: { kind: "circle", radius, unit: "m", show: across, labels: { measure: quantityText(sizeQ), around: "?" }, refs: { measure: "size", around: "distance" } },
    tolerance: NEAREST_PERCENT,
  });
}

function insideCircle({ ctx, c, w }: Kit, { across, place }: Round): Draft {
  const size = roundSize(ctx, across, across === "diameter" ? 1 : 2, across === "diameter" ? 6 : 10);
  const radius = across === "diameter" ? size / 2 : size;
  const unit: UnitId = place === "pizza" ? "cm" : "m";
  const areaUnit: UnitId = place === "pizza" ? "cm2" : "m2";
  const sizeQ = quantity("size", `${across} of the ${place}`, size, unit);
  const areaQ = quantity("area", place === "pizza" ? "pizza to be covered in cheese" : "cloth needed", clean(PI * radius * radius), areaUnit, "asked");
  const story =
    place === "pizza"
      ? [
          para`${c.local.name}, ${c.local.role}, bakes a round pizza topped with ${c.thing.plural} (a daring choice) for ${c.friend.run}'s party ${w.at}.`,
          para`The pizza has a ${across} of ${given(sizeQ)}, and the cheese goes ${key("all over the top")}.`,
        ]
      : [
          para`${c.friend.run} is making a tablecloth for a round table ${w.at}, and the cloth must ${key("cover the whole top")} exactly.`,
          para`The table has a ${across} of ${given(sizeQ)}.`,
        ];
  const exactDecimals = Math.abs(areaQ.value * 10 - Math.round(areaQ.value * 10)) > 1e-9;
  const rounding = exactDecimals ? " and giving the answer to 1 decimal place" : "";
  return finish({
    story,
    question: para`${PI_NOTE}${rounding}, what ${asked("area")} of ${place === "pizza" ? "cheese" : "cloth"} is needed?`,
    quantities: [sizeQ, ...(across === "diameter" ? [quantity("radius", `radius of the ${place}`, radius, unit, "between")] : []), areaQ],
    asked: areaQ,
    equations: [
      ...(across === "diameter" ? [equation("radius = diameter ÷ 2", ["radius", "size"], (v) => v.radius * 2 - v.size)] : []),
      equation("area = π × radius × radius", ["area", across === "diameter" ? "radius" : "size"], (v) => v.area - PI * (across === "diameter" ? v.radius : v.size) ** 2),
    ],
    relations: relations("area = π × radius × radius", ["area = 2 × π × radius", "That's the way round. The space inside needs the radius squared."], ["area = π × diameter × diameter", "The formula uses the radius, which is half the diameter."]),
    steps: [
      ...(across === "diameter" ? [step("The radius is half the diameter.", `${size} ÷ 2`, radius, unit, "radius")] : []),
      step("Area is π times the radius squared.", `3.14 × ${radius}^2`, areaQ.value, areaUnit, "area"),
    ],
    idea: "The area of a circle is π × radius × radius. The radius is half the diameter, so check which one you were given.",
    hints: across === "diameter" ? ["The formula uses the radius. Which did the story give you?", "How do you get the radius from the diameter?"] : ["Is the story's number the radius or the diameter?", "Square the radius before multiplying by π."],
    mistakes: sensibleMistakes(areaQ.value, [
      mistake(clean(PI * size * size), across === "diameter" ? "Close: that's what you get with the diameter. The formula wants the radius, half of it." : "Check the square: that's π × radius², written with the wrong value.", across === "diameter" ? 1 : 0),
      mistake(clean(2 * PI * radius), "That's the circumference, the way round. The area is the space inside.", across === "diameter" ? 1 : 0),
      mistake(clean(PI * radius * 2), "That doubles the radius where it should be squared.", across === "diameter" ? 1 : 0),
      mistake(clean(PI * radius), "That forgets to square the radius.", across === "diameter" ? 1 : 0),
    ]),
    keyWords: ["cover", across, "all over the top"],
    scene: { groups: [], props: prop(place === "pizza" ? "pizza" : "round-table", sizeQ), caption: `A round ${place} with a ${across} of ${size} ${unitInfo(unit).symbol}`, people: c.people },
    diagram: { kind: "circle", radius, unit, show: across, labels: { measure: quantityText(sizeQ), inside: "?" }, refs: { measure: "size", inside: "area" } },
    tolerance: NEAREST_PERCENT,
    ...(exactDecimals ? { places: 1 } : {}),
  });
}

function rolledWheel({ ctx, c, w }: Kit): Draft {
  const diameter = between(ctx.rng, 3, 10) * 10;
  const turns = between(ctx.rng, 5, 40);
  const diameterQ = quantity("diameter", "width of the wheel", diameter, "cm");
  const turnsQ = quantity("turns", "turns of the wheel", turns, "item");
  const circumference = quantity("circumference", "distance for one turn", clean(PI * diameter), "cm", "between");
  const far = quantity("far", "distance rolled, in cm", clean(PI * diameter * turns), "cm", "between");
  const metres = quantity("metres", "distance rolled", clean((PI * diameter * turns) / 100), "m", "asked");
  return finish({
    story: [
      para`The front wheel of ${c.local.name}'s ${c.thing.name} trolley is ${given(diameterQ)} ${key("across")}, measured through the middle.`,
      para`${c.local.name} pushes it along the path by ${w.places[2]} until the wheel has ${key("turned")} ${given(turnsQ, `${turns} times`)}.`,
    ],
    question: para`${PI_NOTE}, how far, in ${asked("metres")}, has the trolley rolled?`,
    quantities: [diameterQ, turnsQ, circumference, far, metres],
    asked: metres,
    equations: [
      equation("one turn = π × diameter", ["circumference", "diameter"], (v) => v.circumference - PI * v.diameter),
      equation("distance = one turn × turns", ["far", "circumference", "turns"], (v) => v.far - v.circumference * v.turns),
      equation("metres = centimetres ÷ 100", ["metres", "far"], (v) => v.metres * 100 - v.far),
    ],
    relations: relations("distance = π × diameter × turns", ["distance = π × radius × radius × turns", "That uses the area of the wheel; rolling covers its edge, not its face."], ["distance = π × diameter + turns", "Each turn rolls a full circumference: multiply by the turns."]),
    steps: [
      step("One full turn rolls one circumference: π × diameter.", `3.14 × ${diameter}`, circumference.value, "cm", "circumference"),
      step(`${turns} turns roll ${turns} circumferences.`, `${circumference.value} × ${turns}`, far.value, "cm", "far"),
      step("There are 100 centimetres in a metre.", `${far.value} ÷ 100`, metres.value, "m", "metres"),
    ],
    idea: "Each turn of a wheel rolls one circumference along the ground. Multiply by the turns, then change the unit.",
    hints: ["How far does the wheel go in a single turn?", "Which part of the wheel touches the ground: its edge or its face?", "The answer is wanted in metres, but the wheel is measured in centimetres."],
    mistakes: sensibleMistakes(metres.value, [
      mistake(far.value, "That's in centimetres. The question asks for metres: divide by 100.", 2),
      mistake(clean(circumference.value / 100), "That's the distance for one turn only. Multiply by the number of turns.", 1),
      mistake(clean((PI * (diameter / 2) ** 2 * turns) / 100), "That uses the area of the wheel's face. The wheel rolls along its edge.", 0),
      mistake(clean((PI * diameter * turns) / 10), "Check the unit change: 100 cm make 1 m, not 10.", 2),
    ]),
    diagram: { kind: "circle", radius: diameter / 2, unit: "cm", show: "diameter", labels: { measure: quantityText(diameterQ) }, refs: { measure: "diameter" } },
    keyWords: ["across", "turned"],
    scene: { groups: [], props: prop("wheel", diameterQ), caption: `A ${diameter} cm wheel turned ${turns} times`, people: c.people },
    tolerance: NEAREST_PERCENT,
  });
}

/* ---------- Cuboids: litres, cubes and crates ---------- */

type CuboidFrame = "aquarium" | "level" | "pool" | "skip";

const cuboidVolume: Generator = {
  id: "middle.pav.cuboid-volume",
  level: "middle",
  topic: TOPIC,
  title: "How much will it hold",
  frames: ["aquarium", "level", "pool", "skip"],
  make(ctx, frame) {
    const kit = kitFor(ctx);
    switch (frame as CuboidFrame) {
      case "aquarium":
        return tankLitres(kit, false);
      case "level":
        return tankLitres(kit, true);
      case "pool":
        return poolLitres(kit);
      default:
        return skipSoil(kit);
    }
  },
};

/** A tank in centimetres whose volume in litres has at most one decimal place. */
function tankSizes(ctx: MakeContext) {
  return { long: between(ctx.rng, 4, 10) * 10, wide: between(ctx.rng, 2, 5) * 10, high: between(ctx.rng, 2, 6) * 10 };
}

function tankLitres({ ctx, c, w }: Kit, partFull: boolean): Draft {
  const { long, wide, high } = tankSizes(ctx);
  const depth = partFull ? Math.max(10, high - between(ctx.rng, 1, 3) * 5 * 2) : high;
  const lengthQ = quantity("length", "length of the tank", long, "cm");
  const widthQ = quantity("width", "width of the tank", wide, "cm");
  const heightQ = quantity("height", partFull ? "depth of the water" : "height of the tank", partFull ? depth : high, "cm");
  const fullHeight = quantity("tankHeight", "height of the whole tank", high, "cm", "distractor");
  const cubic = quantity("volume", "volume of water in cm³", long * wide * (partFull ? depth : high), "cm3", "between");
  const litres = quantity("litres", partFull ? "water in the tank" : "water the tank holds", clean((long * wide * (partFull ? depth : high)) / 1000), "l", "asked");
  const level = partFull ? depth : high;
  return finish({
    story: [
      para`${c.friend.run} keeps ${article(c.thing.name)} called Gerald in a glass tank ${w.at}. The tank is a cuboid, ${given(lengthQ)} long and ${given(widthQ)} wide.`,
      partFull
        ? para`It is ${given(fullHeight)} tall, but ${c.friend.they} ${c.friend.does("fill")} it only to a ${key("depth")} of ${given(heightQ)}.`
        : para`It is ${given(heightQ)} tall, and ${c.friend.they} ${c.friend.does("fill")} it ${key("to the very top")}.`,
    ],
    question: para`Given that 1 litre is 1000 cm³, how many ${asked("litres")} of water ${c.friend.ask(false)} need?`,
    quantities: partFull ? [lengthQ, widthQ, fullHeight, heightQ, cubic, litres] : [lengthQ, widthQ, heightQ, cubic, litres],
    asked: litres,
    equations: [
      equation("volume = length × width × depth", ["volume", "length", "width", "height"], (v) => v.volume - v.length * v.width * v.height),
      equation("litres = volume ÷ 1000", ["litres", "volume"], (v) => v.litres * 1000 - v.volume),
    ],
    relations: relations("litres = (length × width × depth) ÷ 1000", ["litres = length × width × depth", "That's in cm³. The question asks for litres."], ["litres = (length + width + depth) ÷ 1000", "Volume comes from multiplying the three sizes, not adding them."]),
    steps: [
      step(`The water fills a cuboid ${long} by ${wide} by ${level}.`, `${long} × ${wide} × ${level}`, cubic.value, "cm3", "volume"),
      step("1000 cm³ make one litre.", `${cubic.value} ÷ 1000`, litres.value, "l", "litres"),
    ],
    idea: "Volume of a cuboid is length × width × height. Then 1000 cm³ make 1 litre.",
    hints: partFull ? ["Which height tells you how much water there is: the tank's or the water's?", "Multiply the three sizes first. What unit is that in?", "How many cm³ are in a litre?"] : ["Multiply the three sizes of the tank.", "What unit does that give? How many of them make a litre?"],
    mistakes: sensibleMistakes(litres.value, [
      mistake(cubic.value, "That's the volume in cm³. Divide by 1000 to get litres.", 1),
      mistake(clean(cubic.value / 100), "Close: 1000 cm³ make a litre, not 100.", 1),
      ...(partFull ? [mistake(clean((long * wide * high) / 1000), "That fills the tank to the top. The water only reaches the depth in the story.", 0)] : []),
      mistake(clean((long * wide) / 1000), "That's just the base. The volume needs the height too.", 0),
    ]),
    keyWords: ["depth", "to the very top", "litres"],
    scene: { groups: [], props: prop("fish-tank", lengthQ), caption: `A ${long} by ${wide} by ${level} cm of water, and Gerald`, people: c.people },
    diagram: { kind: "box", length: long, width: wide, height: level, unit: "cm", labels: { length: quantityText(lengthQ), width: quantityText(widthQ), height: quantityText(heightQ) } },
  });
}

function poolLitres({ ctx, c, w }: Kit): Draft {
  const long = between(ctx.rng, 2, 6);
  const wide = between(ctx.rng, 1, Math.min(4, long));
  const depthTenths = ctx.rng.pick([3, 4, 5, 6, 8, 10]);
  const depth = depthTenths / 10;
  const lengthQ = quantity("length", "length of the pool", long, "m");
  const widthQ = quantity("width", "width of the pool", wide, "m");
  const depthQ = quantity("depth", "depth of the water", depth, "m");
  const cubic = quantity("volume", "volume of the water", clean(long * wide * depth), "m3", "between");
  const litres = quantity("litres", "water in the pool", clean(long * wide * depth * 1000), "l", "asked");
  return finish({
    story: [
      para`${c.local.name}, ${c.local.role}, has dug a rectangular paddling pool next to ${w.places[1]}, ${given(lengthQ)} long and ${given(widthQ)} wide.`,
      para`The water will be ${given(depthQ)} deep, so the ${c.thing.plural} can paddle without sinking.`,
    ],
    question: para`Given that 1 m³ is 1000 litres, how many ${asked("litres")} of water does the pool hold?`,
    quantities: [lengthQ, widthQ, depthQ, cubic, litres],
    asked: litres,
    equations: [
      equation("volume = length × width × depth", ["volume", "length", "width", "depth"], (v) => v.volume - v.length * v.width * v.depth),
      equation("litres = volume × 1000", ["litres", "volume"], (v) => v.litres - v.volume * 1000),
    ],
    relations: relations("litres = length × width × depth × 1000", ["litres = length × width × depth", "That's in cubic metres. A cubic metre is 1000 litres."], ["litres = length × width × depth ÷ 1000", "A cubic metre is a lot of water: more litres, not fewer."]),
    steps: [
      step("Volume of the water.", `${long} × ${wide} × ${depth}`, cubic.value, "m3", "volume"),
      step("Each cubic metre holds 1000 litres.", `${cubic.value} × 1000`, litres.value, "l", "litres"),
    ],
    idea: "Multiply the three sizes for the volume in cubic metres, then turn it into litres: 1 m³ is 1000 litres.",
    hints: ["Multiply the three sizes. In which unit is that volume?", "A cubic metre is a big box. Does it hold more or fewer than a litre?"],
    mistakes: sensibleMistakes(litres.value, [
      mistake(cubic.value, "That's the volume in m³. Each m³ holds 1000 litres.", 1),
      mistake(clean(cubic.value / 1000), "That divides by 1000 instead of multiplying: a cubic metre holds a thousand litres.", 1),
      mistake(clean(long * wide * 1000), "That leaves out the depth. The water has height too.", 0),
    ]),
    keyWords: ["deep", "litres"],
    scene: { groups: [], props: prop("paddling-pool", lengthQ), caption: `A ${long} by ${wide} m pool, ${depth} m deep`, people: c.people },
    diagram: { kind: "box", length: long, width: wide, height: depth, unit: "m", labels: { length: quantityText(lengthQ), width: quantityText(widthQ), height: quantityText(depthQ) } },
  });
}

function skipSoil({ ctx, c, w }: Kit): Draft {
  const long = between(ctx.rng, 3, 7);
  const wide = between(ctx.rng, 2, 3);
  const high = ctx.rng.pick([1, 1.5, 2]);
  const loads = between(ctx.rng, 2, 6);
  const lengthQ = quantity("length", "length of the skip", long, "m");
  const widthQ = quantity("width", "width of the skip", wide, "m");
  const highQ = quantity("height", "height of the skip", high, "m");
  const loadsQ = quantity("loads", "loads delivered", loads, "item");
  const one = quantity("one", "soil in one skip", clean(long * wide * high), "m3", "between");
  const all = quantity("all", "soil delivered", clean(long * wide * high * loads), "m3", "asked");
  return finish({
    story: [
      para`A skip ${w.at} is a cuboid ${given(lengthQ)} long, ${given(widthQ)} wide and ${given(highQ)} deep.`,
      para`${c.local.name}, ${c.local.role}, fills it to the brim with soil for ${c.friend.run}'s ${c.thing.name} garden, and ${key("delivers")} ${given(loadsQ, `${loads} full loads`)}.`,
    ],
    question: para`How many cubic metres of ${asked("soil")} is that in ${key("all")}?`,
    quantities: [lengthQ, widthQ, highQ, loadsQ, one, all],
    asked: all,
    equations: [
      equation("one skip = length × width × height", ["one", "length", "width", "height"], (v) => v.one - v.length * v.width * v.height),
      equation("all = one skip × loads", ["all", "one", "loads"], (v) => v.all - v.one * v.loads),
    ],
    relations: relations("soil = length × width × height × loads", ["soil = length × width × height", "That's one load. Several were delivered."], ["soil = (length + width + height) × loads", "Volume multiplies the three sizes; it doesn't add them."]),
    steps: [
      step("The soil in one full skip.", `${long} × ${wide} × ${high}`, one.value, "m3", "one"),
      step(`${loads} loads of the same size.`, `${one.value} × ${loads}`, all.value, "m3", "all"),
    ],
    idea: "A full cuboid holds length × width × height. Several equal loads multiply that again.",
    hints: ["How much soil is in a single skip?", "Then how many skips were delivered?"],
    mistakes: sensibleMistakes(all.value, [
      mistake(one.value, "That's one load. Multiply by the number of loads.", 1),
      mistake(clean((long + wide + high) * loads), "That adds the three sizes. Volume multiplies them.", 0),
      mistake(clean(2 * (long * wide + long * high + wide * high) * loads), "That's the surface of the skip. Volume is the space inside it.", 0),
    ]),
    keyWords: ["delivers", "full", "in all"],
    scene: { groups: [], props: prop("skip", lengthQ), caption: `${loads} skips, each ${long} by ${wide} by ${high} m`, people: c.people },
    diagram: { kind: "box", length: long, width: wide, height: high, unit: "m", labels: { length: quantityText(lengthQ), width: quantityText(widthQ), height: quantityText(highQ) } },
  });
}

/* ---------- How many small boxes fit ---------- */

type BoxFrame = "crate" | "van" | "cupboard" | "freezer";

const BOX_PROPS: Record<BoxFrame, PropKind> = { crate: "shipping-crate", van: "delivery-van", cupboard: "cupboard", freezer: "freezer" };

const boxesFit: Generator = {
  id: "middle.pav.boxes-fit",
  level: "middle",
  topic: TOPIC,
  title: "Boxes in a box",
  frames: ["crate", "van", "cupboard", "freezer"],
  make(ctx, frame) {
    const kit = kitFor(ctx, { smallThing: true });
    const { c, w } = kit;
    const sides = [10, 15, 20, 25, 30];
    const boxLong = ctx.rng.pick(sides);
    const boxWide = ctx.rng.pick(sides.filter((s) => s <= boxLong));
    const boxHigh = ctx.rng.pick(sides.filter((s) => s <= boxWide));
    const alongLong = between(ctx.rng, 3, 7);
    const alongWide = between(ctx.rng, 2, 5);
    const alongHigh = between(ctx.rng, 2, 4);
    const [bigLong, bigWide, bigHigh] = [boxLong * alongLong, boxWide * alongWide, boxHigh * alongHigh];
    const places: Record<BoxFrame, Run[]> = {
      crate: [`${c.local.name}, ${c.local.role}, has an empty shipping crate beside ${w.places[0]}`],
      van: ["The delivery van's cargo space is a cuboid"],
      cupboard: [`The stock cupboard ${w.at} is a cuboid`],
      freezer: [c.friend.run, " has bought a chest freezer"],
    };
    const verbs: Record<BoxFrame, string> = { crate: "pack it", van: "load it", cupboard: "stack it", freezer: "fill it" };
    const big = { length: quantity("bigLong", "length inside", bigLong, "cm"), width: quantity("bigWide", "width inside", bigWide, "cm"), height: quantity("bigHigh", "height inside", bigHigh, "cm") };
    const small = { length: quantity("boxLong", "length of a box", boxLong, "cm"), width: quantity("boxWide", "width of a box", boxWide, "cm"), height: quantity("boxHigh", "height of a box", boxHigh, "cm") };
    const mass = quantity("mass", "mass of a full box", between(ctx.rng, 2, 9), "kg", "distractor");
    const showMass = frame === "van" || frame === "crate";
    const rows = { long: quantity("rowsLong", "boxes along the length", alongLong, "item", "between"), wide: quantity("rowsWide", "boxes along the width", alongWide, "item", "between"), high: quantity("rowsHigh", "layers of boxes", alongHigh, "item", "between") };
    const total = quantity("total", "boxes that fit", alongLong * alongWide * alongHigh, "item", "asked");
    const massClause: Run[] = showMass ? [", and each full box weighs ", given(mass)] : [];
    const insidePhrase = frame === "freezer" ? "The freezer's inside" : "Inside, it";
    return finish({
      story: [
        para`${places[frame as BoxFrame]}. ${insidePhrase} measures ${given(big.length)} long, ${given(big.width)} wide and ${given(big.height)} high.`,
        para`${c.friend.run} wants to ${verbs[frame as BoxFrame]} with boxes of ${c.thing.plural}, each ${given(small.length)} by ${given(small.width)} by ${given(small.height)}${massClause}. The boxes ${key("go in neatly")}, lined up with the edges, with no gaps.`,
      ],
      question: para`How many ${asked("boxes")} fit in?`,
      quantities: [big.length, big.width, big.height, small.length, small.width, small.height, ...(showMass ? [mass] : []), rows.long, rows.wide, rows.high, total],
      asked: total,
      equations: [
        equation("boxes along the length = length ÷ box length", ["rowsLong", "bigLong", "boxLong"], (v) => v.rowsLong * v.boxLong - v.bigLong),
        equation("boxes along the width = width ÷ box width", ["rowsWide", "bigWide", "boxWide"], (v) => v.rowsWide * v.boxWide - v.bigWide),
        equation("layers = height ÷ box height", ["rowsHigh", "bigHigh", "boxHigh"], (v) => v.rowsHigh * v.boxHigh - v.bigHigh),
        equation("boxes = along × across × layers", ["total", "rowsLong", "rowsWide", "rowsHigh"], (v) => v.total - v.rowsLong * v.rowsWide * v.rowsHigh),
      ],
      relations: relations("boxes = (along the length) × (along the width) × (layers)", ["boxes = (length + width + height) ÷ (box length + width + height)", "Adding the sizes ignores how the boxes stack in three directions."], ["boxes = length of space ÷ length of a box", "That counts a single row only."]),
      steps: [
        step("How many boxes line up along the length.", `${bigLong} ÷ ${boxLong}`, alongLong, "item", "rowsLong"),
        step("How many along the width.", `${bigWide} ÷ ${boxWide}`, alongWide, "item", "rowsWide"),
        step("How many layers fit in the height.", `${bigHigh} ÷ ${boxHigh}`, alongHigh, "item", "rowsHigh"),
        step("Multiply the three counts.", `${alongLong} × ${alongWide} × ${alongHigh}`, total.value, "item", "total"),
      ],
      idea: "Count how many boxes fit along each of the three directions, then multiply. (Dividing the volumes gives the same answer when the boxes fit exactly.)",
      hints: ["How many boxes fit along the length alone?", "Do the same for the width and for the height. Then think of rows, and layers of rows.", "Does the mass of a box change how many fit?"],
      mistakes: sensibleMistakes(total.value, [
        mistake(alongLong * alongWide, "That's one layer. Boxes can be stacked: multiply by the number of layers.", 3),
        mistake(alongLong + alongWide + alongHigh, "That adds the three counts. Rows of rows of layers multiply.", 3),
        mistake(alongLong, "That's one row along the length. There are rows beside it and layers above it.", 0),
      ]),
      keyWords: ["go in neatly", "no gaps"],
      scene: { groups: [], props: prop(BOX_PROPS[frame as BoxFrame], big.length), caption: `${bigLong} × ${bigWide} × ${bigHigh} cm, packed with ${boxLong} × ${boxWide} × ${boxHigh} cm boxes`, people: c.people },
      diagram: { kind: "box", length: bigLong, width: bigWide, height: bigHigh, unit: "cm", labels: { length: quantityText(big.length), width: quantityText(big.width), height: quantityText(big.height) } },
    });
  },
};

export const PERIMETER_AREA_VOLUME: Generator[] = [rectangle, missingSide, lShape, triangleArea, circle, cuboidVolume, boxesFit];
