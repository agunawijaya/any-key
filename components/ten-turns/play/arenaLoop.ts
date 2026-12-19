/*
 * The Arena's clock: each animation frame it reads the controls once, then
 * runs as many fixed ticks of the rules as the frame's time is worth, so a
 * key pressed now acts in this very frame. A dash or a toss asked for in a
 * frame too short for a tick waits for the next one, and goes on its first
 * tick only. Slow motion and the slower game speed only stretch the clock.
 */

import { type ArenaEvent, type ArenaInput, type ArenaState, stepArena, TICK } from "@/lib/ten-turns/arena";

export function createArenaClock(state: ArenaState, rand: () => number) {
  let owed = 0;
  let dash = false;
  let toss = false;
  return {
    /** Runs `seconds` of game time with this frame's input, handing each tick's events to `heard` as they happen. */
    run(input: ArenaInput, seconds: number, heard: (events: ArenaEvent[]) => void) {
      dash ||= input.dash;
      toss ||= input.toss ?? false;
      owed += seconds;
      while (owed >= TICK && !state.outcome) {
        owed -= TICK;
        const events = stepArena(state, { move: input.move, dash, toss }, rand);
        if (events.length) heard(events);
        dash = false;
        toss = false;
      }
    },
  };
}
