# ADR 0034: Ten Turns in the Pit's Arena: a real-time play style on the turn-based scene contract

- **Status:** Accepted
- **Date:** 2026-12-19
- **Decided in:** prompt 10b (Ten Turns in the Pit: Arena), approved by the owner at the stage-one checkpoint

## Context

The Arena is the fifth way to play and the first in real time: the kid runs freely inside a round pit and survives
ten "pounce rounds". Every other play style is turn-based. Its rules state is a pure value changed one turn at a
time, and a choreography turns each turn into beats that move a `SceneFrame`. The style draws whatever frame it is
given and decides nothing.

The Arena needs things the contract did not have:

- a shadow target where the rabbit will land, with an arc to it;
- a dash, and the fur of a near miss;
- a kid who runs and dashes;
- the floor point under the pointer, not just the whole-number cell;
- a clock that runs every frame instead of a beat queue.

At the stage-one review the owner asked for the screen to stay still: the near-miss zoom made them dizzy.

## Decision

**Rules** (`lib/ten-turns/arena.ts`), pure and deterministic:

1. A fixed tick of 1/120 s, and `stepArena(state, input, rand)` advances one tick. The screen reads the controls once
   a frame and runs as many ticks as the frame's time is worth, so input acts within the frame it arrives in.
2. The rabbit's round:
   - It goes watch → hop → tense → crouch → leap → odds → (tense again, or rest).
   - **The aim is fixed when the crouch begins**, and the shadow target shows it from that moment. The crouch's
     length is the reaction window.
   - The window shrinks from round 1 to round 10, by difficulty. In Endless it keeps closing, halving its distance to
     a floor every ten rounds.
3. Each kind of rabbit leads the kid's running by its own share: plain 0.6, stalker 0.35, clever 1. Kinds differ
   in reach and chain odds too.
   - The chain odds are the 1970s ones, 1 in (k + 1), scaled by difficulty.
   - A chained pounce's tensing and window are 0.78 of the one before.
4. The player's side is generous:
   - **No inertia.**
   - **Catch radius 1.35** under a shadow ring drawn 15 % wider.
   - **The dash:** 0.15 s at 17 units a second, with a 1.25 s cooldown. Nothing can land on the kid while it lasts.
   - **A dash buffer of 0.12 s** before the cooldown ends.
   - **A coyote window of 0.08 s** after a landing that would catch.
5. Burrows hide a kid who stops on them, for up to three seconds, then cave in. Tossed carrots draw the next pounce
   in reach and end the round's pouncing.
6. **The camera never moves in the Arena.** Slow motion after a near miss (the clock at 0.28 for 0.55 s) and draining
   the colour from the page's edges are the only "held breath". Reduced motion turns both off.

**The scene contract gains, all optional so the other play styles are unchanged:**

- `SceneFrame.arena: ArenaView`, holding:
  - the shadow target (`at`, `from`, `bloom`, `fall`, `radius`);
  - the dash (`from`, `to`, `strength`);
  - the near-miss whoosh;
  - `slow`, and `still` for reduced motion.
- `KidView.pose` gains `"run"` and `"dash"`, and the Storybook's `KidPose.legs` gains `"run"` and `"dash"`.
- `PitStyle.floorAt(x, y)`, the floor point under a screen point, which the pointer steers by.

The Storybook draws the new marks in `styles/storybook/arenaMarks.ts`. A style that leaves `arena` out still draws a
playable Arena, just without the target. Every style must draw `run` and `dash`, if only as `step`.

**The screen** (`components/ten-turns/ArenaScreen.tsx`):

- **The clock:** it runs the rules from the canvas's painter (`play/arenaLoop.ts`). Nothing moves until the player
  does. Losing the window pauses.
- **The look:** `play/arenaScene.ts` turns state and events into frames and sounds.
- **The modes:** Survival picks one of four floors. Endless uses the open pit and keeps changing the rabbit's ways.
  The Daily Arena draws its floor and roster from the day's number and its luck from a seeded stream (`arenaPlans.ts`).

## Consequences

- The Arena reuses the canvas, the Storybook, the kit's shell, pause and results, the save and the Keyring, with no
  change to Classic, Tactics or Lifeline.
- Prompt 10c's styles must draw `SceneFrame.arena` and the two new poses to cover the Arena.
- The checks prove the difficulty with a stand-in that has a person's reaction time (0.2 to 0.32 s), not with a
  solver. Its rates are upper bounds for people, because it never panics or misjudges. NOTES.md records them.
- A Daily Arena replays identically for identical input. Different players' runs differ only by how they ran.
