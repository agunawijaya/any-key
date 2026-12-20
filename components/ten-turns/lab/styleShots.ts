/*
 * The hero frames every style is judged by (prompt 10c): a pounce in mid-air
 * over a Tactics pit, the kid cowering under it, and the release, the last
 * page of a survived pit. The same two moments for every style.
 */

import { noEffects, noMarks, restingRabbit, type SceneFrame, standingKid } from "../scene/view";
import type { HeroShot } from "./heroShots";

const BOARD: SceneFrame["board"] = { radius: 10, rocks: [{ x: -5, y: 4 }, { x: 5, y: 5 }, { x: 6, y: -3 }], burrows: [], caved: [], tunnels: [], patches: [], stones: [], carrots: [], layout: "tactics" };

const pounce: HeroShot = {
  name: "pounce",
  prelude: () => before(),
  frame: (time) => {
    const from = { x: -3, y: 3 };
    const to = { x: 1.6, y: -1.4 };
    const k = 0.55;
    const at = { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - from.y) * k };
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    return {
      time,
      board: BOARD,
      kid: { ...standingKid({ x: 2.6, y: -2.4 }), pose: "cower", mood: "scared", facing: -1, look: { x: 0.6, y: -0.7 } },
      rabbits: [{ ...restingRabbit(at, "plain"), pose: "leap", lift: (1.3 + 0.35 * Math.min(4, length)) * Math.sin(Math.PI * k), flight: k, menace: 1, mouth: 0.95, earsBack: 1, facing: 1, look: { x: 0.4, y: 0.7 } }],
      marks: { ...noMarks(), intents: [] },
      effects: { ...noEffects(), landing: [{ at: to, closeness: k, size: 2.4 }], dust: [{ at: from, age: 0.45, size: 1.4 }] },
      zoom: { factor: 1, focus: { x: 0, y: 0 } },
    };
  },
};

/** The turn before: a drop, two steps, and a first pounce, so a style with a memory has something to remember. */
function before(): SceneFrame[] {
  const base = pounce.frame(0);
  const at = (kid: { x: number; y: number }, rabbit: SceneFrame["rabbits"][number]): SceneFrame => ({ ...base, kid: { ...base.kid!, at: kid, pose: "stand", mood: "brave" }, rabbits: [rabbit], effects: { ...base.effects, landing: [], dust: [] } });
  const sitting = (x: number, y: number) => restingRabbit({ x, y }, "plain");
  return [
    at({ x: 1, y: -1 }, sitting(-5, 5)),
    at({ x: 2, y: -1 }, sitting(-5, 5)),
    { ...at({ x: 2, y: -1 }, { ...sitting(-4, 4), pose: "leap", lift: 1.5, flight: 0.5 }), effects: { ...base.effects, landing: [{ at: { x: -3, y: 3 }, closeness: 0.5, size: 2.4 }], dust: [] } },
    at({ x: 2, y: -1 }, sitting(-3, 3)),
    at({ x: 2, y: -2 }, sitting(-3, 3)),
  ];
}

const release: HeroShot = {
  name: "release",
  frame: pounce.frame,
  release: (time) => ({ time, ladder: 1, climb: 1, cheer: 0.85, rise: 0.8, hat: true }),
};

/** Every kind of thing on a Tactics floor at once, for judging a style's props. */
const props: HeroShot = {
  name: "props",
  frame: (time) => ({
    time,
    board: {
      ...BOARD,
      burrows: [{ x: -4, y: 2 }, { x: 3, y: 4 }],
      caved: [{ x: -2, y: -4 }],
      tunnels: [[{ x: -4, y: 2 }, { x: 3, y: 4 }]],
      patches: [{ x: 5, y: -2 }],
      stones: [{ x: 0, y: 3 }],
      carrots: [{ x: -1, y: -2 }],
    },
    kid: { ...standingKid({ x: 2, y: -2 }), hat: false, look: { x: -0.6, y: 0.4 } },
    rabbits: [{ ...restingRabbit({ x: -3, y: -1 }, "plain"), pose: "eat", hat: true, facing: 1 }],
    marks: { ...noMarks(), reachable: [{ x: 1, y: -2 }, { x: 3, y: -2 }, { x: 2, y: -1 }, { x: 2, y: -3 }], hover: { x: 3, y: -1 } },
    effects: { ...noEffects(), stars: [{ at: { x: -3, y: -1 }, lift: 2.5, size: 0.7 }] },
    zoom: { factor: 1, focus: { x: 0, y: 0 } },
  }),
};

/** A crunch, the darkness (or the tear) half closed over the rabbit landing on the kid. */
const crunch: HeroShot = {
  name: "crunch",
  frame: (time) => {
    const frame = pounce.frame(time);
    return { ...frame, kid: null, rabbits: [{ ...restingRabbit({ x: 2.6, y: -2.4 }, "plain"), menace: 1, mouth: 0.6 }], effects: { ...noEffects(), blackout: 0.55, shout: { text: "CRUNCH!", at: { x: 2.6, y: -2.4 }, lift: 4.2, age: 0.6 } } };
  },
};

export const STYLE_SHOTS: Record<string, HeroShot> = { pounce, release, props, crunch };
