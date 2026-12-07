# Prompt 05b — The Great Remainder: Mind Cards, The Undo Machine, 21 Cards, Speed Apprentice, Perform

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 05a is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/great-remainder/` (ARCHITECTURE: the act interface and "how to add an
act"; NOTES), Acts 1 and 7 in `components/great-remainder/` and `lib/great-remainder/`, 05a's report if the
owner pasted it. The original `E:\Projects\BASIC Programs\Porting\src\chief.bas` (read-only) for Act 3's
arithmetic only. This whole prompt.

## 1. Scope

Add three acts and two modes behind the existing interfaces, in the same poster style with the chosen magician.
Do not change Acts 1 and 7, the engine's public API or the daily. If the act interface needs more, extend it
minimally and record an ADR.

## 2. Act 2 — Mind Cards (binary)

Six cards, each covering the numbers whose binary form has a given bit (1–63). The player says on which cards
their number appears; the magician adds the first numbers of those cards. Reveal: each card lights up as a
binary digit; the number assembles from powers of two like a lock opening. Apprentice: add the card heads
quickly, then a seventh card (1–127). Verify the card contents in tests.

## 3. Act 3 — The Undo Machine (from `chief.bas`, persona removed)

The magician gives a chain of operations (the 1978 chain: add 3, divide by 5, multiply by 8, divide by 5, add 5,
subtract 1), the player reports the result, the magician names the starting number. Reveal: a machine of brass
pipes and valves where the number flows forward through the operations, then runs backwards through their
inverses. Apprentice: undo random chains of growing length.

Verify and record in NOTES.md: the 1978 inverse formula; that "add the same" in the 1978 instructions is
ambiguous (the code adds 5); that most starting numbers give fractions along the way; that answering anything
but YES to the first question still runs the trick. Keep the 1978 program's lightning-bolt finale as a playful
**Undo Machine 1978 mode**: if the player says the magician was wrong, a lightning bolt drawn in the style of
the original's character art strikes a harmless prop. The original persona, its insults and its invented name
do not appear anywhere; describe in CHANGES-FROM-ORIGINAL, plainly and briefly, that the 1978 program used an
ethnic stereotype as its host and that we removed it.

## 4. Act 4 — 21 Cards (base 3)

Twenty-one cards dealt into three columns, three times; the player only says which column holds their card;
it ends up in the middle and the magician produces it. Cards are our own designs in the poster style (not a
licensed deck). Reveal: the card's position shown in base 3, one digit fixed per deal. Apprentice: perform it,
then Gergonne's generalisation with 27 cards and a chosen final position. Verify the maths in tests.

## 5. Modes

| Mode | What |
|---|---|
| Speed Apprentice | Timed rounds across every mastered act (Boomerang, Mind Cards, Undo, Liar's Gear): streaks, personal bests, three difficulty bands. Works in later acts automatically through the act interface |
| Perform | For a live audience in the room: a full-screen prop view (the gear dials, the six cards, the 21-card layout) that looks like the magician's own apparatus to the audience, with a discreet crib the performer can toggle (hold `Shift` to peek). No data leaves the device |

## 6. Art, sound, achievements

Same poster style and magician. Signature moments: the six cards fanning out and the chosen bits flaring into
the number; the pipe machine running backwards with the liquid number flowing uphill; the 21-card deal with
cards flying into columns and the final card rising from the middle of the pile. Light and dark both designed;
reduced-motion versions; 60 fps at 1920×1080. Sound: card riffles, pipe gurgles, valve clunks. About six new
achievements (e.g. Binary Mind, Run It Backwards, Middle Card, Speed Demon, Opening Night for a Perform session,
Storm in a Teacup for the 1978 lightning — secret).

## 7. Tests, docs, workflow

Hero frames first (Mind Cards reveal, the Undo Machine running backwards, the 21-card finale; light and dark;
five critique rounds; stop for the owner). Checks in `check:great-remainder` for every new act's maths; 1978
golden tests for the Undo Machine; Playwright on port **3215**; screens in `npm run shots`. Update the game's
six docs, ADRs if the interface changed, the manifest's moons and stats at the very end, and the PROGRESS row.

## 8. Parallel rules and report

Kit owner: none. Touch only the game's folders, its docs and its manifest (at the very end, re-reading first).
Shared dev server http://localhost:3210; Playwright on 3215. No commits, no pushes. Report as in 05a §13.
