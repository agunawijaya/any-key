# The Great Remainder: how the rebuild works

The game is a pure engine in `lib/great-remainder/` (arithmetic, the acts' exercises, the Liar's Gear, Mind Duel,
the Daily Riddle and the 1978 program) and an SVG theatre in `components/great-remainder/` that every screen plays
on. Tricks are **acts** behind one interface, so later prompts add acts without touching the book, the shell or the
other acts.

## Module map

| File | Owns |
|---|---|
| `lib/great-remainder/arithmetic.ts` | `mod`, `gcd`, `inverse`, `weightsFor` (70, 21, 15 for 3, 5, 7), `rebuild` (the Chinese remainder theorem, done the way the trick does it) |
| `lib/great-remainder/acts.ts` | The act layer: `ACTS` (the book's seven entries), `ActEngine`, `ActProgress`, `afterPerformance`, story-order helpers |
| `lib/great-remainder/boomerang.ts` | Act 1: divisors, range 1–104, `formulaSteps`, `checkDial`, its lessons and exercises |
| `lib/great-remainder/liar.ts` | Act 7: the spare gears 11 and 13, `readGears` (honest, lie, caught, muddle), `audienceAnswers`, its lessons |
| `lib/great-remainder/duel.ts` | Mind Duel: the three levels, moves, `candidates`, the solver (`bestQuestion`, `solverCardsFor`) |
| `lib/great-remainder/riddle.ts` | The Daily Riddle: divisor sets, scenes, `dailyRiddle`, `riddleSolutions`, the share text |
| `lib/great-remainder/original.ts` | The 1978 program as a state machine (`Original1978`, `answer1978`, `readBasicNumber`) |
| `lib/great-remainder/progress.ts` | The save (`anykey.great-remainder.save`), settings, and the pure updates that award keycaps |
| `lib/great-remainder/manifest.ts` | The Hall's manifest |
| `components/great-remainder/GreatRemainder.tsx` | The shell and the screen switch |
| `components/great-remainder/Menu.tsx`, `StageDoor.tsx`, `Book.tsx`, `Records.tsx` | The game menu and its pages |
| `components/great-remainder/acts/` | `ActPlayer` (tabs, progress), `registry.ts`, `useApprentice`, `LessonList`, and one folder per act |
| `components/great-remainder/MindDuel.tsx`, `DailyRiddle.tsx`, `Teletype1978.tsx` | The other modes |
| `components/great-remainder/theatre/` | `Theatre` (the live stage), `motion.ts` (clock, pose blending, timers), `useCrank` |
| `components/great-remainder/art/` | Everything drawn: `Stage`, `GearMachine`, `Props` (cards, dials, the flight), `magician/` (rig, poses, face, hands, the three variants), `inks.ts`, `geometry.ts` |
| `components/great-remainder/ui/` | `Scene` (theatre plus playbill), `Patter`, `RemainderEntry` (dials), `NumberAnswer` |
| `components/great-remainder/sound.ts` | Every sound, synthesised |
| `components/great-remainder/demo/HallDemo.tsx` | `demo(seed)` for the Hall |
| `components/great-remainder/hero/` and `app/great-remainder/lab/` | The hero frames (not linked from the game; `noindex`) |

## State machines

```mermaid
stateDiagram-v2
  [*] --> StageDoor: first visit
  [*] --> Menu
  StageDoor --> Menu: "Raise the curtain"
  Menu --> Book: The Show
  Menu --> MindDuel
  Menu --> DailyRiddle
  Menu --> Teletype: 1978 mode
  Menu --> Records
  Records --> StageDoor: change magician
  Book --> Act: pick an act
  state Act {
    [*] --> Show
    Show --> Reveal
    Reveal --> Apprentice
    Show --> Apprentice: once the Show is seen
  }
  Act --> Book: pause menu
  Act --> Menu: pause menu
```

The Boomerang Show's phases; the Liar's Gear Show has the same shape with five dials and a verdict.

```mermaid
stateDiagram-v2
  [*] --> invite
  invite --> dials: Space
  dials --> think: Enter
  think --> fly: drum roll ends (or Space)
  fly --> ask: the number lands (or Space)
  ask --> cheer: "Yes"
  ask --> recount: "No"
  recount --> dials: Count again
  cheer --> Reveal
```

## The engine

All of it is pure TypeScript with no DOM. Randomness comes from the kit's `createRng`, seeded per exercise, per duel
and per day.

- `rebuild(remainders, moduli)` returns the one number below the product with those remainders. It multiplies each
  remainder by its weight and reduces, exactly as the magician explains in the Reveal.
- `readGears` decides what the Liar's Gear sees. With four gears a rebuilt number of 105 or more means a lie. With
  five it rebuilds once per gear left out; exactly one leave-one-out gives a number below 105, and that gear lied.
  `scripts/check-great-remainder.ts` proves both for every number and every single lie.
- The Daily Riddle picks one of ten pairwise-coprime divisor sets and a range no wider than their product, so the
  answer is unique; the check script tries ten years of days.
- `Original1978` reports happenings (`ask`, `redo`, `thinking`, `answer`, `confused`, `delighted`, `blamed`), never
  text: the teletype writes its own words.

## AI

The Mind Duel solver asks, from the numbers still possible, the divisor whose largest group of same-remainder numbers
is smallest (ties to the larger divisor). It gives the "whisper a hint" suggestion, and the check script plays every
secret at every level to make sure the cards dealt are always enough: worst cases are 4 of 6 (Apprentice), 4 of 5
(Journeyman) and 5 of 5 (Grand Master, the minimum possible there).

## Adding an act (05b, 05c)

1. **Engine.** Write `lib/great-remainder/<act>.ts` exporting an `ActEngine<Given, Answer>`: its `lessons`, its
   `masteryPerformances`, `exercise(stage, rng)` returning `{ given, answer }`, and `judge(given, answer, reply)`.
   Add its checks to `scripts/check-great-remainder.ts`.
2. **Book.** In `ACTS` (`lib/great-remainder/acts.ts`), set the act's `ready: true` and give it a `masteryKeycap`;
   add that keycap to the manifest's achievements.
3. **Screens.** Write three components in `components/great-remainder/acts/<act>/`, each taking `{ ctx: ActContext }`:
   the Show, the Reveal and the Apprentice. Put `ctx.header` (the tabs) at the top of the playbill. Report with
   `ctx.showSeen()` when the Show's trick lands, `ctx.revealSeen()` on the Reveal's last step, and use
   `useApprentice(engine, ctx)` and `LessonList` for the Apprentice track (lessons, performances, hints and mastery
   are handled there). `ctx.share({...})` passes the player's own number from the Show to the Reveal.
4. **Registry.** Add `{ show, reveal, apprentice }` to `ACT_SCREENS` in `acts/registry.ts`, and the engine to
   `ENGINES` in `acts/ActPlayer.tsx`.
5. **Stage.** Build scenes with `Theatre` inside `Scene`: pass a pose from `POSES`, a placement, a ribbon, a billing
   line and render functions for `upstage`, `props`, `air`, `inLeft`, `raisedLeft`. Cards (`Card`, `CardFan`),
   dials and the gear machine are in `art/`. All three magicians must look right: test each variant.
6. **Manifest.** Remove "(coming)" from the act's moon.

## Drawing

Everything is SVG on a 1920 × 1080 poster sheet (ADR 0029), drawn by React components:

- `art/inks.ts` holds the two palettes: *matinee* (cream stock, daylight) and *evening* (dark stock, one spotlight).
  Both are designed, not inverted. Add a colour there, never inline.
- `art/Stage.tsx` layers the theatre: paper, sunburst backdrop, floor, `upstage`, main curtain, performer, side
  drapes, light, valance, proscenium (medallions 3·5·7 and 70·21·15, keystone 105), footlights, front row, `air`,
  lettering. The static layers are memoised so a frame only redraws what moves.
- `art/GearMachine.tsx` cuts true involute gears (`geometry.ts`, `gearOutline`) with 6 teeth per numeral (18, 30 and
  42 teeth) so they mesh; the spare 11 and 13 gears use 3 teeth per numeral on a finer module. Phases are worked out
  along each train so teeth meet gaps. The highlight is painted in the cabinet's frame and clipped by each turning
  gear, so the light stays still while the brass turns.
- `art/magician/` is a forward-kinematics rig: `rig.ts` (angles per pose), `Magician.tsx` (cape, tails, legs, coat,
  head, arms), `Hand.tsx` (eight hand shapes drawn finger by finger), `Face.tsx` (eyes that look, brows, mouths,
  hair, hats) and `variants.ts` (the three costumes and faces). `theatre/motion.ts` blends poses: angles ease, and the
  hand shape and mouth change at the halfway blink.
- The theatre is drawn only after hydration (`ui/Scene.tsx`): its curves use sines and cosines whose last digit can
  differ between server and browser.
- Reduced motion: the clock stops (no breathing, no turning sunburst), flourishes end at once, crank spins jump.

## Sound

`components/great-remainder/sound.ts` synthesises everything with WebAudio into the kit's effects bus (so the top
bar's mute and volume govern it): gear ticks pitched by gear size, the drum roll, the cymbal, the whoosh of the
flight, the chime of the catch, the dial's refusing "boing", the crowd's gasp and applause, page turns and the
teletype's key click. `startMurmur` is a low audience murmur. No samples are loaded.

## Kit integration

- Manifest: `lib/great-remainder/manifest.ts` (emblem: a top hat with a gear; daily epoch 2026-12-07).
- Shell: acts, Mind Duel, the Daily Riddle and 1978 mode report with `usePlayScreen`; the act's pause items are
  "The book of tricks" and the act's other parts. Mind Duel and the Daily Riddle end on the kit's `Results`.
- Progress: `createStore` version 1 and `createProgress`. Keycaps are added by the pure functions in `progress.ts`
  (`afterDuel`, `afterRiddle`, `afterOriginalRound`) and by `ActPlayer`; solved riddles count as finished dailies;
  each Mind Duel counts as a play in the stats.

## Tests

| Command | Proves |
|---|---|
| `npm run check:great-remainder` | Every number 0–104 round-trips; every single lie is caught by four gears and named by five; every Mind Duel at every level is won by the solver within its cards; ten years of Daily Riddles each have one answer; the 1978 golden behaviours |
| `npx vitest run tests/unit/great-remainder.test.ts` | The 1978 golden tests, the formula for 73, the dials' refusals, a named liar, the first Daily Riddle pinned |
| `npx playwright test --config playwright.great-remainder.config.ts` | Port 3215: the stage door, both acts' Show → Reveal → Apprentice by mouse and keyboard, Mind Duel, the Daily Riddle, 1978 mode, and every way out |

## Known limits

- Acts 2 to 6 are pages in the book marked "In rehearsal" until prompts 05b and 05c.
- The Liar's Gear allows one lie. With two, the gears may name the wrong liar; the magician then admits a tangle.
- The flight's gold dust is faint against the matinee's cream paper.
