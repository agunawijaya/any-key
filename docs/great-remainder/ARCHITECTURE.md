# The Great Remainder: how the rebuild works

The game is a pure engine in `lib/great-remainder/` (arithmetic, the acts' exercises, the Liar's Gear, Mind Duel,
the Daily Riddle and the two 1978 programs) and an SVG theatre in `components/great-remainder/` that every screen
plays on. Tricks are **acts** behind one interface (ADR 0030, extended by ADR 0031), so later prompts add acts
without touching the book, the shell, Speed Apprentice or the other acts.

## Module map

| File | Owns |
|---|---|
| `lib/great-remainder/arithmetic.ts` | `mod`, `gcd`, `inverse`, `weightsFor` (70, 21, 15 for 3, 5, 7), `rebuild` (the Chinese remainder theorem, done the way the trick does it) |
| `lib/great-remainder/acts.ts` | The act layer: `ACTS` (the book's seven entries), `ActEngine`, `ActProgress`, `afterPerformance`, story-order helpers |
| `lib/great-remainder/boomerang.ts` | Act 1: divisors, range 1–104, `formulaSteps`, `checkDial`, its lessons and exercises |
| `lib/great-remainder/mind-cards.ts` | Act 2: `cardNumbers`, `cardsHolding`, `addHeads`, `binaryDigits`, six cards (1–63) and seven (1–127), its lessons and speed questions |
| `lib/great-remainder/undo.ts` | Act 3: exact `Fraction`s, `Step`s and their `opposite`, `runChain`, `undoChain`, `undo`, `CHAIN_1978`, `formula1978`, `readFraction` (typed decimals, read exactly), `show`, `wholeChain` for the apprentice |
| `lib/great-remainder/undo-1978.ts` | The Undo Machine's 1978 program as a state machine (`UndoMachine1978`), its single-precision guess (`guess1978`) and forward working |
| `lib/great-remainder/twenty-one.ts` | Act 4: `deal`, `gather`, `nextPlace`, `placeAfter`, `balancedDigits`, `plainDigits`, Gergonne's `slotsFor`, its lessons |
| `lib/great-remainder/always-1089.ts` | Act 5: `trickSteps` (every number kept at its width, leading zeros and all), `kindOfStart` (works, equal ends, ends one apart), `fourDigitKind` and `predictedTotal` (the outer-and-inner-pair rule), its lessons and speed questions |
| `lib/great-remainder/doomsday.ts` | Act 6: `isLeapYear`, `centuryAnchor`, `yearWorking` (dozens, leftover, fours), `monthDoomsday`, `dateWorking` (every step kept for the Reveal), `dateProblem` (why a typed date is refused), its lessons and speed questions; Gregorian, 1600 to 2399 |
| `lib/great-remainder/liar.ts` | Act 7: the spare gears 11 and 13, `readGears` (honest, lie, caught, muddle), `audienceAnswers`, its lessons |
| `lib/great-remainder/duel.ts` | Mind Duel: the three levels, moves, `candidates`, the solver (`bestQuestion`, `solverCardsFor`) |
| `lib/great-remainder/riddle.ts` | The Daily Riddle: divisor sets, scenes, `dailyRiddle`, `riddleSolutions`, the share text |
| `lib/great-remainder/original.ts` | The 1978 program as a state machine (`Original1978`, `answer1978`, `readBasicNumber`) |
| `lib/great-remainder/progress.ts` | The save (`anykey.great-remainder.save`), settings, Speed Apprentice bests, Perform reveals, storms, and the pure updates that award keycaps |
| `lib/great-remainder/manifest.ts` | The Hall's manifest |
| `components/great-remainder/GreatRemainder.tsx` | The shell and the screen switch |
| `components/great-remainder/Menu.tsx`, `StageDoor.tsx`, `Book.tsx`, `Records.tsx` | The game menu and its pages |
| `components/great-remainder/acts/` | `ActPlayer` (tabs, progress), `registry.ts` (`ACT_SCREENS`, `ACT_ENGINES`), `useApprentice`, `LessonList`, and one folder per act: `boomerang/`, `mind-cards/`, `undo/` (with `Undo1978`), `twenty-one/` (with `useCardDeal`), `always-1089/` (with `EnvelopeRig` and `boards`), `doomsday/` (with `rings`, `MachineRig`, `DateParts` and `words`), `liar/` |
| `components/great-remainder/MindDuel.tsx`, `DailyRiddle.tsx`, `Teletype1978.tsx` | The other modes |
| `components/great-remainder/SpeedApprentice.tsx`, `Perform.tsx` | Speed Apprentice (rounds against the clock from every mastered act's quick question) and Perform (the apparatus full screen, with the Shift crib) |
| `components/great-remainder/theatre/` | `Theatre` (the live stage), `motion.ts` (clock, pose blending, timers), `useCrank` |
| `components/great-remainder/art/` | Everything drawn: `Stage`, `GearMachine`, `Props` (cards, `CardBack`, dials, the flight), `MindCards` (cards, halo, digit seal, streams, the binary lock, `MindCardSpread`), `UndoMachine` (the switchback machine, `ValveRow`), `Deck` (27 curiosities, `PictureCard`, banners, table, pile, `DealtTable`, `RisingCard`, `PlaceLadder`, `TritRegister`), `Storm1978` (the typed bolt and the teacup), `Stopwatch` (and the score slate), `Envelope` (the sealed envelope, its torn strip and paper scraps, the prediction card, the chalk slate), `Blackboard` (the big board, `ChalkColumns`, `NineTable`, `ChalkLine`), `CalendarMachine` (the rings, the month clock, the gate, the marquee, `CalendarLeaf`), `TitleFlare` (the poster title lit gold), `magician/` (rig, poses, face, hands, the three variants), `inks.ts`, `geometry.ts` |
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

The Boomerang Show's phases; the Liar's Gear Show has the same shape with five dials and a verdict. The other Shows:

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

```mermaid
stateDiagram-v2
  state "Mind Cards" as MC {
    [*] --> invite
    invite --> cards: Space
    cards --> cards: Y / N (six cards)
    cards --> nothing: no card at all
    nothing --> cards
    cards --> think
    think --> reveal: drum roll
    reveal --> ask: lock opens
    ask --> cheer: Yes
    ask --> recount: No
    recount --> cards
  }
  state "Undo Machine" as UM {
    [*] --> invite2: Space
    invite2 --> chain
    chain --> result: the six sums
    result --> think2: the player's end, decimals allowed
    think2 --> backward: the lever
    backward --> ask2: start is whole
    backward --> odd: start is not whole
    odd --> result
    ask2 --> cheer2: Yes
    ask2 --> recount2: No
    recount2 --> result
  }
  state "21 Cards" as TO {
    [*] --> invite3
    invite3 --> deal: Space
    deal --> choose
    choose --> gather: 1 / 2 / 3
    gather --> deal: deals one and two
    gather --> rise: after the third
    rise --> ask3
    ask3 --> cheer3: Yes
    ask3 --> again: No
    again --> deal
  }
```

Always 1089 and Doomsday:

```mermaid
stateDiagram-v2
  state "Always 1089" as A {
    [*] --> invite
    invite --> choose: Space
    choose --> reverse: a number 100 to 999
    reverse --> subtract: right (or the chalk does it)
    subtract --> nothing: the difference is 0
    nothing --> choose: Another number
    subtract --> flip: right
    flip --> add: right (099 reversed is 990)
    add --> open: right
    open --> cheer: the card has risen (or Space)
    cheer --> Reveal
    cheer --> choose: Another number
  }
  state "Doomsday" as D {
    [*] --> invite2
    invite2 --> date: Space
    date --> date: refused, with the reason
    date --> answer: a date 1600 to 2399 (named at once)
    answer --> ask: the rings have proved it (or Space)
    ask --> cheer2: Yes
    ask --> check: I'll check a calendar
    check --> cheer2: You were right
    cheer2 --> Reveal2
    cheer2 --> date: Another date
  }
```

The 1978 Undo Machine (`UndoMachine1978`) reports happenings like the Boomerang's 1978 program:

```mermaid
stateDiagram-v2
  [*] --> ready
  ready --> result: any reply (a remark unless exactly YES)
  result --> right: a number (else redo)
  right --> stopped: YES (missing line 500)
  right --> start: anything else
  start --> believe: a number; the forward working
  believe --> stopped: YES (missing line 500)
  believe --> stopped: anything else (lightning)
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
  text: the teletype writes its own words. `UndoMachine1978` does the same for the Undo Machine's 1978 version.
- **Mind Cards** are pure binary: card k carries the numbers with a 1 in place k; `addHeads` of a number's cards is
  the number. The reveal timeline (`acts/mind-cards/timeline.ts`) is shared by every screen that plays it.
- **The Undo Machine** works in exact fractions (`Fraction`, kept in lowest terms), so a result typed as 7.2 is
  36/5 and undoes to exactly 7. `show` writes a fraction as a decimal when its denominator is made of twos and fives,
  otherwise as a/b. `wholeChain` builds apprentice chains that stay whole: it divides only when the division goes
  exactly and never repeats the kind of the step before.
- **Always 1089** keeps every number at its width: reversing 120 gives 021, and a difference of 99 is 099, whose
  reverse is 990. `predictedTotal` gives the end by rule (two digits: 99 or 0; three: 1089 or 0; four: one of five
  totals by the outer and inner pairs) and the check script proves it equal to doing the sums for every start.
- **Doomsday** works each date the way a person does: `yearWorking` counts dozens, leftover and fours from the
  century's anchor; `dateWorking` counts from the month's easy date. `acts/doomsday/rings.ts` turns that working
  into the machine's movement (`proofAt`): the century ring spins down onto the anchor, the year ring ratchets one
  click per day counted, the date ring ratchets from the month's easy date; the Show plays it `BRISK`, the Reveal
  and hero frames `STATELY`, and `playProof` schedules a click for every ratchet step from the same timetable.
- **21 Cards** keeps every pile the deck has been in (`useCardDeal`), so the finale knows the middle card and the
  Reveal knows the places the card passed through. Gathering is `gather(deal(pile), column, slot)`; the rule
  `nextPlace` is checked against it for every start.

## AI

The Mind Duel solver asks, from the numbers still possible, the divisor whose largest group of same-remainder numbers
is smallest (ties to the larger divisor). It gives the "whisper a hint" suggestion, and the check script plays every
secret at every level to make sure the cards dealt are always enough: worst cases are 4 of 6 (Apprentice), 4 of 5
(Journeyman) and 5 of 5 (Grand Master, the minimum possible there).

## Adding an act (05c and later)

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
   `ACT_ENGINES` beside it.
5. **Speed Apprentice (optional, ADR 0031).** Give the engine `speedExercise(band, rng)` and register a `quick`
   question (`ask`, and optionally `stage` and `tell`). The act then joins Speed Apprentice by itself once mastered.
6. **Stage.** Build scenes with `Theatre` inside `Scene`: pass a pose from `POSES`, a placement, a ribbon, a billing
   line and render functions for `upstage`, `props`, `air`, `inLeft`, `raisedLeft`. Cards (`Card`, `CardFan`),
   dials and the gear machine are in `art/`. All three magicians must look right: test each variant.
7. **Manifest.** Remove "(coming)" from the act's moon, and add its mastery keycap to the achievements.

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
- `art/MindCards.tsx`: each card's grid comes from `cardNumbers`; a lit card gets a halo (drawn in its own layer
  under every card, so one card's light never washes over its neighbour), a gold frame and a seal reading 1; a dark
  one dims and reads 0. Gold streams (ink-edged, with sparks in `inks.streamSpark`) pour into the lock's tumblers;
  the shackle lifts and swings on its long leg and the number climbs out into its loop.
- `art/UndoMachine.tsx`: three levels that slope down the way the liquid runs forward, joined by two glass risers.
  The route is one polyline (`ROUTE`); the wet stretch is cut from it by distance, bulbs fill as the front passes,
  valve plates squash to nothing and come back as their opposite. `ValveRow` is the apprentice's straight version.
- `art/Deck.tsx`: 27 curiosity icons, each a few paths in ink, cream and gold on a disc of the card's ink
  (`curiosityInk`). `DealtTable` flies cards from the pile to `slotOf(place)` and back, and `RisingCard` is the
  finale.
- `art/Storm1978.tsx`: the bolt is rows of typed X's in the typewriter face (`FONT_STACKS.type`), our own shape.
- `art/Envelope.tsx`: the envelope is seen from the back, flap sealed with a gold wax seal (an uneven blob from
  `smoothClosed`, pressed with the show's star). Its top tears off along a fixed zigzag (`TEAR`) as a separate
  strip that flutters away, so the seal is never broken; the card rises from inside the pocket, clipped at the
  opening. `PaperFlecks` are scraps that puff from the tear's ends and flip as they fall. The slate writes leading
  zeros in fainter chalk (`SlateLine.faint`). `acts/always-1089/EnvelopeRig.tsx` places it all and times the
  opening (`openingAt`).
- `art/TitleFlare.tsx`: the poster's title as the envelope opens: thin gold rays from behind the keystone (clipped
  to the poster's top band), a gold glow round the letters, the letters themselves gold, and a gleam clipped to a
  band that runs left to right. Passed to `Stage` as `title`.
- `art/Blackboard.tsx`: `ChalkColumns` writes rows right-aligned in columns with signs, rules, carries, coloured
  bands and notes; `NineTable` is the nine possible differences. What goes on the board for each step is in
  `acts/always-1089/boards.tsx`.
- `art/CalendarMachine.tsx`: three rings of weekday names (`RingFace`, drawn once and rotated: one day is a seventh of
  a turn), a hub with the months round the rim and their easy dates on a separate inner track, a gate of brass over
  the top sector, a marquee of bulbs that chase while the rings turn, and a burst behind it for the answer. A ring
  spinning freely is blurred by a ghost copy and streaks; a ratchet's clicks are not. `CalendarLeaf` is the leaf the
  magician holds up.
- Daylight (`Stage` lighting): the matinee's window can be on the left (the default), the right (Always 1089's Show,
  so the slate on the left stays in shade) or shut (blackboard scenes, so chalk keeps its contrast).
- Reduced motion: the clock stops (no breathing, no turning sunburst), flourishes end at once, crank spins jump;
  deals land at once, the lock is already open, the liquid is already home, the envelope is already open with the
  card risen, and the calendar's rings are already home on the answer.

## Sound

`components/great-remainder/sound.ts` synthesises everything with WebAudio into the kit's effects bus (so the top
bar's mute and volume govern it): gear ticks pitched by gear size, the drum roll, the cymbal, the whoosh of the
flight, the chime of the catch, the dial's refusing "boing", the crowd's gasp and applause, page turns and the
teletype's key click; for 05b, card riffles and deals, a card flip, pipe gurgles (rising bubbles), valve clunks,
the lock's tumbler clicks and spring, the stopwatch's tick, and a tame lightning crackle; for 05c, the envelope's
rip (a swept band of noise with fibre crackles), the strip's paper flutter (soft flaps slowing down), chalk on the
slate, the calendar ring's free-spinning whirr and its ratchet clicks (a heavier click when a ring comes home). `startMurmur` is a low
audience murmur. No samples are loaded.

## Kit integration

- Manifest: `lib/great-remainder/manifest.ts` (emblem: a top hat with a gear; daily epoch 2026-12-07).
- Shell: acts, Mind Duel, the Daily Riddle and 1978 mode report with `usePlayScreen`; the act's pause items are
  "The book of tricks" and the act's other parts. Mind Duel and the Daily Riddle end on the kit's `Results`.
- Keycaps from 05c: Nine in the Middle and Calendar Mind are the two acts' mastery keycaps (`ACTS`); Sealed
  Envelope and the secret The Zero You Kept are awarded by Always 1089's Show, and Born on a … by Doomsday's "A date
  of your own", all through `ctx.award`. The date typed there is component state only and is never saved.
- Progress: `createStore` version 1 and `createProgress`. Keycaps are added by the pure functions in `progress.ts`
  (`afterDuel`, `afterRiddle`, `afterOriginalRound`) and by `ActPlayer`; solved riddles count as finished dailies;
  each Mind Duel counts as a play in the stats.

## Tests

| Command | Proves |
|---|---|
| `npm run check:great-remainder` | Always 1089 for all 90 two-digit, 900 three-digit and 9,000 four-digit starts, by rule and by the sums; Doomsday for all 292,194 days 1600–2399 against two independent reckonings; every number 0–104 round-trips; every single lie is caught by four gears and named by five; every Mind Duel at every level is won by the solver within its cards; ten years of Daily Riddles each have one answer; the 1978 golden behaviours; every Mind Card's contents; the Undo chain undone for every start −50 to 200 and the whole starts; the 1978 Undo golden behaviours; every 21-card start ends in the middle with a digit levelled per deal; Gergonne's 729 sends |
| `npx vitest run tests/unit/great-remainder.test.ts` | The 1978 golden tests, the formula for 73, the dials' refusals, a named liar, the first Daily Riddle pinned |
| `npx vitest run tests/unit/great-remainder-acts.test.ts` | Acts 2–4: the reverse-chain proof (−50 to 200), whole starts, exact decimals, the 1978 Undo golden behaviours, Mind Cards' contents, 21 Cards' middle and Gergonne's slots |
| `npx vitest run tests/unit/great-remainder-1089-doomsday.test.ts` | Acts 5–6: every three- and four-digit start, the 099 case, two digits; every date 1600–2399 against a count of days, 20 July 1969's working, anchors, leap years, refusals |
| `npx playwright test --config playwright.great-remainder.config.ts` | Port 3215 (three spec files; `great-remainder-calendar.spec.ts` covers 05c: both Shows with their edge cases, Reveals, lessons, "A date of your own", Speed Apprentice, the ways out): the stage door, every act's Show → Reveal → Apprentice by mouse and keyboard, the Undo Machine's decimals and its 1978 version, Speed Apprentice, Perform with its crib, Mind Duel, the Daily Riddle, 1978 mode, and every way out |

## Known limits

- Doomsday works in the Gregorian calendar only, 1600 to 2399; dates written in countries still on the Julian
  calendar (Britain before 14 September 1752) get the Gregorian weekday. The Reveal and NOTES.md say so.
- Perform has no envelope or calendar apparatus; the two new acts are not in Perform.
- The Mind Cards' grids are texture on the stage at small sizes; the playbill prints each card large for reading.
- Perform has no Liar's Gear or Undo Machine apparatus yet: the dials, the six cards and the 21 cards.
- The Liar's Gear allows one lie. With two, the gears may name the wrong liar; the magician then admits a tangle.
- The flight's gold dust is faint against the matinee's cream paper.
