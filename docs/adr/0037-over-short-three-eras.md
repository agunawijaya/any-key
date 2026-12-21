# ADR 0037: Over / Short's three new eras and what the era layer gained

- **Status:** Accepted
- **Date:** 2026-12-21
- **Decided in:** prompt 07c (Age of Sail, the 1970s, Toy Tabletop), hero frames approved by the owner at its
  stage-one checkpoint

## Context

Over / Short was built in three layers (ADR on its rendering, ADR 0016): the engine decides, the battlefield paints
what it decided, and an **era** supplies everything that is look, sound and words. The Great War was the only era.

Prompt 07c adds three: the Age of Sail and Napoleon, the 1970s, and a Toy Tabletop. They are cosmetic: the same
seeded game must fly the same rounds and report them the same in every era, and an era is a preference in the
settings, never an unlock.

Four things did not fit the `Era` interface as 07a left it:

1. **How a report arrives.** The prompt's signature moments are a signaller spelling the report with flags and a
   fire-direction computer printing it. The slip had only words.
2. **Sound.** Every cue was the Great War's: a field gun's crack, a telephone's ring, horses.
3. **Words that assume a war.** The slip said "Target destroyed". On the toy table nothing is destroyed.
4. **An era was fixed for a whole game.** The views were built with one era's scenery; the prompt asks that the
   era can change in the middle of a mission.

## Decision

All four are additive. The Great War sets none of the new fields and looks and sounds as it did.

1. **`Era.teller`** (optional). A small picture at the top of the slip that plays the report once and holds its last
   frame: `{ aspect, duration(telling), draw(ctx, width, height, telling, seconds, appearance) }`.
   - `play/telling.ts` boils a report down to a `Telling`: one code word a signaller can spell, and a few short
     lines a machine can print. It is built from what the slip already says, never from more.
   - `play/TellerPicture.tsx` plays it; with less motion it shows the last frame at once. It is decorative
     (`aria-hidden`): the slip's words carry the report.
   - The Age of Sail's teller is flag semaphore on a church tower; the 1970s' is a green screen printing line by
     line. The Great War and the Toy Tabletop have none.
2. **`Era.voice`** (optional). `battleSound(voice)` keeps one set of cues (`fire`, `whistle`, `impact`, `destroyed`,
   `report`, `telephone`, `limber`, `starShell`, `quiet`, ...) and lets a voice replace any of them. A cue a voice
   does not replace is the Great War's.
3. **`Era.words.finished`** (optional): `{ stamp, says }`, used by both slips in place of "Target destroyed".
4. **The era can change under a running game.**
   - `SideView.setScenery` and `FrontView.setScenery` swap an era's scenery and drop what was painted; the three
     directors call them from `setOptions`. The engagement, the camera and anything in the air carry on.
   - Each play screen adds one pause-menu item, "Era: <name> (change)", which moves to the next era and saves it.
     The kit's Settings sheet belongs to the kit, so the game's own choice sits among the game's items.
5. **`Era.optic` receives the scene's clock** as a fifth argument, so an optic that moves (the thermal sight's
   noise) holds still while the game is paused.
6. **`scene/landscape.ts`** holds what every era's side-view land needs: cells hashed from world metres, the ground
   line, fills, light and mist that are placed from the world and never from a tile, so tiles always join.

## Consequences

- The engine cannot see an era: nothing in `lib/over-short/` imports a component. A unit test checks that, and
  plays the same seeded Classic game, two Campaign missions and a Field Artillery shoot under each era with
  identical flights, reports and outcomes (`tests/unit/over-short-eras.test.ts`).
- The pause menus of Classic, the Campaign, Field Artillery, the Daily Barrage and the duel have one more game
  item. The end-to-end tests that list a pause menu's items were updated for it; nothing else in them changed.
- A new era costs a folder under `eras/` and one line in `eras/index.ts`. A new cue for every era is one method on
  `BattleSound`; a new voice is one object of the cues it changes.
- The 1970s **terminals** stay terminals in every era: they are a mode, and their screen is the program's own.
- Changing era repaints every tile of the side view, about as much work as a change of appearance.
