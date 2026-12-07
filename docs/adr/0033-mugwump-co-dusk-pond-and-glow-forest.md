# ADR 0033: Mugwump & Co.'s Dusk Pond and Glow Forest, and what the world interface gained for them

- **Status:** Proposed (prompt 06c)
- **Date:** 2026-12-08
- **Amends:** [ADR 0028](0028-mugwump-co-world-interface.md)

## Context

Prompt 06c adds two worlds behind the interface of ADR 0028.

- The **Dusk Pond** is a pond seen from its near bank at a slant, so its squares are not a square grid on the
  screen.
- The **Glow Forest** is a forest floor seen from above.

Both must draw every tool and creature. They must not change any clue, rule or daily, and they can be chosen at any
time, mid-hunt included. Two more needs:

- The titles should name the world's place: "Four in the pond", "Four in the forest".
- Both worlds have to run at 60 fps on machines without a graphics card.

## Decision

1. **`World.place`**
   - Each world names its place: marsh, pond or forest.
   - `scene.ts` puts it into the titles that name a place: the Mugwump hunt and the safaris.
   - The loss tip names it too.
   - Nothing else in a hunt depends on it.
2. **`WorldView.reachFrom(cell, x, y)`** (optional)
   - It gives how many squares from a square's centre a point lies, measured on the ground.
   - A world seen at a slant needs it so that dragging a lantern's ring gives the same reach in every direction.
   - `useWorldCanvas` hands it to the map input as `reachTo`. A flat world leaves it out, and the old
     screen-distance rule applies.
3. **A shared notes card**
   - The newer worlds hang their notes on a card (`worlds/panel/`): the same information as the Field Guide's
     margin, in their own type and colours.
   - Each world describes its card with a `PanelTheme`. Coloured lettering on the card is kept at AA by `readable`.
4. **The find on the card**
   - In the newer worlds a find is celebrated on the map: the pond's ring burst, the forest's wave of glow.
   - Meanwhile the notes card turns into the creature's journal entry.
   - The Field Journal screen stays the same book in every world.
   - `sketchTime` (4.2 s here) still says how long the entry stays.
5. **Shared timings**
   - `worlds/shared/motion.ts` holds how long each tool's effect takes and how it moves in time: the vane's spin,
     the lantern's bloom, the thermometer's red, the ripples' front.
   - The Field Guide uses it too, so a tool takes as long in every world.
6. **Softening without filters**
   - Scenery is painted once, and its soft parts are drawn sharp onto one sheet that is shrunk and stretched back
     (`worlds/shared/soft.ts`).
   - Per-frame glows use double strokes and cached sprites, not blurred shadows.
7. **The game settings over a hunt**
   - The pause menu has a "Game settings" item. It opens the game's settings over the map, so the world can be
     changed mid-hunt.
   - Back, or Esc, returns to the hunt where it was.

## Why

- Fairness is untouched: the engine still decides every clue. Tests play the same seeded hunt and the same Daily
  Hunt in all three worlds and compare everything said.
- On the slanted pond the measuring has to happen on the ground. Otherwise the ring a player drags north would be
  shorter than the ring dragged east.
- One card renderer keeps the two worlds' notes identical in content.
- Canvas blur filters made the pond's first paint take 8 s without a graphics card. Soft sheets bring it to about
  200 ms.

## Consequences

- A new world chooses its `place`, may supply `reachFrom`, and either draws its own margin or uses the panel with
  a `PanelTheme`.
- A new tool needs an effect in all three worlds, an icon for each card, and its timings in `shared/motion.ts`.
- The Dusk Pond flattens its slant on the 15 by 15 and 20 by 20 grids, so every square stays at least 28 px across
  at 1280 by 720. `tests/unit/mugwump-co-worlds.test.ts` checks this.
