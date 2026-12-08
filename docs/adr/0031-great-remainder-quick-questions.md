# ADR 0031: The Great Remainder's acts join Speed Apprentice through a quick question

- **Status:** Proposed (prompt 05b)
- **Date:** 2026-12-07

## Context

Speed Apprentice (prompt 05b) asks timed questions from every act the player has mastered, and must take in acts
that later prompts add (05c: Always 1089, Doomsday) without being edited. The act interface of ADR 0030 gives each
act an engine with seeded exercises and a judge, and three screens (Show, Reveal, Apprentice), but nothing a timed
round can ask in a few seconds: an Apprentice exercise belongs to a lesson and is drawn with the act's full stage.

## Decision

Extend the act interface by two optional parts, one on each side:

- **Engine:** `ActEngine.speedExercise(band, rng)` returns `{ given, answer }` for one quick question at a band
  (`warm-up`, `nimble`, `lightning`, in `SPEED_BANDS`). The act's own `judge` marks the reply.
- **Screens:** `ActScreens.quick` (`QuickQuestion`): `ask(props)` draws the question and its answer controls in the
  playbill and calls `onReply`; optional `stage(inks, given)` draws the act's apparatus on the stage; optional
  `tell(answer)` says a non-numeric answer in words after a wrong reply.
- **Registry:** the act engines move from `ActPlayer` into `acts/registry.ts` as `ACT_ENGINES`, next to
  `ACT_SCREENS`, so Speed Apprentice and the act player read the same table.

Speed Apprentice takes part every act that is ready, mastered, and has both `speedExercise` and `quick`.
Boomerang, Mind Cards, The Undo Machine and The Liar's Gear provide them; 21 Cards does not (it is a performance,
not a quick question).

`ActContext.shared` also gains two optional fields, `card` and `places`, so 21 Cards' Show can hand its Reveal the
card and the places it passed through.

## Why

- A new act joins Speed Apprentice by adding its two optional parts; Speed Apprentice itself is never edited.
- Acts with no sensible quick question simply leave them out.
- The judge stays in one place per act, so a Speed answer is marked exactly as an Apprentice answer.

## Consequences

- `QuickProps.given` and the reply are `unknown` at the boundary; each act casts to its own types in its quick
  component. The engine and the component live side by side, so the pair stays consistent.
- Acts 1 and 7 gained `speedExercise` and a `quick` component; their Shows, Reveals and Apprentice tracks are
  unchanged.

## Update (prompt 05c)

Always 1089 and Doomsday join Speed Apprentice through the same two optional parts, with no change to Speed
Apprentice. `ActContext.shared` gains one more optional field, `date`, so Doomsday's Show can hand its Reveal the
date the player named. Doomsday's quick question answers with seven weekday buttons (keys 0 to 6) rather than a
number box; its `tell` says the weekday in words.
