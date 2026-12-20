# ADR 0035: Ten Turns in the Pit's three new looks: themes of the Storybook, and a plotter of its own

- **Status:** Accepted
- **Date:** 2026-12-19
- **Decided in:** prompt 10c (Ten Turns in the Pit: three styles), approved by the owner at the stage-one checkpoint

## Context

Prompt 10c asks for three more looks: the Gladiator Arena, the 1970s Graph Paper and the Sci-Fi Lab. Each must cover
every play style (Classic, Tactics, Lifeline, the Arena), every tool and both appearances, and must change nothing in
the rules.

The Spooky Storybook already draws every one of those moments:

- the pounce and the squish's page turn;
- the crunch's iris and the release's ladder;
- Lifeline's friend, rope and tiles;
- the Arena's shadow target and dash.

Most of that is camera, choreography of poses and effects, not what the world is made of. Writing all of it three
times would triple the code and the bugs.

The Graph Paper is different in kind. It is a top-down plan in ink, with pen sketches, a protractor for each pounce and
a teletype log. It shares nothing with a painted perspective picture except the `SceneFrame` it is given.

## Decision

1. **Themes.** The Gladiator Arena and the Sci-Fi Lab are *themes* of `StorybookStyle`. A `Theme`
   (`styles/storybook/theme.ts`) supplies:
   - the palette (`look`);
   - the painted backdrop and foreground (`paintPit`);
   - the last page (`release`);
   - the props: what a rock, a stone, a burrow, a carrot and a carrot patch are;
   - the costumes (`dress`);
   - the small life in the air (`critters`);
   - the last pass over a frame (`finish`);
   - optionally, room above the far rim (`headroom`), used by the Lab's observation window.

   The Spooky Storybook is the first theme. The camera, the beats, the poses and every effect stay shared.
2. **Dress hooks.** The kid's and the rabbit's drawings gain optional hooks, in their own units:
   - `KidDress`:
     - `hat` replaces the bobble hat everywhere it appears: on the kid, snatched, and flying;
     - `head` and `front` draw over the head and in front of the kid;
     - `lantern` turns the lantern off.
   - `RabbitDress`: `head`, `body` and `snatched`.

   That is how the champion wears a crested helmet, the challenger a shield, the specimen its glowing markings, and
   the scientist a clipboard.
3. **The Graph Paper is its own `PitStyle`** (`styles/graph/GraphPaperStyle.ts`). It projects the plan straight from
   above, one cell to a square of the paper, and implements `project`, `floorAt` and `cellAt` for it.
   - **The teletype log.** The style keeps it by watching the frames it is given (steps, pounces, landings, shouts),
     so the scene contract needs no log.
   - **The protractor.** A pounce's bearing is written the 1970s way: 0 east, 90 north.
4. **Reduced motion for the styles' own motion.** `styles/motion.ts` reads the collection's setting once and keeps it
   up to date. Under it:
   - the plotter's pen stops boiling;
   - the Lab's emergency pulse rests;
   - motes, sparks and fireflies hold still.

   The Lab's pulse is a four-second swell, never a flash, in any setting.
5. **Settings mid-game.** The pause menu of every play screen gains "Game settings". It opens the game settings over
   the pit, and the game is held while they are open:
   - the screens take a `held` prop;
   - the clock and the beats stop;
   - keys and clicks are ignored (`inert`);
   - the shell is not paused, so its pause menu does not cover the settings.

   A look chosen there draws the same frame at once.

## Consequences

- Rules, pits, records and dailies never see a style. `tests/unit/ten-turns-styles.test.ts` plays the same seeded
  Tactics demo and the same seeded Arena game through all four styles. It uses a canvas that draws nothing, and
  asserts the games come out identical. It also draws every moment in every style by day and by night.
- A new Storybook-like look is a new `Theme`: a palette, a backdrop, a release page, five props and two costumes. A
  look as different as the plotter implements `PitStyle` from scratch, from `SceneFrame` alone.
- The Graph Paper's plan view makes figures stand on a square rather than in perspective. Lifts are drawn as a short
  rise with a dotted drop line to the figure's spot.
