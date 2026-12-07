# ADR 0030: The Great Remainder's tricks are acts behind one interface

- **Status:** Proposed (prompt 05a)
- **Date:** 2026-12-07

## Context

The book of tricks has seven acts, built over three prompts (05a builds Boomerang and The Liar's Gear; 05b and 05c
add the other five). Every act has the same three parts: a Show, a Reveal and an Apprentice track with lessons,
performances, hints and mastery. Progress, keycaps and navigation must work the same way for all of them, and a later
prompt must be able to add an act without editing the others.

## Decision

The act layer has an engine half and a screen half.

- **Engine** (`lib/great-remainder/acts.ts`): `ACTS` lists all seven in book order, with `ready: false` for those not
  built. Each built act exports an `ActEngine<Given, Answer>` with its `lessons`, `masteryPerformances`, a seeded
  `exercise(stage, rng)` and `judge(given, answer, reply)`. `ActProgress` (show seen, reveal seen, lessons passed,
  performances, clean performances, mastered) is the same for every act, and `afterPerformance` decides mastery.
- **Screens** (`components/great-remainder/acts/`): an act registers `{ show, reveal, apprentice }` in
  `ACT_SCREENS`. `ActPlayer` draws the tabs, opens the Apprentice tab once the Show is seen, records progress and
  keycaps, and gives each part an `ActContext` (settings, appearance, magician, tabs, `showSeen`, `revealSeen`,
  `lessonPassed`, `performed`, `award`, and `share` to pass the player's own number from the Show to the Reveal).
  `useApprentice` and `LessonList` run any act's Apprentice track from its engine.

## Why

- Adding an act touches its own files plus two registrations (`ACTS`, `ACT_SCREENS`) and the manifest; nothing in the
  book, the shell or other acts changes.
- Mastery, hints and keycaps behave identically everywhere because one piece of code decides them.
- Engines stay pure and seeded, so the check script can prove each act's claims by trying every case.

## Consequences

- An act whose Apprentice track is not "an exercise and a reply" (for example, a performance in front of a live
  audience in 05b) needs `ActEngine` extended rather than bent; the interface is small enough to extend.
- Story order is pacing only: every act's Show is open from the start.
