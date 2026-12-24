import { asked, between, castFor, equation, given, key, mistake, para, quantity, relations } from "../../author";
import { money } from "../../numbers";
import type { Answer, Draft, Generator, MakeContext, Paragraph, Prop, Quantity } from "../../types";
import type { UnitId } from "../../units";
import type { WorldId } from "../../worlds";
import { worldOf } from "../../worlds";
import { capitalise } from "../../words";
import { plausibleMistakes, reads, withinOnePercent, worked } from "./linear-simultaneous";

/*
 * Quadratics at their turning point: something thrown or launched (when it
 * lands, how high it gets, how long it stays above a level), a stall whose
 * takings rise and then fall as the price goes up, and a pen against a wall
 * whose area is greatest at one width. The flights and the best price are
 * worked by completing the square, so the top is read straight off the
 * rewritten formula.
 */

const TOPIC = "quadratics";

/** Half of g: the number in front of t² when height is in metres and time in seconds. */
const HALF_G = 4.9;

type FlightMode = "lands" | "top" | "above";

type Run = Paragraph[number];

type Flight = {
  worlds: WorldId[];
  speed: [number, number];
  start: [number, number];
  prop: Prop["kind"];
  /** The thing that flies, as the story names it. */
  thing: string;
  opening: (at: string, who: Run) => Paragraph;
};

const FLIGHTS: Record<"toss" | "rocket", Flight> = {
  toss: {
    worlds: ["farm", "school", "harbour", "football", "market", "circus", "rainforest", "construction"],
    speed: [8, 20],
    start: [3, 24],
    prop: "launched-ball",
    thing: "ball",
    opening: (at, who) => para`${at}, ${who} tosses a ball straight up from a high window.`,
  },
  rocket: {
    worlds: ["school", "football", "farm", "space-station", "laboratory", "rainforest"],
    speed: [18, 42],
    start: [1, 6],
    prop: "rocket",
    thing: "rocket",
    opening: (at, who) => para`${at}, ${who} launches a water rocket straight up from a stand.`,
  },
};

function flightDraft(ctx: MakeContext, frame: "toss" | "rocket"): Draft {
  const { rng } = ctx;
  const f = FLIGHTS[frame];
  const c = castFor(ctx);
  const at = capitalise(worldOf(ctx.world).at);
  const mode: FlightMode = rng.pick(["lands", "top", "above"]);
  const speed = between(rng, f.speed[0], f.speed[1]);
  const start = between(rng, f.start[0], f.start[1]);
  const topTime = speed / (2 * HALF_G);
  const rise = (speed * speed) / (4 * HALF_G);

  const startQ = quantity("start", "height at the start", start, "m");
  const speedQ = quantity("speed", "the t term's number", speed, "ratio");
  const aside = frame === "toss" ? quantity("mass", "mass of the ball", between(rng, 10, 50) / 100, "kg", "distractor") : quantity("tank", "size of the bottle", between(rng, 1, 3), "l", "distractor");
  const asideLine = frame === "toss" ? para`The ball has a mass of ${given(aside)}.` : para`The rocket is made from a ${given(aside, `${aside.value} litre`)} bottle.`;
  const formula = para`Ignoring the air, its height h, in metres, t seconds later is h = ${given(startQ, reads(start))} + ${given(speedQ, reads(speed))}t − ${HALF_G}t².`;
  const story = [f.opening(at, c.friend.run), formula, asideLine];
  return flightByMode(ctx, mode, { frame, speed, start, c, aside, startQ, speedQ, topTime, rise, peak: start + rise, f }, story);
}

type FlightCommon = {
  frame: "toss" | "rocket";
  speed: number;
  start: number;
  c: ReturnType<typeof castFor>;
  aside: Quantity;
  startQ: Quantity;
  speedQ: Quantity;
  topTime: number;
  rise: number;
  peak: number;
  f: Flight;
};

function flightByMode(ctx: MakeContext, mode: FlightMode, k: FlightCommon, story: Paragraph[]): Draft {
  const { speed, start, startQ, speedQ, frame } = k;
  const { rng } = ctx;
  const thing = k.f.thing;
  const [u, h0, a] = [reads(speed), reads(start), reads(HALF_G)];
  const curveExpr = `${h0} + ${u}x − ${a}x^2`;
  const landing = (speed + Math.sqrt(speed * speed + 4 * HALF_G * start)) / (2 * HALF_G);
  const reach = Math.ceil(landing * 1.1);
  const top = Math.ceil(k.peak * 1.15);
  const startPoint = { x: 0, y: start, label: `${h0} m`, ref: "start" };
  const finish = (parts: Omit<Draft, "answer" | "story" | "scene">, answer: Answer): Draft => ({
    ...parts,
    story,
    answer,
    scene: { groups: [], props: [{ kind: k.f.prop, label: `${h0} m` }], caption: `Thrown up at ${u} m/s from ${h0} m`, people: k.c.people },
  });
  const baseQuantities = [startQ, speedQ, k.aside];

  if (mode === "lands") {
    const disc = speed * speed + 4 * HALF_G * start;
    const discQ = quantity("disc", "b² − 4ac", disc, "ratio", "between");
    const time = quantity("landing", "time until it lands", landing, "s", "asked");
    const d = reads(disc + 1e-9);
    const steps = [
      worked(
        `It lands when the height is 0, so ${h0} + ${u}t − ${a}t² = 0. Put it as ${a}t² − ${u}t − ${h0} = 0 and work out b² − 4ac.`,
        `b² − 4ac = (−${u})² − 4 × ${a} × (−${h0}) = ${u}² + 4 × ${a} × ${h0}`,
        `${u}^2 + 4 × ${a} × ${h0}`,
        disc,
        "ratio",
        "disc",
        [
          [`${u}^2 − 4 × ${a} × ${h0}`, `The c in the formula is −${h0}, so −4ac adds.`],
          [`${u}^2 + ${a} × ${h0}`, "The 4 in 4ac has been left out."],
        ],
      ),
      worked(`Use the quadratic formula. The root with the minus sign is a time before the throw, so take the plus.`, `t = (${u} + √${d}) ÷ (2 × ${a})`, `(${u} + √${d}) ÷ (2 × ${a})`, landing, "s", "landing", [
        [`(${u} + √${d}) ÷ ${a}`, `The formula divides by 2a, so by 2 × ${a}.`],
        [`(${u} − √${d}) ÷ (2 × ${a})`, "The minus root is negative: a time before the throw."],
        [`(${u} + ${d}) ÷ (2 × ${a})`, "The square root is needed, not the number inside it."],
      ]),
    ];
    const returns = speed / HALF_G;
    return finish(
      {
        question: para`How many seconds after ${frame === "toss" ? `it leaves ${k.c.friend.their} hand` : "the launch"} does the ${thing} ${asked("land")}, to 2 decimal places?`,
        quantities: [...baseQuantities, discQ, time],
        asked: time,
        equations: [
          equation("b² − 4ac = speed term² + 4 × start × 4.9", ["disc", "speed", "start"], (v) => v.disc - v.speed ** 2 - 4 * HALF_G * v.start),
          equation("height = start + speed term × t − 4.9t² = 0 when it lands", ["start", "speed", "landing"], (v) => v.start + v.speed * v.landing - HALF_G * v.landing ** 2),
        ],
        relations: relations(
          `it lands when the height is 0: ${h0} + ${u}t − ${a}t² = 0`,
          [`it lands when the height is back to ${h0}: ${h0} + ${u}t − ${a}t² = ${h0}`, `The ground is height 0. ${h0} m is only where it began.`],
          [`it lands when t = ${u} ÷ (2 × ${a})`, "That is the time of the highest point, not of the landing."],
        ),
        steps,
        idea: "It lands when its height is zero. Set the height formula to zero and solve the quadratic; the positive root is the landing time, the negative one is before the throw.",
        hints: ["What is the height when it hits the ground?", "Set the height formula equal to that and rearrange so one side is zero.", "Use the quadratic formula. One of its two answers is a time before the throw."],
        mistakes: plausibleMistakes(
          landing,
          [
            mistake((speed + Math.sqrt(disc)) / HALF_G, "That forgets the 2 in 2a at the bottom of the formula.", 1),
            mistake(speed / (2 * HALF_G), "That is the time of the highest point, not of the landing.", 1),
            mistake(returns, `That is when it is back at the height ${h0} m it was thrown from. It still has ${h0} m to fall.`, 1),
            mistake((speed + disc) / (2 * HALF_G), "The square root is needed, not the number inside it.", 1),
          ],
          2,
        ),
        keyWords: ["height", "t seconds"],
        diagram: { kind: "graph", x: { from: 0, to: reach, label: "time (s)" }, y: { from: 0, to: top, label: "height (m)" }, curves: [{ expr: curveExpr, label: "height", ref: "start" }], points: [startPoint, { x: landing, y: 0, label: "?", ref: "landing" }] },
      },
      withinOnePercent(landing, "s", 2),
    );
  }

  if (mode === "top") {
    const timeQ = quantity("topTime", "time of the highest point", k.topTime, "s", "between");
    const high = quantity("peak", "greatest height", k.peak, "m", "asked");
    const t = reads(k.topTime);
    return finish(
      {
        question: para`What is the ${asked("greatest height")} the ${thing} reaches above the ground, in metres, to 1 decimal place?`,
        quantities: [...baseQuantities, timeQ, high],
        asked: high,
        equations: [
          equation("2 × 4.9 × time of the top = speed term", ["topTime", "speed"], (v) => 2 * HALF_G * v.topTime - v.speed),
          equation("greatest height = start + 4.9 × (time of the top)²", ["peak", "start", "topTime"], (v) => v.peak - v.start - HALF_G * v.topTime ** 2),
        ],
        relations: relations(
          `h = ${h0} + ${a}t*² − ${a}(t − t*)², so the top is ${h0} + ${a}t*², with t* = ${u} ÷ (2 × ${a})`,
          [`the top is where h = 0`, "Height 0 is the ground. The highest point is where the squared term is at its smallest."],
          [`the top is ${u} ÷ (2 × ${a})`, "That is when the top is reached, not how high it is."],
        ),
        steps: [
          worked(
            "Complete the square. The height is greatest when the squared bracket is zero, which is half-way between the times it is at ground level.",
            `h = ${h0} + ${u}t − ${a}t² = ${h0} + ${a}t*² − ${a}(t − t*)², where t* = ${u} ÷ (2 × ${a})`,
            `${u} ÷ (2 × ${a})`,
            k.topTime,
            "s",
            "topTime",
            [
              [`${u} ÷ ${a}`, `The bracket is (t − t*) with t* = ${u} ÷ (2 × ${a}), so the 2 stays.`],
              [`(2 × ${a}) ÷ ${u}`, "That is upside down."],
            ],
          ),
          worked("At t* the squared bracket is zero, so what is left is the start plus 4.9t*².", `greatest height = ${h0} + ${a} × t*²`, `${h0} + ${a} × ${t}^2`, k.peak, "m", "peak", [
            [`${a} × ${t}^2`, "That leaves out the starting height. It is only how far the top is above the start."],
            [`${h0} + ${a} × ${t}`, "The time is squared before it is multiplied."],
          ]),
        ],
        idea: "Write the height as a number minus 4.9 times a squared bracket. The bracket is never negative, so the height is greatest when it is zero, and the number left over is the greatest height.",
        hints: ["Which part of the height formula can only take height away?", "Rewrite it as a bracket squared, so you can see when that part is zero.", "When the bracket is zero, what is the height?"],
        mistakes: plausibleMistakes(
          k.peak,
          [
            mistake(k.rise, "That is how far it rises above the start. Add the starting height.", 1),
            mistake(start + (speed * speed) / (2 * HALF_G), "That divides by 9.8 where 19.6 belongs: the top is the start plus u² ÷ (4 × 4.9).", 1),
            mistake(start + HALF_G * k.topTime, "The time has to be squared before it is multiplied by 4.9.", 1),
          ],
          1,
        ),
        keyWords: ["height", "t seconds"],
        diagram: { kind: "graph", x: { from: 0, to: reach, label: "time (s)" }, y: { from: 0, to: top, label: "height (m)" }, curves: [{ expr: curveExpr, label: "height", ref: "start" }], points: [startPoint, { x: k.topTime, y: k.peak, label: "?", ref: "peak" }] },
      },
      withinOnePercent(k.peak, "m", 1),
    );
  }

  // Above a level: how long between the two times the height is that level.
  let level = start;
  for (let tries = 0; tries < 50; tries++) {
    level = Math.round((start + k.rise * (0.35 + 0.5 * rng.float())) * 10) / 10;
    if (level > start + 1 && level < k.peak - 1) break;
  }
  const levelQ = quantity("level", "the level", level, "m");
  const disc = speed * speed - 4 * HALF_G * (level - start);
  const discQ = quantity("disc", "b² − 4ac", disc, "ratio", "between");
  const stay = Math.sqrt(disc) / HALF_G;
  const stayQ = quantity("stay", "time above the level", stay, "s", "asked");
  const l = reads(level);
  const d = reads(disc + 1e-9);
  const story2 = [...story.slice(0, 2), para`${capitalise(thing)} spotters can only see it while it is above ${given(levelQ)}.`, story[2]];
  return {
    story: story2,
    question: para`For how many ${asked("seconds")} is the ${thing} higher than that, to 2 decimal places?`,
    quantities: [...baseQuantities, levelQ, discQ, stayQ],
    asked: stayQ,
    equations: [
      equation("b² − 4ac = speed term² − 4 × 4.9 × (level − start)", ["disc", "speed", "level", "start"], (v) => v.disc - v.speed ** 2 + 4 * HALF_G * (v.level - v.start)),
      equation("(4.9 × time above)² = b² − 4ac", ["stay", "disc"], (v) => (HALF_G * v.stay) ** 2 - v.disc),
    ],
    relations: relations(
      `it is at the level when ${h0} + ${u}t − ${a}t² = ${l}; the time above is the gap between the two roots`,
      [`the time above is the larger root`, "The larger root is when it comes back down through the level, counted from the throw. The time above is the gap between the two roots."],
      [`it is above the level when ${h0} + ${u}t − ${a}t² = 0`, "That is the ground, not the level."],
    ),
    steps: [
      worked(
        `It is at the level when ${h0} + ${u}t − ${a}t² = ${l}. Put it as ${a}t² − ${u}t + ${reads(level - start)} = 0 and work out b² − 4ac.`,
        `b² − 4ac = (−${u})² − 4 × ${a} × ${reads(level - start)} = ${u}² − 4 × ${a} × ${reads(level - start)}`,
        `${u}^2 − 4 × ${a} × ${reads(level - start)}`,
        disc,
        "ratio",
        "disc",
        [
          [`${u}^2 + 4 × ${a} × ${reads(level - start)}`, "The c in the formula is the level minus the start, which is taken from b², not added."],
          [`${u}^2 − 4 × ${a} × ${l}`, `The start ${h0} m has to come off the level first, since c is the level minus the start.`],
        ],
      ),
      worked(
        "The two times are (u ± √(b² − 4ac)) ÷ (2 × 4.9). The thing is above the level between them, so the time above is the gap: 2√(b² − 4ac) ÷ (2 × 4.9).",
        `time above = ((${u} + √${d}) − (${u} − √${d})) ÷ (2 × ${a}) = √${d} ÷ ${a}`,
        `√${d} ÷ ${a}`,
        stay,
        "s",
        "stay",
        [
          [`√${d} ÷ (2 × ${a})`, "That is only the time from the top down to the level. It is above the level on the way up as well, so double it."],
          [`${d} ÷ ${a}`, "The square root is needed, not the number inside it."],
        ],
      ),
    ],
    idea: "It is at the level at two times, going up and coming down. It is above the level in between, so the time above is the gap between the two roots of the quadratic.",
    hints: ["It passes the level twice. When?", "Set the height formula equal to the level and use the quadratic formula for both roots.", "Take the smaller root from the larger one."],
    mistakes: plausibleMistakes(
      stay,
      [
        mistake(Math.sqrt(disc) / (2 * HALF_G), "That is only the time from the top down to the level. It is above the level on the way up as well, so double it.", 1),
        mistake((speed + Math.sqrt(disc)) / (2 * HALF_G), "That is when it comes back down through the level, counted from the throw. The time above is the gap between the two times.", 1),
        mistake(disc / HALF_G, "The square root is needed, not the number inside it.", 1),
      ],
      2,
    ),
    keyWords: ["height", "above"],
    answer: withinOnePercent(stay, "s", 2),
    scene: { groups: [], props: [{ kind: k.f.prop, label: `${h0} m` }], caption: `Thrown up at ${u} m/s from ${h0} m`, people: k.c.people },
    diagram: {
      kind: "graph",
      x: { from: 0, to: reach, label: "time (s)" },
      y: { from: 0, to: top, label: "height (m)" },
      curves: [{ expr: curveExpr, label: "height", ref: "start" }, { expr: l, label: `${l} m`, ref: "level", dashed: true }],
      points: [startPoint, { x: (speed - Math.sqrt(disc)) / (2 * HALF_G), y: level, label: "up", ref: "stay" }, { x: (speed + Math.sqrt(disc)) / (2 * HALF_G), y: level, label: "time between = ?", ref: "stay" }],
    },
  };
}

/* ---------- A stall's best price ---------- */

const GOODS: Partial<Record<WorldId, string>> = {
  bakery: "iced buns",
  market: "woollen scarves",
  school: "pencil cases",
  circus: "programmes",
  "music-hall": "programmes",
  football: "match scarves",
  harbour: "postcards",
  farm: "jars of honey",
  kitchen: "jars of chutney",
};

function stallDraft(ctx: MakeContext): Draft {
  const { rng } = ctx;
  const c = castFor(ctx);
  const at = capitalise(worldOf(ctx.world).at);
  const currency = ctx.currency === "pound" ? "pound" : "dollar";
  // Money is held in cents or pence, as the rest of the book does; the working is written in dollars or pounds.
  const minor: UnitId = currency === "pound" ? "penny" : "cent";
  const goods = GOODS[ctx.world] ?? "postcards";
  const slope = rng.pick([5, 10, 15, 20, 25]);
  const best = between(rng, 4, 18) / 2;
  const demand = 2 * slope * best;
  const most = slope * best * best;
  const askPrice = rng.float() < 0.5;
  const shownMoney = (v: number) => money(Math.round(v * 100), currency, true);

  const demandQ = quantity("demand", "the number term", demand, "item");
  const slopeQ = quantity("slope", "fewer sold for each extra unit of price", slope, "ratio");
  const width = quantity("width", "width of the stall", between(rng, 3, 8) / 2, "m", "distractor");
  const bestQ = quantity("bestPrice", "price with the most takings", best * 100, minor, askPrice ? "asked" : "between");
  const mostQ = quantity("takings", "the most the stall can take", most * 100, minor, "asked");
  const target = askPrice ? bestQ : mostQ;
  const [n, k] = [reads(demand), reads(slope)];
  const b = reads(best);

  const story = [
    para`${capitalise(at)}, ${c.friend.run} runs a stall selling ${goods}. The stall is ${given(width)} wide.`,
    para`Each day the number sold is ${given(demandQ, n)} − ${given(slopeQ, k)}p, where p is the ${key("price")} of one in ${currency === "dollar" ? "dollars" : "pounds"}. So the takings each day are p × (${n} − ${k}p).`,
  ];
  const stepOne = worked(
    "Complete the square. The takings are greatest when the squared bracket is zero, which is when the price is half-way to the price at which nothing sells.",
    `takings = p(${n} − ${k}p) = −${k}(p − ${n} ÷ (2 × ${k}))² + ${n}² ÷ (4 × ${k}), so the best price is ${n} ÷ (2 × ${k})`,
    `${n} ÷ (2 × ${k})`,
    best,
    currency,
    "bestPrice",
    [
      [`${n} ÷ ${k}`, "That is the price at which nobody buys. The best price is half-way to it."],
      [`${n} ÷ 2`, `The ${k} in front of p has to be part of the divisor: ${n} ÷ (2 × ${k}).`],
    ],
  );
  const steps = askPrice
    ? [stepOne]
    : [
        stepOne,
        worked("Put that price into the takings formula.", `takings = p × (${n} − ${k}p)`, `${b} × (${n} − ${k} × ${b})`, most, currency, "takings", [
          [`${n} − ${k} × ${b}`, "That is how many are sold at that price, not what they take in."],
          [`${b} × ${n}`, "The number sold falls as the price rises, so it is not the starting number."],
        ]),
      ];
  return {
    story,
    question: askPrice ? para`What ${asked("price")} for one brings in the most money in a day?` : para`What is the ${asked("most money")} the stall can take in a day?`,
    quantities: [demandQ, slopeQ, width, ...(askPrice ? [] : [bestQ]), target],
    asked: target,
    equations: [
      equation("2 × slope term × best price = number term", ["bestPrice", "demand", "slope"], (v) => (2 * v.slope * v.bestPrice) / 100 - v.demand),
      ...(askPrice ? [] : [equation("takings = best price × (number term − slope term × best price)", ["takings", "bestPrice", "demand", "slope"], (v: Record<string, number>) => v.takings / 100 - (v.bestPrice / 100) * (v.demand - (v.slope * v.bestPrice) / 100))]),
    ],
    relations: relations(
      `takings = p(${n} − ${k}p) is greatest at p = ${n} ÷ (2 × ${k})`,
      [`takings are greatest when p = ${n} ÷ ${k}`, "At that price nothing is sold, so there are no takings at all."],
      [`takings = ${n} − ${k}p`, "That is the number sold. The takings are the number sold times the price."],
    ),
    steps,
    idea: "Takings are the price times the number sold, a quadratic in the price. Write it as a number minus a squared bracket; it is greatest when the bracket is zero.",
    hints: ["Write the takings as price times the number sold.", "Multiply out and complete the square, or find the price half-way between the two prices that give no takings.", askPrice ? "When is the squared bracket zero?" : "Once you have the best price, put it back into the takings."],
    mistakes: plausibleMistakes(
      target.value,
      askPrice
        ? [mistake((demand / slope) * 100, "That is the price at which nobody buys. The best price is half-way to it.", 0), mistake(most * 100, "That is the most the stall can take in a day, not the price that brings it.", 0), mistake((demand / 2) * 100, `The ${k} in front of p has to be part of the divisor.`, 0)]
        : [mistake(best * 100, "That is the price that gives the most, not the takings.", 1), mistake(demand * best * 100, "The number sold falls as the price rises, so it is not the starting number.", 1), mistake(((demand * demand) / (2 * slope)) * 100, "The takings are the number term squared ÷ (4 × the slope term), with a 4.", 1)],
      2,
    ),
    keyWords: ["price", "number sold"],
    answer: { kind: "number", value: target.value, unit: minor, form: "money", tolerance: { kind: "relative", share: 0.01 }, units: [] },
    scene: { groups: [], props: [{ kind: "price-tag", label: shownMoney(best) }], caption: `${n} − ${k}p sold at price p`, people: c.people },
    diagram: {
      kind: "graph",
      x: { from: 0, to: Math.ceil((demand / slope) * 1.05), label: `price (${currency === "dollar" ? "dollars" : "pounds"})` },
      y: { from: 0, to: Math.ceil(most * 1.15), label: "takings a day" },
      curves: [{ expr: `x × (${n} − ${k}x)`, label: "takings", ref: "demand" }],
      points: [{ x: best, y: most, label: askPrice ? "best price = ?" : "most = ?", ref: target.id }],
    },
  };
}

/* ---------- A pen against a wall ---------- */

const PEN_ANIMALS: Partial<Record<WorldId, string>> = { farm: "goats", circus: "ponies", rainforest: "tortoises", school: "rabbits" };

function penDraft(ctx: MakeContext): Draft {
  const { rng } = ctx;
  const c = castFor(ctx);
  const at = capitalise(worldOf(ctx.world).at);
  const fence = 4 * between(rng, 6, 24);
  const end = fence / 4;
  const area = end * (fence - 2 * end);
  const askWidth = rng.float() < 0.5;
  const fenceQ = quantity("fence", "fencing", fence, "m");
  const high = quantity("high", "height of the fence", between(rng, 10, 18) / 10, "m", "distractor");
  const endQ = quantity("end", "length of each end", end, "m", askWidth ? "asked" : "between");
  const areaQ = quantity("area", "greatest area", area, "m2", "asked");
  const target = askWidth ? endQ : areaQ;
  const [l, w] = [reads(fence), reads(end)];
  const animals = PEN_ANIMALS[ctx.world] ?? "goats";
  const stepOne = worked(
    "Complete the square. The area is greatest when the squared bracket is zero, which is half-way between the widths that give no area.",
    `area = w(${l} − 2w) = −2(w − ${l} ÷ 4)² + ${l}² ÷ 8, so the best end is ${l} ÷ 4`,
    `${l} ÷ 4`,
    end,
    "m",
    "end",
    [
      [`${l} ÷ 2`, "That is the side along the wall at the best width, not the end."],
      [`${l} ÷ 3`, "That would share the fence equally between three sides, but the greatest area is not at equal sides."],
    ],
  );
  return {
    story: [
      para`${at}, ${c.friend.run} has ${given(fenceQ)} of fencing to make a rectangular pen for ${animals}, using a wall for one side. Only the other three sides need fencing, and the fence is ${given(high)} high.`,
      para`If each end is w metres long, the side along the wall is ${l} − 2w, so the ${key("area")} of the pen is w × (${l} − 2w).`,
    ],
    question: askWidth ? para`How long should each ${asked("end")} be to give the pen its greatest area?` : para`What is the ${asked("greatest area")}, in square metres, the pen can have?`,
    quantities: [fenceQ, high, ...(askWidth ? [] : [endQ]), target],
    asked: target,
    equations: [
      equation("4 × end = fencing", ["end", "fence"], (v) => 4 * v.end - v.fence),
      ...(askWidth ? [] : [equation("area = end × (fencing − 2 × end)", ["area", "end", "fence"], (v: Record<string, number>) => v.area - v.end * (v.fence - 2 * v.end))]),
    ],
    relations: relations(
      `area = w(${l} − 2w) is greatest at w = ${l} ÷ 4`,
      [`area = w × ${l}`, "That forgets that the two ends use up fence, so the side along the wall is shorter than the whole fence."],
      [`area is greatest when all three sides are equal`, "The sides are not equal at the greatest area; the side along the wall is twice an end."],
    ),
    steps: askWidth
      ? [stepOne]
      : [stepOne, worked("Put that end length into the area formula.", "area = w × (fencing − 2w)", `${w} × (${l} − 2 × ${w})`, area, "m2", "area", [[`${w} × (${l} − ${w})`, "Both ends take fence away, so 2w comes off, not w."], [`${l} − 2 × ${w}`, "That is the side along the wall. The area is that times the end."]])],
    idea: "The area is a quadratic in the length of an end. Complete the square: it is greatest when the squared bracket is zero.",
    hints: ["Call the length of each end w. What is the side along the wall?", "Area is the end times the side along the wall. Write that as a quadratic in w.", askWidth ? "Complete the square, or go half-way between the two widths that give no area." : "Find the best end first, then put it back into the area."],
    mistakes: plausibleMistakes(
      target.value,
      askWidth
        ? [mistake(fence / 2, "That is the side along the wall at the best width, not the end.", 0), mistake(fence / 3, "That shares the fence equally between three sides, but the greatest area is not at equal sides.", 0), mistake(area, "That is the greatest area, not the length of an end.", 0)]
        : [mistake(end, "That is the end length that gives the greatest area, not the area.", 1), mistake(end * (fence - end), "Both ends take fence away, so 2w comes off, not w.", 1), mistake((fence / 3) ** 2, "That shares the fence equally between three sides, but the greatest area is not at equal sides.", 1), mistake(fence / 2, "That is the side along the wall, not the area.", 1)],
      2,
    ),
    keyWords: ["fencing", "area"],
    answer: withinOnePercent(target.value, target.unit),
    scene: { groups: [], props: [{ kind: "fence-plot", label: `${l} m of fencing` }], caption: `${l} m of fencing against a wall`, people: c.people },
    diagram: {
      kind: "graph",
      x: { from: 0, to: fence / 2, label: "length of each end (m)" },
      y: { from: 0, to: Math.ceil(area * 1.15), label: "area (m²)" },
      curves: [{ expr: `x × (${l} − 2x)`, label: "area", ref: "fence" }],
      points: [{ x: end, y: area, label: askWidth ? "best end = ?" : "greatest = ?", ref: target.id }],
    },
  };
}

const peaks: Generator = {
  id: "high.quadratic.peaks",
  level: "high",
  topic: TOPIC,
  title: "Highest and best",
  frames: ["toss", "rocket", "stall", "pen"],
  frameWorlds: {
    toss: FLIGHTS.toss.worlds,
    rocket: FLIGHTS.rocket.worlds,
    stall: Object.keys(GOODS) as WorldId[],
    pen: Object.keys(PEN_ANIMALS) as WorldId[],
  },
  make(ctx, frame) {
    if (frame === "stall") return stallDraft(ctx);
    if (frame === "pen") return penDraft(ctx);
    return flightDraft(ctx, frame as "toss" | "rocket");
  },
};

export const QUADRATIC_PEAKS: Generator[] = [peaks];
