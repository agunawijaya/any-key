import { carefulPolicy } from "@/lib/mugwump-co/bots";
import { createHunt, creatureOf, applyTool, type Hunt } from "@/lib/mugwump-co/hunt";
import { huntFacts, sceneOf, type HuntFacts } from "./scene";
import type { Scene } from "./worlds/world";

/*
 * The hunt playing itself, for the game menu's backdrop and the Hall's
 * preview: a careful hunter tosses a pebble every few seconds until all four
 * mugwumps are found, pauses, and starts again somewhere else. Silent.
 */

const PAUSE = 4.6;
const REST = 4;

export function createDemo(seed: number | string, reduced: boolean, framing: Scene["framing"] = "page"): (dt: number) => Scene {
  let round = 0;
  let clock = 0;
  let hunt: Hunt = fresh();
  let times: number[] = [];
  let facts: HuntFacts = huntFacts(hunt, times);
  let next = 1.2;
  let doneAt: number | null = null;

  function fresh() {
    return createHunt({ creature: "mugwump", size: 10, shy: false, seed: `demo/${seed}/${round}` });
  }

  return (dt) => {
    clock += dt;
    if (hunt.status === "on" && clock >= next) {
      hunt = applyTool(hunt, carefulPolicy(hunt, creatureOf(hunt)));
      times = [...times, clock];
      facts = huntFacts(hunt, times);
      next = clock + PAUSE;
      if (hunt.status !== "on") doneAt = clock;
    }
    if (doneAt !== null && clock - doneAt > REST) {
      round++;
      hunt = fresh();
      times = [];
      facts = huntFacts(hunt, times);
      doneAt = null;
      next = clock + 1;
    }
    return { ...sceneOf(facts, { now: clock, reduced, coordinates: framing === "page", assist: true, cursor: null, hover: null, typed: "", sketch: null, dimmed: false, reveal: hunt.status === "lost", bare: true }), framing };
  };
}
