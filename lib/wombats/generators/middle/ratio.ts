import { withAside } from "../../asides";
import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations, step, things, type Character } from "../../author";
import { clean, money, shown } from "../../numbers";
import { storyThing } from "../../objects";
import type { Answer, AnswerForm, Draft, Generator, MakeContext, Prop, PropKind, Quantity, Run } from "../../types";
import type { UnitId } from "../../units";
import { worldOf } from "../../worlds";
import { sensibleMistakes } from "./sensible-mistakes";

/*
 * Ratio and proportion: a recipe made for more or fewer people, a total
 * shared in a ratio, one share found from another, map scales in both
 * directions, speed as a proportion of distance to time, and the best buy.
 * Money is held in cents (or pence); its worked steps are written in whole
 * dollars (or pounds).
 */

const TOPIC = "ratio";

const centsOf = (ctx: MakeContext): UnitId => (ctx.currency === "pound" ? "penny" : "cent");
const wholesOf = (ctx: MakeContext): UnitId => (ctx.currency === "pound" ? "pound" : "dollar");
const priceRun = (ctx: MakeContext, q: Quantity) => given(q, money(q.value, ctx.currency, true));
const toWhole = (cents: number) => clean(cents / 100);

const exactNumber = (value: number, unit: UnitId, form: AnswerForm, units: UnitId[] = [unit]): Answer => ({ kind: "number", value, unit, form, tolerance: { kind: "exact" }, units });

/** "Sienna, Tomasz and Priya" as runs, so a name the player chose keeps its mark. */
function namesRuns(people: Character[]): Run[] {
  return people.flatMap((p, i) => [i === 0 ? "" : i === people.length - 1 ? " and " : ", ", p.run]);
}

/** "3 : 5 : 2" with each number a given quantity. */
const ratioRuns = (parts: Quantity[]): Run[] => parts.flatMap((q, i) => (i === 0 ? [given(q)] : [" : ", given(q)]));

const propOf = (kind: PropKind, label?: string): Prop[] => [{ kind, label }];

const hoursText = (hours: number) => `${shown(hours)} ${hours === 1 ? "hour" : "hours"}`;

/* ---------- A recipe for more or fewer ---------- */

/** What each frame measures, in its own unit. */
const RECIPE_FRAMES: Record<string, { unit: UnitId; perPerson: number[]; ingredient: string }> = {
  pancakes: { unit: "g", perPerson: [25, 30, 40, 50, 60, 75], ingredient: "flour" },
  soup: { unit: "ml", perPerson: [100, 150, 200, 250, 300], ingredient: "stock" },
  biscuits: { unit: "g", perPerson: [15, 20, 25, 30, 40, 50], ingredient: "sugar" },
  punch: { unit: "ml", perPerson: [50, 75, 100, 125, 150], ingredient: "fruit juice" },
  rolls: { unit: "g", perPerson: [40, 50, 60, 75, 100], ingredient: "flour" },
};

const RECIPE_SERVES = [2, 3, 4, 5, 6, 8];
const RECIPE_WANTS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 16, 20];

const recipe: Generator = {
  id: "middle.ratio.recipe",
  level: "middle",
  topic: TOPIC,
  title: "A recipe for more",
  frames: Object.keys(RECIPE_FRAMES),
  make(ctx, frame) {
    const { unit, perPerson, ingredient } = RECIPE_FRAMES[frame];
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const serves = ctx.rng.pick(RECIPE_SERVES);
    const eachShare = ctx.rng.pick(perPerson);
    const wanted = ctx.rng.pick(RECIPE_WANTS.filter((n) => n !== serves));
    const recipeAmount = eachShare * serves;
    const needed = eachShare * wanted;
    const servings = quantity("serves", "the people the recipe serves", serves, "item");
    const amount = quantity("amount", `the ${ingredient} in the recipe`, recipeAmount, unit);
    const guests = quantity("guests", "the people to feed", wanted, "item");
    const each = quantity("each", `the ${ingredient} for one person`, eachShare, unit, "between");
    const need = quantity("need", `the ${ingredient} needed`, needed, unit, "asked");
    const people = (n: number) => `${n} ${n === 1 ? "person" : "people"}`;
    const tell = {
      pancakes: () => [
        para`${c.friend.run}'s pancake recipe serves ${given(servings, people(serves))} and uses ${given(amount)} of ${ingredient}.`,
        para`Today ${c.friend.they} ${c.friend.does("need")} to feed ${given(guests, people(wanted))} ${w.at}.`,
      ],
      soup: () => [
        para`${c.local.name}, ${c.local.role}, has a soup recipe for ${given(servings, people(serves))}. It calls for ${given(amount)} of ${ingredient}.`,
        para`Tonight ${given(guests, people(wanted))} are coming ${w.at}.`,
      ],
      biscuits: () => [
        para`A recipe for ${c.thing.name}-shaped biscuits makes enough for ${given(servings, people(serves))}, using ${given(amount)} of ${ingredient}.`,
        para`${c.friend.run} wants to make enough for ${given(guests, people(wanted))}.`,
      ],
      punch: () => [
        para`The punch recipe ${w.at} is written for ${given(servings, people(serves))} and uses ${given(amount)} of ${ingredient}.`,
        para`For the party, ${c.friend.run} will serve ${given(guests, people(wanted))}.`,
      ],
      rolls: () => [
        para`${c.local.name}, ${c.local.role}, bakes rolls from a recipe that makes ${given(servings, `${serves} rolls`)}. It needs ${given(amount)} of ${ingredient}.`,
        para`An order comes in for ${given(guests, `${wanted} rolls`)}.`,
      ],
    }[frame as "pancakes"];
    const question = {
      pancakes: para`How much ${asked(ingredient)} will ${c.friend.run} ${key("need")}?`,
      soup: para`How much ${asked(ingredient)} does tonight's pot ${key("need")}?`,
      biscuits: para`How much ${asked(ingredient)} does ${c.friend.run} ${key("need")}?`,
      punch: para`How much ${asked(ingredient)} should ${c.friend.run} ${key("use")}?`,
      rolls: para`How much ${asked(ingredient)} does the order ${key("need")}?`,
    }[frame as "pancakes"];
    const told = withAside(ctx, [servings, amount, guests, each, need], tell());
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: need,
      equations: [
        equation("for one = recipe amount ÷ people it serves", ["each", "amount", "serves"], (v) => v.each * v.serves - v.amount),
        equation("needed = for one × people to feed", ["need", "each", "guests"], (v) => v.need - v.each * v.guests),
      ],
      relations: relations(
        "needed = (recipe amount ÷ people it serves) × people to feed",
        ["needed = recipe amount + the extra people", "Adding people to grams mixes two kinds of number. Scale the recipe instead."],
        ["needed = recipe amount × people to feed", "That scales up as if the recipe were for one person."],
        ["needed = recipe amount × people it serves ÷ people to feed", "That scales the wrong way: more people need more, not less."],
      ),
      steps: [
        step("Find the amount for one person.", `${shown(recipeAmount)} ÷ ${serves}`, eachShare, unit, "each"),
        step(`Multiply by the ${wanted} to feed.`, `${shown(eachShare)} × ${wanted}`, needed, unit, "need"),
      ],
      idea: "Scaling a recipe keeps the ratio the same: find the amount for one, then multiply by the number wanted.",
      hints: ["How much would one person's share be?", "Will the answer be more or less than the recipe's amount? Check that it is."],
      mistakes: sensibleMistakes(needed, [
        mistake(recipeAmount + wanted - serves, "That adds the difference in people to the amount. The amount has to grow in proportion, not by that many grams.", 1),
        mistake(recipeAmount * wanted, "That multiplies the whole recipe by the new number of people. Find one person's share first.", 0),
        mistake(clean((recipeAmount * serves) / wanted), "That scales the wrong way round. More people need more.", 1),
      ]),
      keyWords: ["serves", "makes", "feed", "for", "need"],
      answer: exactNumber(needed, unit, "whole", []),
      scene: {
        groups: [],
        props: propOf({ pancakes: "recipe-card", soup: "measuring-jug", biscuits: "kitchen-scale", punch: "juice-jug", rolls: "kitchen-scale" }[frame as "pancakes"] as PropKind, `${shown(recipeAmount)} ${unit}`),
        caption: `${shown(recipeAmount)} ${unit} for ${serves}, how much for ${wanted}?`,
        people: c.people,
      },
      diagram: {
        kind: "ratio",
        sides: [
          { label: `for ${serves}`, parts: serves, value: `${shown(recipeAmount)} ${unit}` },
          { label: `for ${wanted}`, parts: wanted, value: "?" },
        ],
      },
    } satisfies Draft;
  },
};

/* ---------- Sharing a total in a ratio ---------- */

type ShareKind = "money" | "count" | UnitId;

const SHARE_FRAMES: Record<string, { kind: ShareKind; people: 2 | 3 }> = {
  prize: { kind: "money", people: 2 },
  tokens: { kind: "count", people: 2 },
  rope: { kind: "m", people: 3 },
  paint: { kind: "l", people: 2 },
  profit: { kind: "money", people: 3 },
};

const TWO_WAY = [[1, 2], [1, 3], [2, 3], [3, 4], [2, 5], [3, 5], [1, 4], [4, 5], [3, 7]];
const THREE_WAY = [[1, 2, 3], [2, 3, 5], [1, 1, 2], [1, 2, 4], [2, 3, 4], [1, 3, 5]];

const shareTotal: Generator = {
  id: "middle.ratio.share-total",
  level: "middle",
  topic: TOPIC,
  title: "Sharing in a ratio",
  frames: Object.keys(SHARE_FRAMES),
  make(ctx, frame) {
    const { kind, people: headcount } = SHARE_FRAMES[frame];
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const sharers = [c.friend, c.local, c.other].slice(0, headcount);
    const ratio = ctx.rng.pick(headcount === 2 ? TWO_WAY : THREE_WAY);
    const parts = ratio.map((n, i) => quantity(`part${i}`, `${sharers[i].name}'s parts`, n, "item"));
    const everyone = ratio.reduce((a, b) => a + b, 0);
    const lucky = between(ctx.rng, 0, headcount - 1);
    const unit: UnitId = kind === "money" ? centsOf(ctx) : kind === "count" ? "item" : kind;
    const stepUnit: UnitId = kind === "money" ? wholesOf(ctx) : unit;
    const scale = kind === "money" ? 100 : 1;
    const onePart = kind === "money" ? between(ctx.rng, 2, 40) : kind === "count" ? between(ctx.rng, 2, headcount === 2 ? 12 : 8) : between(ctx.rng, 1, 10) / 2;
    const totalValue = onePart * everyone;
    const share = onePart * ratio[lucky];
    const total = quantity("total", "the amount to share", totalValue * scale, unit);
    const sum = quantity("sum", "the parts altogether", everyone, "item", "between");
    const per = quantity("per", "the value of one part", onePart * scale, unit, "between");
    const mine = quantity("share", `${sharers[lucky].name}'s share`, share * scale, unit, "asked");
    const names = namesRuns(sharers);
    const split = para`${names} share it in the ratio ${ratioRuns(parts)}, in that order.`;
    const person = sharers[lucky];
    const tell = {
      prize: () => [para`The ${c.thing.name}-judging contest ${w.at} pays out ${priceRun(ctx, total)}.`, split],
      tokens: () => [para`A bag ${w.at} holds ${given(total, things(totalValue, c.thing).join(""))}.`, split],
      rope: () => [para`${c.friend.run} cuts a rope ${given(total)} long into pieces.`, para`The pieces go to ${names} in the ratio ${ratioRuns(parts)}, in that order.`],
      paint: () => [para`${c.local.name}, ${c.local.role}, has ${given(total)} of paint to pour into pots.`, para`The pots go to ${names} in the ratio ${ratioRuns(parts)}, in that order.`],
      profit: () => [para`The stall ${w.at} made ${priceRun(ctx, total)} in profit.`, split],
    }[frame as "prize"];
    const question = {
      prize: para`How much does ${person.run} ${asked("get")}?`,
      tokens: para`How many ${asked(c.thing.plural)} does ${person.run} get?`,
      rope: para`How long is ${person.run}'s ${asked("piece")}?`,
      paint: para`How much ${asked("paint")} does ${person.run} get?`,
      profit: para`How much does ${person.run} ${asked("get")}?`,
    }[frame as "prize"];
    const told = withAside(ctx, [...parts, total, sum, per, mine], tell());
    const others = ratio.map((n, i) => (i === lucky ? null : n * onePart * scale)).filter((n): n is number => n !== null);
    const workParts = ratio.join(" + ");
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: mine,
      equations: [
        equation("parts altogether = the parts added up", ["sum", ...parts.map((p) => p.id)], (v) => v.sum - parts.reduce((a, p) => a + v[p.id], 0)),
        equation("one part = total ÷ parts altogether", ["per", "total", "sum"], (v) => v.per * v.sum - v.total),
        equation("share = their parts × one part", ["share", "per", parts[lucky].id], (v) => v.share - v[parts[lucky].id] * v.per),
      ],
      relations: relations(
        "share = total ÷ all the parts × their parts",
        ["share = total ÷ their parts", "The others' parts are in the total too. Add up all the parts first."],
        [`share = total ÷ ${headcount}`, "That shares it equally, but the ratio says the shares differ."],
        ["share = total × their parts", "The parts are not a fraction of the whole until you divide by all the parts."],
      ),
      steps: [
        step(`Add up the parts: ${workParts}.`, workParts, everyone, "item", "sum"),
        step("Divide the total by the parts to find one part.", `${shown(totalValue)} ÷ ${everyone}`, onePart, stepUnit, "per"),
        step(`${person.name} gets ${ratio[lucky]} of them.`, `${shown(onePart)} × ${ratio[lucky]}`, share, stepUnit, "share"),
      ],
      idea: "A ratio cuts the total into equal parts: count all the parts, find the size of one, then take the parts someone gets.",
      hints: ["How many equal parts is the total cut into?", "How big is one part?", `${person.name} gets more than one part: how many?`],
      mistakes: sensibleMistakes(share * scale, [
        ...others.slice(0, 1).map((n) => mistake(n, "That is another person's share. Check whose share the question wants.", 2)),
        mistake(onePart * scale, "That is the size of one part. This person gets several parts.", 2),
        mistake(clean((totalValue * scale) / headcount), "That shares equally. The ratio says the shares are different sizes.", 1),
        mistake(clean((totalValue * scale) / ratio[lucky]), "That divides by only this person's parts. The total is cut into all the parts.", 1),
      ]),
      keyWords: ["ratio", "share", "in that order"],
      answer: exactNumber(share * scale, unit, kind === "money" ? "money" : kind === "count" ? "whole" : "decimal", kind === "money" ? [unit] : []),
      scene: {
        groups: [],
        props: propOf(
          { prize: "coins", tokens: "counter-bag", rope: "tape-measure", paint: "paint-pots", profit: "till" }[frame as "prize"] as PropKind,
          kind === "money" ? money(totalValue * scale, ctx.currency, true) : kind === "count" ? String(totalValue) : `${shown(totalValue)} ${unit}`,
        ),
        caption: `shared ${ratio.join(" : ")}`,
        people: c.people,
      },
      diagram: { kind: "ratio", sides: sharers.map((p, i) => ({ label: p.name, parts: ratio[i], value: i === lucky ? "?" : undefined })) },
    } satisfies Draft;
  },
};

/* ---------- From one share to the other ---------- */

type RatioPair = { first: string; second: string; unit: UnitId; wantsTotal: boolean };

const RATIO_PAIRS = ["sanctuary", "paint", "shelf", "audience", "pond"] as const;

const otherShare: Generator = {
  id: "middle.ratio.other-share",
  level: "middle",
  topic: TOPIC,
  title: "From one share to another",
  frames: [...RATIO_PAIRS],
  make(ctx, frame) {
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const others = c.things.filter((t) => t.id !== c.thing.id && t.small);
    const partner = others.length ? ctx.rng.pick(others) : storyThing("snail");
    const pairs: Record<(typeof RATIO_PAIRS)[number], RatioPair> = {
      sanctuary: { first: c.thing.plural, second: partner.plural, unit: "item", wantsTotal: false },
      paint: { first: "red paint", second: "blue paint", unit: "l", wantsTotal: false },
      shelf: { first: partner.plural, second: c.thing.plural, unit: "item", wantsTotal: false },
      audience: { first: "adults", second: "children", unit: "item", wantsTotal: true },
      pond: { first: "frogs", second: "newts", unit: "item", wantsTotal: true },
    };
    const { first, second, unit, wantsTotal } = pairs[frame as "pond"];
    const [a, b] = ctx.rng.pick([[1, 2], [2, 3], [3, 4], [2, 5], [3, 5], [1, 4], [4, 5], [3, 7], [5, 6]]);
    const knownIsFirst = ctx.rng.float() < 0.5;
    const onePart = unit === "l" ? between(ctx.rng, 1, 8) / 2 : between(ctx.rng, 2, 15);
    const knownParts = knownIsFirst ? a : b;
    const otherParts = knownIsFirst ? b : a;
    const known = onePart * knownParts;
    const goal = wantsTotal ? onePart * (a + b) : onePart * otherParts;
    const firstQ = quantity("first", `parts for the ${first}`, a, "item");
    const secondQ = quantity("second", `parts for the ${second}`, b, "item");
    const knownQ = quantity("known", `the number of ${knownIsFirst ? first : second}`, known, unit);
    const per = quantity("per", "the value of one part", onePart, unit, "between");
    const target = quantity("target", wantsTotal ? "the total" : `the number of ${knownIsFirst ? second : first}`, goal, unit, "asked");
    const ratioText = para`${given(firstQ)} : ${given(secondQ)}`;
    const knownText = unit === "l" ? given(knownQ) : given(knownQ, `${known} ${knownIsFirst ? first : second}`);
    const tell = {
      sanctuary: () => [para`In the sanctuary paddock ${w.at}, the ratio of ${first} to ${second} is ${ratioText}.`, para`${c.local.name}, ${c.local.role}, counts ${knownText}.`],
      paint: () => [para`${c.friend.run} mixes red and blue paint in the ratio ${ratioText}.`, para`${c.friend.They} ${c.friend.does("pour")} in ${given(knownQ)} of the ${knownIsFirst ? "red" : "blue"}.`],
      shelf: () => [para`In a cupboard ${w.at}, ${first} and ${second} are kept in the ratio ${ratioText}.`, para`There are ${knownText} in the cupboard.`],
      audience: () => [para`A survey of the audience ${w.at} found ${first} and ${second} in the ratio ${ratioText}.`, para`${c.local.name}, ${c.local.role}, counts ${knownText}.`],
      pond: () => [para`In the pond ${w.at}, the ratio of ${first} to ${second} is ${ratioText}.`, para`${c.friend.run} spots ${knownText}.`],
    }[frame as "pond"];
    const question = {
      sanctuary: para`How many ${asked(knownIsFirst ? second : first)} are there?`,
      paint: para`How much ${asked(knownIsFirst ? "blue paint" : "red paint")} ${c.friend.ask(false)} need to pour in?`,
      shelf: para`How many ${asked(knownIsFirst ? second : first)} are in the cupboard?`,
      audience: para`How many people are in the audience ${asked("altogether")}?`,
      pond: para`How many ${asked("animals")} are in the pond ${key("altogether")}?`,
    }[frame as "pond"];
    const told = withAside(ctx, [firstQ, secondQ, knownQ, per, target], tell());
    const wrongWayRound = clean((known / otherParts) * knownParts);
    const part = knownIsFirst ? "first" : "second";
    const otherPart = knownIsFirst ? "second" : "first";
    const toGoal = wantsTotal ? `${shown(onePart)} × (${a} + ${b})` : `${shown(onePart)} × ${otherParts}`;
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: target,
      equations: [
        equation("one part = amount known ÷ its parts", ["per", "known", part], (v) => v.per * v[part] - v.known),
        wantsTotal ? equation("total = one part × all the parts", ["target", "per", "first", "second"], (v) => v.target - v.per * (v.first + v.second)) : equation("answer = one part × its parts", ["target", "per", otherPart], (v) => v.target - v.per * v[otherPart]),
      ],
      relations: relations(
        wantsTotal ? "total = (known ÷ its parts) × all the parts" : "answer = (known ÷ its parts) × the other parts",
        ["answer = known + the other parts", "Parts are not extra items. Find how big one part is first."],
        ["answer = known × the other parts", "That skips dividing by the known parts to find one part."],
        ["answer = known ÷ the other parts × the known parts", "That uses the ratio the wrong way round."],
      ),
      steps: [
        step(`${known} is ${knownParts} parts, so one part is ${shown(onePart)}.`, `${shown(known)} ÷ ${knownParts}`, onePart, unit, "per"),
        step(wantsTotal ? `Altogether there are ${a + b} parts.` : `The other side has ${otherParts} parts.`, toGoal, goal, unit, "target"),
      ],
      idea: "Equal parts: the amount you know tells you how big one part is, and that size tells you the rest.",
      hints: ["How many parts does the known amount stand for?", "How big is one part?", wantsTotal ? "How many parts are there in all?" : "How many parts does the other side have?"],
      mistakes: sensibleMistakes(
        goal,
        wantsTotal
          ? [
              mistake(onePart * otherParts, "That is only the other group. The question wants everyone altogether.", 1),
              mistake(known + a + b, "That adds the parts to the number. Find the size of one part first.", 1),
              mistake(clean((known / otherParts) * (a + b)), "That divides by the wrong group's parts. One part comes from the group you know.", 0),
            ]
          : [
              mistake(known + otherParts, "That adds the parts to the number. Find how big one part is first.", 1),
              mistake(known * otherParts, "That multiplies without finding one part first.", 1),
              mistake(wrongWayRound, "That uses the ratio the wrong way round. Match each number with its own group.", 0),
            ],
      ),
      keyWords: ["ratio", "to", "in the ratio"],
      answer: exactNumber(goal, unit, unit === "l" ? "decimal" : "whole", unit === "l" ? [] : [unit]),
      scene: {
        groups: [],
        props: propOf({ sanctuary: "paddock-fence", paint: "paint-pots", shelf: "cupboard", audience: "bar-chart", pond: "round-pond" }[frame as "pond"] as PropKind, `${a} : ${b}`),
        caption: `${first} to ${second}: ${a} : ${b}`,
        people: c.people,
      },
      diagram: {
        kind: "ratio",
        sides: [
          { label: first, parts: a, value: knownIsFirst ? shown(known) : wantsTotal ? undefined : "?" },
          { label: second, parts: b, value: knownIsFirst ? (wantsTotal ? undefined : "?") : shown(known) },
        ],
      },
    } satisfies Draft;
  },
};

/* ---------- Maps ---------- */

const SCALES = [10000, 20000, 25000, 50000, 100000, 200000];
const CM_PER_KM = 100000;

/** A length on the map in centimetres: whole, or in halves where the real distance stays within two decimals. */
function mapCentimetres(ctx: MakeContext, scale: number): number {
  const halves = scale !== 25000 && ctx.rng.float() < 0.4;
  return between(ctx.rng, 2, 24) + (halves ? 0.5 : 0);
}

const MAP_FRAMES = ["hike", "treasure", "bike-ride", "school-trip", "river"] as const;

const mapDistance: Generator = {
  id: "middle.ratio.map-to-ground",
  level: "middle",
  topic: TOPIC,
  title: "From the map to the ground",
  frames: [...MAP_FRAMES],
  frameWorlds: { river: ["rainforest"] },
  make(ctx, frame) {
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const scaleValue = ctx.rng.pick(SCALES);
    const onMap = mapCentimetres(ctx, scaleValue);
    const groundCm = onMap * scaleValue;
    const km = clean(groundCm / CM_PER_KM);
    const scale = quantity("scale", "the map scale", scaleValue, "ratio");
    const length = quantity("mapLength", "the length on the map", onMap, "cm");
    const ground = quantity("groundCm", "the real length in centimetres", groundCm, "cm", "between");
    const real = quantity("km", "the real length in kilometres", km, "km", "asked");
    const scaleText = given(scale, `1 : ${shown(scaleValue)}`);
    const tell = {
      hike: () => [para`${c.friend.run} is planning a walk on a map drawn to a scale of ${scaleText}.`, para`The path from ${w.places[0]} to ${w.places[3]} measures ${given(length)} on the map.`],
      treasure: () => [para`${c.friend.run} finds a treasure map with a scale of ${scaleText}.`, para`The treasure is ${given(length)} from the old oak tree on the map.`],
      "bike-ride": () => [para`The cycle route on ${c.local.name}'s map has a scale of ${scaleText}.`, para`${c.local.They} ${c.local.does("trace")} the route with a piece of string and ${c.local.does("measure")} ${given(length)}.`],
      "school-trip": () => [para`${c.local.name}, ${c.local.role}, hands out a map of the school trip with a scale of ${scaleText}.`, para`The coach route to ${w.places[1]} is ${given(length)} long on the map.`],
      river: () => [para`On a map with a scale of ${scaleText}, the river bend near ${w.places[2]} is ${given(length)} long.`, para`${c.friend.run} wants to know how long it really is.`],
    }[frame as "hike"];
    const question = {
      hike: para`How long is the walk on the ground, in ${asked("kilometres")}?`,
      treasure: para`How far is the treasure from the tree in real life, in ${asked("kilometres")}?`,
      "bike-ride": para`How many ${asked("kilometres")} is the real route?`,
      "school-trip": para`How far is the coach journey, in ${asked("kilometres")}?`,
      river: para`How long is the river bend in ${asked("kilometres")}?`,
    }[frame as "hike"];
    const told = withAside(ctx, [scale, length, ground, real], tell());
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: real,
      equations: [
        equation("real length (cm) = map length × scale number", ["groundCm", "mapLength", "scale"], (v) => v.groundCm - v.mapLength * v.scale),
        equation("kilometres = centimetres ÷ 100 000", ["km", "groundCm"], (v) => v.km * CM_PER_KM - v.groundCm),
      ],
      relations: relations(
        "real length = map length × scale number, then centimetres to kilometres",
        ["real length = map length ÷ scale number", "The scale 1 : n means the ground is n times bigger than the map, not smaller."],
        ["real length = map length × scale number, and that is in kilometres", "The product is in centimetres, because the map length was. Convert."],
        ["real length = map length × 1000", "The scale number matters: 1 cm on the map stands for that many centimetres."],
      ),
      steps: [
        step(`1 cm on the map is ${shown(scaleValue)} cm on the ground.`, `${shown(onMap)} × ${shown(scaleValue)}`, groundCm, "cm", "groundCm"),
        step("100 000 cm make 1 km.", `${shown(groundCm)} ÷ 100,000`, km, "km", "km"),
      ],
      idea: "A map scale of 1 : n says every length on the ground is n times its length on the map. Multiply, then change the units.",
      hints: ["What does 1 cm on this map stand for on the ground?", "Your first answer is in centimetres. How many centimetres are in a kilometre?"],
      mistakes: sensibleMistakes(km, [
        mistake(groundCm, "That is the real length in centimetres. Convert it to kilometres: 100 000 cm make 1 km.", 1),
        mistake(clean(groundCm / 1000), "That treats 1 km as 1000 cm. A kilometre is 1000 m, and a metre is 100 cm, so 100 000 cm.", 1),
        mistake(clean(groundCm / 10000), "That treats 1 km as 10 000 cm. A kilometre is 1000 m, and a metre is 100 cm, so 100 000 cm.", 1),
      ]),
      keyWords: ["scale", "map", "kilometres"],
      answer: exactNumber(km, "km", "decimal", ["km", "m"]),
      scene: {
        groups: [],
        props: [
          { kind: "map", label: `1 : ${shown(scaleValue)}` },
          ...({ hike: [{ kind: "signpost" }], "bike-ride": [{ kind: "bicycle" }], "school-trip": [{ kind: "bus" }] } as Record<string, Prop[]>)[frame] ?? [],
        ],
        caption: `scale 1 : ${shown(scaleValue)}`,
        people: c.people,
      },
      diagram: { kind: "map", distance: onMap, scale: scaleValue, unit: "cm" },
    } satisfies Draft;
  },
};

const GROUND_FRAMES = ["poster", "model-village", "garden-plan", "game-board", "postcard"] as const;

const groundToMap: Generator = {
  id: "middle.ratio.ground-to-map",
  level: "middle",
  topic: TOPIC,
  title: "From the ground to the map",
  frames: [...GROUND_FRAMES],
  make(ctx, frame) {
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const scaleValue = ctx.rng.pick(SCALES);
    const onMap = mapCentimetres(ctx, scaleValue);
    const groundCm = onMap * scaleValue;
    const km = clean(groundCm / CM_PER_KM);
    const scale = quantity("scale", "the map scale", scaleValue, "ratio");
    const real = quantity("km", "the real length in kilometres", km, "km");
    const ground = quantity("groundCm", "the real length in centimetres", groundCm, "cm", "between");
    const length = quantity("mapLength", "the length on the map", onMap, "cm", "asked");
    const scaleText = given(scale, `1 : ${shown(scaleValue)}`);
    const tell = {
      poster: () => [para`${c.friend.run} is drawing a poster map of the road ${w.at} to a scale of ${scaleText}.`, para`The road is ${given(real)} long in real life.`],
      "model-village": () => [para`${c.local.name}, ${c.local.role}, builds a model map of the track past ${w.places[1]} to a scale of ${scaleText}.`, para`The real track is ${given(real)} long.`],
      "garden-plan": () => [para`A map of the nature trail ${w.at} uses a scale of ${scaleText}.`, para`The real trail is ${given(real)} long, and ${c.friend.run} has to draw it.`],
      "game-board": () => [para`${c.friend.run} is designing the ${c.thing.name} board game whose map has a scale of ${scaleText}.`, para`The river it follows is ${given(real)} long in real life.`],
      postcard: () => [para`A postcard map of the coast path has a scale of ${scaleText}.`, para`${c.local.name} says the path is ${given(real)} long on the ground.`],
    }[frame as "poster"];
    const question = {
      poster: para`How long should the road be on the poster, in ${asked("centimetres")}?`,
      "model-village": para`How long is the model track, in ${asked("centimetres")}?`,
      "garden-plan": para`How many ${asked("centimetres")} long is the trail on the map?`,
      "game-board": para`How long should ${c.friend.run} draw the river, in ${asked("centimetres")}?`,
      postcard: para`How long is the path on the postcard map, in ${asked("centimetres")}?`,
    }[frame as "poster"];
    const told = withAside(ctx, [scale, real, ground, length], tell());
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: length,
      equations: [
        equation("centimetres = kilometres × 100 000", ["groundCm", "km"], (v) => v.groundCm - v.km * CM_PER_KM),
        equation("real length (cm) = map length × scale number", ["groundCm", "mapLength", "scale"], (v) => v.groundCm - v.mapLength * v.scale),
      ],
      relations: relations(
        "map length = real length (in cm) ÷ scale number",
        ["map length = real length × scale number", "The map is smaller than the ground, so divide by the scale."],
        ["map length = real length (in km) ÷ scale number", "Change the kilometres to centimetres first, so both sides are in the same unit."],
        ["map length = real length × 1000 ÷ scale number", "A kilometre is 100 000 cm, not 1000 cm."],
      ),
      steps: [
        step("Change kilometres to centimetres: 1 km is 100 000 cm.", `${shown(km)} × 100,000`, groundCm, "cm", "groundCm"),
        step(`The map is ${shown(scaleValue)} times smaller than the ground.`, `${shown(groundCm)} ÷ ${shown(scaleValue)}`, onMap, "cm", "mapLength"),
      ],
      idea: "Going from the ground to the map, divide by the scale number: the map is that many times smaller. Make the units match first.",
      hints: ["Put the real length in centimetres first.", "Is the map length bigger or smaller than the real length? Then multiply or divide."],
      mistakes: sensibleMistakes(onMap, [
        mistake(clean((km * 10000) / scaleValue), "That uses 10 000 cm for a kilometre. A kilometre is 1000 m, and each metre is 100 cm.", 0),
        mistake(clean((km * 1000) / scaleValue), "That treats 1 km as 1000 cm. A kilometre is 100 000 cm.", 0),
        mistake(clean((km * 100) / scaleValue), "That treats 1 km as 100 cm. A kilometre is 100 000 cm.", 0),
      ]),
      keyWords: ["scale", "map", "centimetres"],
      answer: exactNumber(onMap, "cm", "decimal", ["cm", "mm"]),
      scene: {
        groups: [],
        props: [
          { kind: "map", label: `1 : ${shown(scaleValue)}` },
          ...({ hike: [{ kind: "signpost" }], "bike-ride": [{ kind: "bicycle" }], "school-trip": [{ kind: "bus" }] } as Record<string, Prop[]>)[frame] ?? [],
        ],
        caption: `scale 1 : ${shown(scaleValue)}`,
        people: c.people,
      },
      diagram: { kind: "map", distance: km, scale: scaleValue, unit: "km" },
    } satisfies Draft;
  },
};

/* ---------- Speed, distance and time ---------- */

const PACE_FRAMES: Record<string, { speeds: number[]; wantsTime: boolean }> = {
  walk: { speeds: [3, 4, 5, 6], wantsTime: false },
  cycle: { speeds: [12, 15, 18, 20, 24], wantsTime: false },
  ferry: { speeds: [8, 10, 12, 16], wantsTime: false },
  bus: { speeds: [30, 40, 45, 60], wantsTime: true },
  express: { speeds: [60, 80, 90, 100, 120], wantsTime: true },
};

const FIRST_TIMES = [0.5, 1, 1.5, 2, 2.5, 3, 4];
const SECOND_TIMES = [1, 1.5, 2.5, 3, 3.5, 4, 5, 6];

const steadyPace: Generator = {
  id: "middle.ratio.steady-pace",
  level: "middle",
  topic: TOPIC,
  title: "At a steady pace",
  frames: Object.keys(PACE_FRAMES),
  make(ctx, frame) {
    const { speeds, wantsTime } = PACE_FRAMES[frame];
    const c = castFor(ctx);
    const w = worldOf(ctx.world);
    const speed = ctx.rng.pick(speeds);
    const firstTime = ctx.rng.pick(FIRST_TIMES);
    const secondTime = ctx.rng.pick(SECOND_TIMES.filter((t) => t !== firstTime));
    const firstDistance = speed * firstTime;
    const secondDistance = speed * secondTime;
    const d1 = quantity("d1", "the first distance", firstDistance, "km");
    const t1 = quantity("t1", "the first time", firstTime, "h");
    const pace = quantity("pace", "the speed", speed, "kmh", "between");
    const d2 = quantity("d2", "the second distance", secondDistance, "km", wantsTime ? "given" : "asked");
    const t2 = quantity("t2", "the second time", secondTime, "h", wantsTime ? "asked" : "given");
    const first = given(d1);
    const firstHours = given(t1, hoursText(firstTime));
    const secondHours = given(t2, hoursText(secondTime));
    const tell = {
      walk: () => [
        para`On Saturday, ${c.friend.run} walks at a steady pace and covers ${first} in ${firstHours}.`,
        para`On Sunday ${c.friend.they} ${c.friend.does("keep")} the same pace for ${secondHours}.`,
      ],
      cycle: () => [
        para`${c.local.name}, ${c.local.role}, cycles ${first} in ${firstHours} along the road past ${w.places[0]}.`,
        para`The next day ${c.local.they} ${c.local.does("ride")} at exactly the same speed for ${secondHours}.`,
      ],
      ferry: () => [
        para`The ${c.thing.name} ferry covers ${first} of river in ${firstHours}.`,
        para`On the long run it keeps that speed for ${secondHours}.`,
      ],
      bus: () => [
        para`The number 9 bus travels ${first} in ${firstHours} at a steady speed.`,
        para`${c.friend.run} wants to ride ${given(d2)} at that same speed.`,
      ],
      express: () => [
        para`The ${c.thing.name} Express train rushes ${first} in ${firstHours}.`,
        para`It will keep the same speed for a trip of ${given(d2)} to ${w.places[1]}.`,
      ],
    }[frame as "walk"];
    const question = {
      walk: para`How far ${c.friend.ask(false)} walk on ${asked("Sunday")}?`,
      cycle: para`How far ${c.local.ask(false)} ${asked("ride")} on the second day?`,
      ferry: para`How far does the ferry ${asked("go")} on the long run?`,
      bus: para`How many ${asked("hours")} will the ride take?`,
      express: para`How many ${asked("hours")} will the trip take?`,
    }[frame as "walk"];
    const told = withAside(ctx, [d1, t1, pace, d2, t2], tell());
    const target = wantsTime ? t2 : d2;
    const target0 = target.value;
    const axis = wantsTime
      ? { to: Math.ceil((Math.max(firstDistance, secondDistance) * 1.1) / 10) * 10, marks: [{ at: firstDistance, label: hoursText(firstTime), ref: "d1" }, { at: secondDistance, label: "? hours", ref: "d2" }] }
      : { to: Math.ceil(Math.max(firstTime, secondTime) * 1.1), marks: [{ at: firstTime, label: `${shown(firstDistance)} km`, ref: "t1" }, { at: secondTime, label: "? km", ref: "t2" }] };
    return {
      story: told.story,
      question,
      quantities: told.quantities,
      asked: target,
      equations: [
        equation("speed = distance ÷ time", ["pace", "d1", "t1"], (v) => v.pace * v.t1 - v.d1),
        equation("distance = speed × time", ["d2", "pace", "t2"], (v) => v.d2 - v.pace * v.t2),
      ],
      relations: relations(
        wantsTime ? "time = distance ÷ speed, with the speed found from the first trip" : "distance = speed × time, with the speed found from the first trip",
        wantsTime ? ["time = distance × speed", "Multiplying gives a distance, not a time: dividing the distance by the speed gives the time."] : ["distance = first distance + the extra hours", "Hours can't be added to kilometres. Scale the distance with the time."],
        wantsTime ? ["time = first time + the extra distance", "Kilometres can't be added to hours."] : ["distance = first distance × second time", "That skips dividing by the first time to find the speed."],
      ),
      steps: [
        step("Same pace means the same speed: distance ÷ time.", `${shown(firstDistance)} ÷ ${shown(firstTime)}`, speed, "kmh", "pace"),
        wantsTime ? step("Time is the distance divided by the speed.", `${shown(secondDistance)} ÷ ${shown(speed)}`, secondTime, "h", "t2") : step("Distance is the speed times the time.", `${shown(speed)} × ${shown(secondTime)}`, secondDistance, "km", "d2"),
      ],
      idea: "A steady pace keeps distance and time in proportion: find the speed from the first trip, then use it for the second.",
      hints: ["What speed does the first trip show?", wantsTime ? "Distance ÷ speed gives the time." : "Speed × time gives the distance."],
      mistakes: sensibleMistakes(
        target0,
        wantsTime
          ? [mistake(speed, "That is the speed. The question asks how long the trip takes.", 1), mistake(clean(secondDistance / firstDistance), "That is how many times further the second trip is. Multiply it by the time of the first trip.", 1), mistake(clean((firstDistance * firstTime) / secondDistance), "That scales the wrong way round: a longer trip takes longer, not less.", 1), mistake(clean(firstTime + (secondDistance - firstDistance)), "That adds kilometres to hours. Use the speed to turn distance into time.", 1)]
          : [mistake(speed, "That is the speed. The question asks how far, so multiply it by the time.", 1), mistake(clean(firstDistance + (secondTime - firstTime)), "That adds hours to kilometres. Use the speed to turn time into distance.", 1), mistake(clean(firstDistance * secondTime), "That skips dividing by the first time to find the speed.", 0), mistake(clean(secondTime / firstTime), "That is how many times longer the second trip lasts. Multiply it by the first distance.", 1), mistake(clean((firstDistance * firstTime) / secondTime), "That scales the wrong way round: more time covers more ground, not less.", 1)],
      ),
      keyWords: ["steady", "same", "speed", "pace"],
      answer: exactNumber(target0, wantsTime ? "h" : "km", "decimal", []),
      scene: {
        groups: [],
        props: propOf({ walk: "signpost", cycle: "bicycle", ferry: "ferry", bus: "bus", express: "train" }[frame as "walk"] as PropKind, `${shown(firstDistance)} km`),
        caption: `${shown(firstDistance)} km in ${hoursText(firstTime)}`,
        people: c.people,
      },
      diagram: { kind: "number-line", from: 0, to: axis.to, marks: axis.marks, jumps: [{ from: 0, to: wantsTime ? firstDistance : firstTime, label: wantsTime ? hoursText(firstTime) : `${shown(firstDistance)} km` }] },
    } satisfies Draft;
  },
};

/* ---------- Best buy ---------- */

const PACK_PAIRS = [[4, 6], [6, 10], [4, 10], [6, 8], [3, 4], [5, 6], [8, 12], [4, 5], [10, 12]];

const lcm = (a: number, b: number): number => {
  const gcd = (x: number, y: number): number => (y === 0 ? x : gcd(y, x % y));
  return (a * b) / gcd(a, b);
};

const BUY_FRAMES = ["stall", "two-shops", "catalogue", "party", "workshop"] as const;

const bestBuy: Generator = {
  id: "middle.ratio.best-buy",
  level: "middle",
  topic: TOPIC,
  title: "The best buy",
  frames: [...BUY_FRAMES],
  make(ctx, frame) {
    const cents = centsOf(ctx);
    const whole = wholesOf(ctx);
    const c = castFor(ctx, { smallThing: true });
    const w = worldOf(ctx.world);
    const [sizeA, sizeB] = ctx.rng.shuffle(ctx.rng.pick(PACK_PAIRS));
    const needed = lcm(sizeA, sizeB) * (ctx.rng.float() < 0.3 ? 2 : 1);
    const perItemA = between(ctx.rng, 25, 90);
    const perItemB = ctx.rng.pick(Array.from({ length: 66 }, (_, i) => i + 25).filter((u) => Math.abs(u - perItemA) >= 3));
    const priceA = sizeA * perItemA;
    const priceB = sizeB * perItemB;
    const costA = (needed / sizeA) * priceA;
    const costB = (needed / sizeB) * priceB;
    const saved = Math.abs(costA - costB);
    const packA = quantity("sizeA", "the items in the first pack", sizeA, "item");
    const pricePackA = quantity("priceA", "the price of the first pack", priceA, cents);
    const packB = quantity("sizeB", "the items in the second pack", sizeB, "item");
    const pricePackB = quantity("priceB", "the price of the second pack", priceB, cents);
    const want = quantity("need", "the items needed", needed, "item");
    const packsA = quantity("packsA", "the first packs needed", needed / sizeA, "item", "between");
    const packsB = quantity("packsB", "the second packs needed", needed / sizeB, "item", "between");
    const totalA = quantity("costA", "the cost with the first pack", costA, cents, "between");
    const totalB = quantity("costB", "the cost with the second pack", costB, cents, "between");
    const gap = quantity("saving", "the saving", saved, cents, "asked");
    const plural1 = c.thing.plural;
    const packText = (size: Quantity, price: Quantity) => [given(size, `${size.value} ${plural1}`), " for ", priceRun(ctx, price)];
    const tell = {
      stall: () => [
        para`A stall ${w.at} sells ${plural1} in two ways: packs of ${packText(packA, pricePackA)}, or packs of ${packText(packB, pricePackB)}.`,
        para`${c.friend.run} needs exactly ${given(want, `${needed} ${plural1}`)}.`,
      ],
      "two-shops": () => [
        para`Shop one sells ${plural1} in packs of ${packText(packA, pricePackA)}. Shop two has packs of ${packText(packB, pricePackB)}.`,
        para`${c.friend.run} has to buy exactly ${given(want, `${needed} ${plural1}`)}, and wants to spend as little as possible.`,
      ],
      catalogue: () => [
        para`The catalogue lists a small pack of ${packText(packA, pricePackA)} and a big pack of ${packText(packB, pricePackB)}.`,
        para`${c.local.name}, ${c.local.role}, needs ${given(want, `${needed} ${plural1}`)} and will buy one kind of pack only.`,
      ],
      party: () => [
        para`For the party ${w.at}, ${c.friend.run} wants ${given(want, `${needed} ${plural1}`)}.`,
        para`They come in packs of ${packText(packA, pricePackA)} or packs of ${packText(packB, pricePackB)}. ${c.friend.They} will buy only one kind.`,
      ],
      workshop: () => [
        para`${c.local.name}, ${c.local.role}, orders ${given(want, `${needed} ${plural1}`)} for the workshop.`,
        para`The supplier offers packs of ${packText(packA, pricePackA)} and packs of ${packText(packB, pricePackB)}. Only one kind may be ordered.`,
      ],
    }[frame as "stall"];
    const told = withAside(ctx, [packA, pricePackA, packB, pricePackB, want, packsA, packsB, totalA, totalB, gap], tell());
    const wholeA = toWhole(priceA);
    const wholeB = toWhole(priceB);
    const dearer = Math.max(costA, costB);
    const cheaper = Math.min(costA, costB);
    return {
      story: told.story,
      question: para`How much ${asked("less")} does the cheaper way cost than the dearer way?`,
      quantities: told.quantities,
      asked: gap,
      equations: [
        equation("packs of the first = needed ÷ items in a pack", ["packsA", "need", "sizeA"], (v) => v.packsA * v.sizeA - v.need),
        equation("packs of the second = needed ÷ items in a pack", ["packsB", "need", "sizeB"], (v) => v.packsB * v.sizeB - v.need),
        equation("cost of the first = packs × price", ["costA", "packsA", "priceA"], (v) => v.costA - v.packsA * v.priceA),
        equation("cost of the second = packs × price", ["costB", "packsB", "priceB"], (v) => v.costB - v.packsB * v.priceB),
        equation("saving = the difference between the two costs", ["saving", "costA", "costB"], (v) => v.saving - Math.abs(v.costA - v.costB)),
      ],
      relations: relations(
        "saving = cost of one way − cost of the other, for the same number of items",
        ["saving = difference between the two pack prices", "The packs hold different numbers of items, so compare the cost for the same number of items."],
        ["saving = the cheaper cost", "That is what the cheaper way costs, not how much less it is."],
        ["saving = the difference in items × price", "Packs differ in size and in price. Work out both whole costs first."],
      ),
      steps: [
        step(`${needed} ÷ ${sizeA} packs of the first kind.`, `${needed} ÷ ${sizeA}`, needed / sizeA, "item", "packsA"),
        step("Cost of those packs.", `${needed / sizeA} × ${shown(wholeA)}`, toWhole(costA), whole, "costA"),
        step(`${needed} ÷ ${sizeB} packs of the second kind.`, `${needed} ÷ ${sizeB}`, needed / sizeB, "item", "packsB"),
        step("Cost of those packs.", `${needed / sizeB} × ${shown(wholeB)}`, toWhole(costB), whole, "costB"),
        step("Subtract the cheaper cost from the dearer one.", `${shown(toWhole(dearer))} − ${shown(toWhole(cheaper))}`, toWhole(saved), whole, "saving"),
      ],
      idea: "To compare deals, compare the cost of the same number of items: find both costs, then the gap.",
      hints: ["The packs are different sizes. How many of each would be needed for the same number of items?", "Work out the total cost each way, then compare."],
      mistakes: sensibleMistakes(saved, [
        mistake(Math.abs(priceA - priceB), "That compares the pack prices, but the packs hold different numbers of items.", 4),
        mistake(cheaper, "That is what the cheaper way costs. The question asks how much less it is than the dearer way.", 4),
        mistake(dearer, "That is what the dearer way costs. The question asks for the gap between the two ways.", 4),
      ]),
      keyWords: ["packs", "exactly", "only one kind"],
      answer: exactNumber(saved, cents, "money"),
      scene: {
        groups: [
          { object: c.thing.id, label: c.thing.name, count: sizeA, arrangement: "boxes" },
          { object: c.thing.id, label: c.thing.name, count: sizeB, arrangement: "boxes" },
        ],
        props: propOf({ stall: "price-tag", "two-shops": "shopping-bag", catalogue: "price-tag", party: "shopping-bag", workshop: "receipt" }[frame as "stall"] as PropKind, money(priceA, ctx.currency, true)),
        caption: `packs of ${sizeA} and ${sizeB}`,
        people: c.people,
      },
      diagram: {
        kind: "ratio",
        sides: [
          { label: `pack of ${sizeA}`, parts: sizeA, value: money(priceA, ctx.currency, true) },
          { label: `pack of ${sizeB}`, parts: sizeB, value: money(priceB, ctx.currency, true) },
        ],
      },
    } satisfies Draft;
  },
};

export const RATIO: Generator[] = [recipe, shareTotal, otherShare, mapDistance, groundToMap, steadyPace, bestBuy];
