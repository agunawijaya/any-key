# Prompt 05c — The Great Remainder: Always 1089 and Doomsday

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 05b is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/great-remainder/` (act interface, "how to add an act", NOTES), the five
existing acts, 05b's report if the owner pasted it. This whole prompt.

## 1. Scope

Two more acts behind the act interface, in the same poster style with the chosen magician; Speed Apprentice
picks them up automatically. Do not change existing acts or the daily.

## 2. Act 5 — Always 1089

The player picks a three-digit number, reverses it, subtracts the smaller from the larger, reverses the result
and adds: 1089. The magician has it sealed in an envelope from the start. Verify and handle the edge cases
honestly in the Show: numbers whose first and last digits are equal (difference 0), and differences of 99
(which give 1089 only if written as 099). Reveal: the digits drawn as columns, showing why the middle digit is
always 9 and the outer digits always sum to 9. Apprentice: predict the result for other digit counts (e.g.
four digits) and discover which ones give 10890 or 10989; verify those claims in tests before teaching them.

## 3. Act 6 — Doomsday

The player names any date; the magician names the weekday at once. Based on John Conway's Doomsday algorithm;
verify every step and the leap-year rules for the Gregorian calendar, and limit the range sensibly (e.g. 1600–
2399) with the Julian/Gregorian switch explained in NOTES. Reveal: a perpetual calendar machine with rotating
rings showing the anchor day, the year's doomsday and the easy-to-remember doomsday dates (4/4, 6/6, 8/8, 10/10,
12/12, and so on). Apprentice: lessons from "doomsdays in a known year" to full dates, then speed rounds.

## 4. Art, sound, achievements

Signature moments: the sealed envelope opening with 1089 rising out in gold ink while the poster lettering
flares; the calendar machine's rings spinning and clicking into the answer. Light and dark designed;
reduced-motion versions; 60 fps at 1920×1080. Sound: envelope rip, paper flutter, calendar ratchets. About four
new achievements (e.g. Sealed Envelope, Nine in the Middle, Calendar Mind, Born on a … for working out the
weekday of a date the player enters as special, never stored or shared).

## 5. Tests, docs, workflow

Hero frames first (the envelope reveal, the calendar machine; light and dark; five critique rounds; stop for the
owner). Checks in `check:great-remainder`: 1089 for every valid three-digit input, the edge cases, Doomsday
against a reference weekday function for every date in range. Playwright on port **3215**; screens in
`npm run shots`. Update the six docs, the manifest's moons and stats at the very end (all seven acts now
playable), and the PROGRESS row.

## 6. Parallel rules and report

Kit owner: none. Touch only the game's folders, its docs and its manifest (at the very end, re-reading first).
Shared dev server http://localhost:3210; Playwright on 3215. No commits, no pushes. Report as in 05a §13.
