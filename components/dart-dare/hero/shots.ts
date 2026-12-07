import { ThrowScene } from "../scene/ThrowScene";
import type { Venue } from "../venues/venue";

/*
 * The hero frames: the moments the art is judged by, played by the real
 * scene at any venue. Each shot scripts its throws on a timeline; `still`
 * is the moment the picture is taken, `loop` how long the live version runs.
 */

export type Shot = {
  still: number;
  loop: number;
  create(venue: Venue): { scene: ThrowScene; script: (scene: ThrowScene, at: number) => void };
};

const RIVALS = [
  { barrel: "#9aa3b5", flight: "#2f9c8f", flightEdge: "#134a44" },
  { barrel: "#c99a3c", flight: "#3c6fb6", flightEdge: "#1b335a" },
  { barrel: "#b8b0a0", flight: "#8a4fc0", flightEdge: "#3d1f5c" },
];
const PLAYER = { barrel: "#d7a640", flight: "#e2483d", flightEdge: "#7a1c16" };
const HAND = { sleeve: "#2f6f9f", cuff: "#1f4766", skin: "#c58a5f", skinShadow: "#8f5a3a", skinLight: "#e2ad85", rim: null };

/** Runs `fire` once, the first time the timeline passes `at`. */
function cue() {
  const done = new Set<string>();
  return (name: string, now: number, at: number, fire: () => void) => {
    if (now >= at && !done.has(name)) {
      done.add(name);
      fire();
    }
  };
}

function heroScene(venue: Venue, seed: string) {
  const scene = new ThrowScene(venue, { seed, follow: true, reducedMotion: false });
  scene.dress(HAND, PLAYER);
  scene.plant({ x: -0.5, y: 0.31, missed: false }, RIVALS[0], -0.05);
  scene.plant({ x: 0.36, y: -0.52, missed: false }, RIVALS[1], 0.04);
  return scene;
}

const releaseAt = 0.6;
/** How long a followed flight takes, release to impact. */
const FLIGHT = 0.89;

export const SHOTS: Record<string, Shot> = {
  /** Aiming: the arm on its arc, the needle near the gold. For judging the hand and the meter. */
  aim: {
    still: 0.35,
    loop: 6,
    create(venue) {
      const scene = heroScene(venue, "hero-aim");
      scene.beginAim("underarm", "one-click", { startAt: -0.35 });
      return { scene, script: () => {} };
    },
  },
  /** (a) Night: the camera rides behind the dart in slow motion, the board ahead in its spotlight. */
  flight: {
    still: releaseAt + 0.2,
    loop: 4,
    create(venue) {
      const scene = heroScene(venue, "hero-flight");
      scene.beginAim("fast", "one-click");
      const at = cue();
      return {
        scene,
        script: (s, now) => at("throw", now, releaseAt, () => s.release({ type: "one-click", offset: 0.01 }, { scored: { points: 40, depth: 0.3 }, spot: { x: 0.04, y: 0.05, missed: false } })),
      };
    },
  },
  /** (b) Day: a bullseye; light ripples out of the gold and paper bursts from the board. */
  bullseye: {
    still: releaseAt + FLIGHT + 0.32,
    loop: 5,
    create(venue) {
      const scene = heroScene(venue, "hero-bullseye");
      scene.beginAim("controlled", "one-click");
      const at = cue();
      return {
        scene,
        script: (s, now) => at("throw", now, releaseAt, () => s.release({ type: "one-click", offset: 0 }, { scored: { points: 40, depth: 0.2 }, spot: { x: -0.03, y: 0.04, missed: false } })),
      };
    },
  },
  /** (c) The win: fireworks over the fair by night, streamers and balloons by day; the sign takes the winner's colour. */
  win: {
    still: 2.5,
    loop: 8,
    create(venue) {
      const scene = heroScene(venue, "hero-win");
      scene.plant({ x: 0.05, y: -0.06, missed: false }, PLAYER, 0.02);
      const at = cue();
      return { scene, script: (s, now) => at("win", now, 0.3, () => s.celebrate("#e2483d")) };
    },
  },
};
