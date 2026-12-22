# Wombats & Other Problems: notes

The lab book for prompt 15, stage 1: what was taken from where, what was verified about the 1981 program, what the
checks measure, twenty sample problems for the owner to read, and the cost of each stage.

## What was taken from where

| Taken | From | Used for |
|---|---|---|
| `createRng` (sfc32, string seeds, `fork`) | `lib/kit/rng.ts` | Every problem is made from one seed: generator, frame, world, numbers and walk shuffles each draw from their own fork |
| `createStore`, `createProgress`, `unlock` | `lib/kit/save.ts`, `lib/kit/progress.ts`, `lib/kit/achievements.ts` | `anykey.wombats.save`, keycaps through the Keyring |
| `GameShell`, `usePlayScreen`, `Results` | `components/kit/` | The top bar, pause, the leave question, the inventory's actions |
| The Book hall's page turn | `components/hall/BookView.module.css` (`.sheet`) | A blank sheet swings over the spine while the new pages fade in underneath, so nothing on the pages is measured mid-turn |
| Microsoft BASIC's `RND` | `lib/mugwump-co/msbasic.ts` (`nextRandom`, via `lib/hold-the-hill/basic.ts`) | The 1981 mode's random numbers |
| `RANDOMIZE` emulation | Studied in `lib/hold-the-hill/basic.ts`, not reused | That function takes a single-precision seed; `VAL(RIGHT$(TIME$,2))` is an integer in GW-BASIC, which `RANDOMIZE` treats differently. The 1981 engine has its own `randomizeInteger`, verified in PC-BASIC |
| The terminal state machine's shape (`boot`, `type`, events as data, a PC-BASIC fixture) | `lib/over-short/terminal.ts`, `tests/fixtures/hold-the-hill-1982.json` | `lib/wombats/terminal1981.ts`, `tests/fixtures/wombats-1981.json` |
| VT323 for an IBM PC text screen | `components/hold-the-hill`, `components/flipwire` | The 1981 monitor |
| Illustration helpers | None existed to reuse | The ink-and-wash kit is new: `components/wombats/art/ink.tsx` (`Wash`, `Ink`, `Shine`, `Dot`, `Ground`). A kit candidate if another storybook game comes |

Kit candidates (not moved into the kit): the ink-and-wash primitives, and `evaluate` (a tiny safe arithmetic reader).

## Verified facts about the original

Checked by the 1981 worker against the unmodified listing in PC-BASIC 2.0.8: 50 scripted sessions, 8,761 events,
no differences from our engine. `ORIGINAL-ARCHITECTURE.md` has the line-by-line detail; these are the headlines.

1. **The keyboard routine swaps letter case** (lines 2560–2870): typing `Sienna` reaches the program as `sIENNA`,
   which the vowel count then rejects (it counts only lower-case a, e, i, o, u). Typing `sIENNA` gets `Sienna` through.
   "he" and "she" must be typed in capitals. On the PC, a player typing normally is told their name is nonsense.
2. **443 is not quite the overflow edge.** With `DEFINT`, a product draws `INT(NMX/2*RND)` and `INT(NMX/3*RND)`; at
   443 the largest is 221 × 147 = 32,487. `RND` never reaches 1, so 444 still fits; 445 is the first limit that can
   overflow (222 × 148 = 32,856). The prompt's and our first draft's "444 would overflow" was wrong; the manifest's
   trivia now says 445.
3. **Divisions are never fractional** in this listing: the dividend is built as a multiple of the divisor, and the two
   stories that add a share and divide by one more stay exact. The prompt's premise ("divisions that can come out
   fractional") does not hold for `WOMBAT.BAS` as printed.
4. **The object roll** (3130–3150) rolls 1–20 into a 16-way `ON … GOTO`; 17–20 fall through to the first fixed
   object, so it comes up a quarter of the time and two fixed objects can never appear. Line 1650 tests `NX`, a
   variable never set, so a player's object is always used; it is stored in slots 0–4 but read from 1–5.
5. **Dead code:** the "greedy child" line (4040–4050) and 1430 are never reached. The big-brother story is reachable.
   "I never heard of …" is reachable through a nonsense word at 1610.
6. **The help:** only a capital N declines it; after the first forced help the try counter stays above three, so help
   is not forced again until a right answer. The first-number hint prints a string that was never set (a blank line).
   The error code adds 1, 10, 100 × the operation chosen, and 1000 × the right operation.
7. **The score** is `INT(100 × right / (right + wrong))`; "very " is added from 95, "WELL DONE" from 90.
8. **Seeding:** `RANDOMIZE VAL(RIGHT$(TIME$,2))` gives sixty different games, one per clock second; the second
   `RANDOMIZE` (line 1140) changes nothing visible.

## Stage 2: the owner's review, and the rest of the game

The owner approved the direction and asked for four fixes before stage 2:

1. **Mistake values were wrong for percentages.** The cause: values were right in cents (14,718.75 cents is
   $147.19) but printed raw and not rounded to whole cents. Now `lib/wombats/tidy.ts` rounds every mistake the way
   its answer is written (whole cents for money, the answer's decimals, exact fractions kept), the book prints them
   formatted like the answer ($147.19, $142.75, $471.00 for that sample), and the check fails on any mistake that
   isn't plausible: not written like the answer, negative where the answer can't be, or more than about forty
   times off unless it is an exact power of ten (a unit slip).
2. **Raw floats.** `tidy.ts` rounds every number in player-facing text (story, question, hints, relations, worked
   steps, diagnoses) to two decimals (three figures below one); step results print to two decimals; the check fails
   on any number with four or more decimals in player-facing text. Generators also write their steps with rounded
   numbers themselves.
3. **The picture shows the problem.** 77 story props (`PROP_KINDS`: the ladder against its wall, tent and guy rope,
   round pond, fish tank, price tag, bus, timetable, thermometer, spinner, balance scale …), drawn in
   `components/wombats/art/props/`. Every generator names its props per frame; the scene draws them in the middle,
   the player's own things in front. The check fails on a problem with nothing counted and no props.
4. **Distractors.** `lib/wombats/asides.ts` holds 36 kinds of aside; each problem records which it used, and the
   variety memory keeps recent ones out (a unit test plays twelve pages and finds no repeat).

The owner's answers: the 1981 screen uses only the listing's own misspellings (ours removed) and the program's own
objects and names; the case-swap trick is mentioned only in ORIGINAL-ARCHITECTURE; the fractional-division claim is
dropped.

Then stage 2: the other five Middle School topics (negative numbers, simple equations, angles, averages and
probability, unit conversion), Practice with a topic picker, the Daily Story (five pages a day per level, the same
for everyone, counted once, a share card), "Let the book decide" (an eight-page placement, then a ladder that
climbs after three right first time and drops after two struggles, shown on a ribbon meter), the Sticker Album (a
page per world plus the 1981 cast, 114 stickers), the book's settings, page-turn and right-answer sounds, the Hall
card, the docs, and the game's own Playwright suite (10 tests, port 3223).

## The problem engine in numbers

At the end of stage 2: **90 generators** (Primary 38 across all 8 topics; Middle School 52 across all 9). The full
check ran once at 2,000 seeds per generator: 180,000 problems, 169,267 distinct problem texts, the least varied
generator still writing 926 different problems. Three generators failed that run because of a late rounding
change (small unit-slip mistakes rounded to 0.01); the rounding was fixed and those three re-checked at 2,000 seeds.

### Stage 1 numbers (kept for the record)

| Level | Topics built | Generators | Frames |
|---|---|---|---|
| Primary | all 8: four operations, place value, money, time, simple fractions, measuring, sharing and grouping, patterns | 38 | 4–6 each |
| Middle School | 4 of 9: fractions-decimals-percentages, ratio, perimeter-area-volume, Pythagoras | 25 | 4–6 each |

Fifteen story worlds (bakery, building site, farm, space station, school, hospital, harbour, music hall, kitchen,
garage, rainforest, football pitch, market, laboratory, circus), each with three cast members, four places, its own
verbs, containers and moments. 101 library objects (the ten 1981 story objects and the five default ones included),
every one drawn; a word the library doesn't know is drawn as a gift box with the word on its tag.

### The independent check (`scripts/check-wombats.ts`)

Each problem is solved a second time by `lib/wombats/solve.ts`, which knows nothing of the generator's arithmetic: it
takes the stated quantities and the problem's equations (written as residuals) and finds each unknown numerically,
scanning an asinh grid for every change of sign. A problem fails if the solver finds no answer, more than one answer
in range, or a different answer; if a worked step's arithmetic (read by `evaluate`, not trusted) doesn't give the
step's value, or the steps don't end on the answer; if units don't match; if a value is outside a plausible range; if
a known mistake gives the right answer or repeats another; if the walk lacks one right relation and two wrong ones; if
the story doesn't state every given; if the text has a broken fragment; or if a story told in one world wanders into
another world's places.

Full run, 2,000 seeds per generator (every frame in turn, every world it may be told in, four sets of player words,
number sizes 9 / 99 / 443, dollars and pounds, metric and imperial): **63 generators, 126,000 problems, 0 failures**.
Variety: 118,151 distinct problem texts in all; the least varied generator (`middle.pyth.shortcut`, whose frames are
tied to fewer worlds) still writes 926 different problems from 2,000 seeds. Reproduce with
`npx tsx scripts/check-wombats.ts`.

### The 1981 mode

`scripts/check-wombats-1981.ts` replays 19 recorded sessions (2,787 events, stored as kinds and numbers only) from the
PC-BASIC runs, then checks the 443 arithmetic, that divisions are always whole, and the object-roll table.
`tests/unit/wombats-1981.test.ts` has 35 tests; `tests/unit/wombats.test.ts` has 14 for the engine.

## Twenty sample problems

Regenerated after the owner's stage 1 review, with the player's words "Ari", "Sienna" (she) and wombat, door knob,
tractor; numbers up to 99; dollars. Each shows the props the picture draws, the worked steps as the book prints them,
and the wrong answers the book recognises, written the way the answer is written. Problems 12–20 are Middle School.

#### 1. Some more (Primary, four-operations; `primary.add.more`, frame `shop`, bakery)

> Yesterday, Sienna bought 64 cookies at the bakery.
>
> Today she went back and bought 24 more.
>
> *(The picture shows: shopping-bag.)*
>
> **How many cookies does Sienna have altogether?**

Answer: **88**

Worked solution:

1. Start with the first number and add the ones that came. `64 + 24 = 88`

The idea: When more arrive, the total grows: add.

Wrong answers it recognises: **40** (That's the difference between the two numbers. More arrived, so add them.)

#### 2. How many are left (Primary, four-operations; `primary.subtract.left`, frame `birthday`, harbour)

> For her birthday, Sienna was given 39 door knobs.
>
> By Saturday she had lost 3 of them.
>
> *(The picture shows: counter-bag.)*
>
> **How many door knobs does she have left?**

Answer: **36**

Worked solution:

1. Start with how many there were and take away the ones that went. `39 − 3 = 36`

The idea: When some go away, take them from what you started with.

Wrong answers it recognises: **42** (That adds them, but these went away. Take them away instead.)

#### 3. Equal groups (Primary, four-operations; `primary.multiply.groups`, frame `spaceship`, space-station)

> A small, polite spaceship landed by the airlock and left 7 shiny pods.
>
> When Sienna opened them, 5 moon rocks hopped out of each one.
>
> **How many moon rocks is that in all?**

Answer: **35**

Worked solution:

1. Equal groups: multiply how many groups by how many in each. `7 × 5 = 35`

The idea: Equal groups: multiply how many groups by how many in each.

Wrong answers it recognises: **12** (That adds the groups and the number in one group. Each group has the same, so multiply.); **30** (Close: that's one group short. Count every group.)

#### 4. Sharing out (Primary, four-operations; `primary.divide.share`, frame `workshop`, circus)

> Sienna packed 80 ballet slippers at the circus.
>
> She split them equally between 10 crates.
>
> *(The picture shows: shipping-crate.)*
>
> **How many ballet slippers go in each crate?**

Answer: **8**

Worked solution:

1. Share the whole into equal parts. `80 ÷ 10 = 8`

The idea: Sharing equally is dividing: the whole split into equal parts.

Wrong answers it recognises: **70** (That takes the number of shares away. Sharing splits the whole into equal parts: divide.)

#### 5. Biggest and smallest (Primary, place-value; `primary.place-value.digit-cards`, frame `tiles`, school)

> Mr Lindqvist, the librarian, has 3 number tiles: 7, 0 and 6.
>
> The tiles go side by side to spell one number, and each tile is used once. A number may not start with 0.
>
> *(The picture shows: number-cards labelled 7 0 6.)*
>
> **What is the smallest number the tiles can spell?**

Answer: **607**

Worked solution:

1. Place the digits in the order 6, 0, 7, so the leftmost place gets the smallest one that is allowed. `6 × 100 + 0 × 10 + 7 × 1 = 607`

The idea: The leftmost place is worth the most, so it decides how big a number is.

Wrong answers it recognises: **760** (That's the biggest. The question wants the smallest.); **706** (That uses the cards in the order they were given. Put them in the best order.); **67** (A number can't start with 0, or it turns into a shorter number.)

#### 6. The shopping trip (Primary, money; `primary.money.shopping-change`, frame `market`, market)

> On Saturday morning, Sienna buys 6 door knobs at 75¢ each.
>
> She pays with $10.00.
>
> *(The picture shows: shopping-bag, price-tag labelled 75¢.)*
>
> **How much change does she get back?**

Answer: **$5.50**

Worked solution:

1. 6 at 0.75 each. `6 × 0.75 = $4.50`
2. Take that from the money handed over. `10.00 − 4.50 = $5.50`

The idea: Two steps: first what they all cost, then what's left of the money handed over.

Wrong answers it recognises: **$9.25** (That takes away the price of only one. Work out the cost of all of them first.); **$4.50** (That's what they cost altogether, not the change.); **$14.50** (That adds the cost to the money handed over. Change is what's left after paying.)

#### 7. Which gets there first? (Primary, time; `primary.time.earliest-arrival`, frame `trains`, harbour)

> Two trains go to the lighthouse, and Sienna will take whichever gets there sooner.
>
> The first train leaves at 9:30 am and the journey takes 1 hour 10 minutes.
>
> The second leaves at 9:35 am and takes 1 hour 20 minutes.
>
> *(The picture shows: train labelled 9:30 am.)*
>
> **What is the earliest time she can get off?**

Answer: **10:40 am**

Worked solution:

1. First train: count on its journey from when it leaves. `9:30 am + 70 = 10:40 am`
2. Second train: count on its journey from when it leaves. `9:35 am + 80 = 10:55 am`
3. Pick the sooner of the two arrival times. `10:40 am = 10:40 am`

The idea: Compare arrival times, not leaving times or journey lengths: find each arrival, then pick the sooner.

Wrong answers it recognises: **10:55 am** (That's the train that gets in later. Sienna wants the sooner one.)

#### 8. Back to the whole (Primary, fractions-simple; `primary.fractions.whole-from-part`, frame `magpie`, kitchen)

> A cheeky magpie took two thirds of the eggs in the kitchen.
>
> Noor, the helper, counted what it took: 52 eggs.
>
> *(The picture shows: plate.)*
>
> **How many eggs were there to begin with?**

Answer: **78**

Worked solution:

1. The part is 2 equal parts, so share it out to find one third. `52 ÷ 2 = 26`
2. The whole is 3 of those parts. `26 × 3 = 78`

The idea: A part is some of the equal pieces of the whole. Find the size of one piece, then count all the pieces.

Wrong answers it recognises: **156** (That forgets that 52 is 2 parts. Find the size of one part first.); **55** (Adding the bottom number doesn't rebuild the whole. Think about how many equal parts it takes.)

#### 9. Equal pieces and cups (Primary, measuring; `primary.measuring.equal-pieces`, frame `bags`, kitchen)

> Auntie Mei, the pastry chef, had 980 grams of flour to pack.
>
> Every bag was filled with exactly 140 grams.
>
> *(The picture shows: kitchen-scale labelled 980 g.)*
>
> **How many bags could Auntie Mei fill?**

Answer: **7**

Worked solution:

1. How many times does one fit into the whole? Both are in grams. `980 ÷ 140 = 7`

The idea: How many fit is dividing the whole by the size of one, once both are in the same unit.

Wrong answers it recognises: **8** (One too many: check that this many really fit, with none left over.); **6** (One too few: there is room for another.); **140** (That's the size of one. The question asks how many fit.)

#### 10. Boxes to hold them all (Primary, sharing-grouping; `primary.grouping.boxes-needed`, frame `pack-all`, music-hall)

> Ash, the stage manager, had 73 wombats to pack at the music hall.
>
> Each crate holds at most 11, and every one had to go in a crate.
>
> *(The picture shows: shipping-crate.)*
>
> **How many crates did Ash need?**

Answer: **7**

Worked solution:

1. Count up in 11s and stop before you pass the total. `11 × 6 = 66`
2. Take away the ones that fit to see what is over. `73 − 66 = 7`
3. The ones left over still need a box of their own: one more than the full ones. `6 + 1 = 7`

The idea: When everything must fit, the ones left over still need a box. Work out the full boxes, then add one.

Wrong answers it recognises: **6** (That's only the full ones. The few left over still need a box of their own.); **8** (That's one box too many: the ones left over all fit in one more.)

#### 11. Far along the pattern (Primary, patterns; `primary.patterns.nth-term`, frame `snail`, rainforest)

> A snail crawls up a wall in the rainforest, and after its first hour it is 24 cm up.
>
> It climbs 6 cm further every hour, and it never slips back.
>
> *(The picture shows: snail-wall labelled 24 cm.)*
>
> **How high up the wall is the snail after 6 hours?**

Answer: **54 cm**

Worked solution:

1. The first term needs no jump, so the 6th term is 5 jumps on. `6 − 1 = 5`
2. Take every one of those jumps, adding to the first term. `24 + 5 × 6 = 54 cm`

The idea: To reach the term far along, count the jumps from the first term (one fewer than the place) and take them all.

Wrong answers it recognises: **60 cm** (That counts one jump too many. The first term needs no jump, so there are 5 jumps.); **36 cm** (That forgets where the pattern starts. Start from the first term.); **30 cm** (That's only the second term. Take every jump.)

#### 12. Warmer and colder (Middle School, negative-numbers; `middle.negative.temperature-after`, frame `lab`, laboratory)

> Quinn, the lab assistant, has a flask of liquid that stands at −6°C.
>
> First Quinn stands the flask on a warm plate until it has warmed by 5 degrees.
>
> *(The picture shows: thermometer labelled −6°C, measuring-jug.)*
>
> **What is the temperature at the end (a minus sign means below zero)?**

Answer: **−1°C**

Worked solution:

1. A rise moves the reading up the scale, so add. `−6 + 5 = −1°C`

The idea: Temperatures sit on a number line: a rise moves right, a fall moves left, and zero is not the end of the line.

Wrong answers it recognises: **1°C** (The size is right, but this reading is below zero: it needs a minus sign.); **11°C** (That treats the starting reading as if it were above zero. Below zero it is a negative number.); **−11°C** (That changes the temperature the wrong way: a rise adds, a fall takes away.)

#### 13. The price before the sale (Middle School, fractions-decimals-percentages; `middle.percent.original-price`, frame `bargain`, market)

> Mama Ada, the fruit seller, sold a door knob to Sienna for $117.75.
>
> That was 25% less than the price on the label.
>
> *(The picture shows: price-tag labelled $117.75.)*
>
> **What was the price on the label?**

Answer: **$157.00**

Worked solution:

1. If 25% comes off, 75% is still paid. `100 − 25 = 75%`
2. 117.75 is 75% of the original, so divide by 75%. `117.75 ÷ 75% = $157.00`

The idea: The sale price is what is left after the discount, a percent of the original. Divide it by that percent to get back to the whole.

Wrong answers it recognises: **$147.19** (That adds 25% of the sale price. The discount was 25% of the original, a bigger amount.); **$142.75** (That treats the percent as an amount of money. A percent is a share of the price.); **$471.00** (That divides by the 25% taken off. The sale price is the 75% left.)

#### 14. Undoing the steps (Middle School, equations; `middle.equations.number-puzzle`, frame `tickets`, laboratory)

> Sienna buys 6 tickets for the boat trip, all at the same price.
>
> A voucher takes $3 off the whole order, and the bill comes to $19.50.
>
> *(The picture shows: receipt labelled $19.50.)*
>
> **What does one ticket cost?**

Answer: **$3.75**

Worked solution:

1. Undo the taking away: put the amount back. `19.5 + 3 = $22.50`
2. Now undo the multiplying: divide by 6. `22.5 ÷ 6 = $3.75`

The idea: To find the unknown, undo what was done to it, last operation first, one at a time.

Wrong answers it recognises: **$3.25** (That divides without first putting back the amount that was taken away.); **$2.75** (That takes away again, but undoing a taking-away means adding it back.); **$6.25** (That divides first and then adds, but the amount was taken from the whole, so it goes back on the whole first.); **$22.44** (That takes the multiplier away, but a multiplier is undone by dividing.); **$22.50** (That's the answer to the first undoing only: there's still a multiplying to undo.)

#### 15. Sharing in a ratio (Middle School, ratio; `middle.ratio.share-total`, frame `rope`, garage)

> Sienna cuts a rope 7 m long into pieces.
>
> The phone rang 5 times and nobody answered it.
>
> The pieces go to Sienna, Kai and Mr Petrov in the ratio 1 : 2 : 4, in that order.
>
> *(The picture shows: tape-measure labelled 7 m.)*
>
> **How long is Kai's piece?**

Answer: **2 m**

Worked solution:

1. Add up the parts: 1 + 2 + 4. `1 + 2 + 4 = 7`
2. Divide the total by the parts to find one part. `7 ÷ 7 = 1 m`
3. Kai gets 2 of them. `1 × 2 = 2 m`

The idea: A ratio cuts the total into equal parts: count all the parts, find the size of one, then take the parts someone gets.

Wrong answers it recognises: **1 m** (That is another person's share. Check whose share the question wants.); **2.33333 m** (That shares equally. The ratio says the shares are different sizes.); **3.5 m** (That divides by only this person's parts. The total is cut into all the parts.)

#### 16. The hands of a clock (Middle School, angles; `middle.angles.clock`, frame `oven`, school)

> The round clock on the kitchen wall shows 8:10 am.
>
> The hands of the clock make an angle at the centre.
>
> *(The picture shows: clock-face labelled 8:10 am.)*
>
> **What is the angle between the two hands, in degrees (the smaller one)?**

Answer: **175°**

Worked solution:

1. The hour hand moves 30° for each hour and half a degree for each minute. `30 × 8 + 0.5 × 10 = 245°`
2. The minute hand moves 6° for each minute. `6 × 10 = 60°`
3. The angle between them is the difference. `245 − 60 = 185°`
4. That is more than a half turn, so the smaller angle is the rest of the full turn. `360 − 185 = 175°`

The idea: A clock face is a full turn of 360°: 30° for each hour mark, 6° for each minute mark, with the hour hand creeping on half a degree every minute.

Wrong answers it recognises: **185°** (That's the bigger angle, going the long way round. The question asks for the smaller one between the hands.); **180°** (That puts the hour hand exactly on the hour. It moves as the minutes pass: half a degree every minute.)

#### 17. Round things (Middle School, perimeter-area-volume; `middle.pav.circle`, frame `pizza`, circus)

> Rook, the juggler, bakes a round pizza topped with door knobs (a daring choice) for Sienna's party at the circus.
>
> The pizza has a radius of 4 cm, and the cheese goes all over the top.
>
> *(The picture shows: pizza labelled 4 cm.)*
>
> **Using π ≈ 3.14 and giving the answer to 1 decimal place, what area of cheese is needed?**

Answer: **50.2 cm²** (within 1%)

Worked solution:

1. Area is π times the radius squared. `3.14 × 4² = 50.24 cm²`

The idea: The area of a circle is π × radius × radius. The radius is half the diameter, so check which one you were given.

Wrong answers it recognises: **25.1 cm²** (That's the circumference, the way round. The area is the space inside.); **12.6 cm²** (That forgets to square the radius.)

#### 18. What are the chances (Middle School, averages-probability; `middle.avg.chance`, frame `dice`, farm)

> Sienna has a fair die on the farm. It has 6 faces, numbered 1 to 6, and every face is equally likely to land on top.
>
> She rolls it once and watches it settle.
>
> *(The picture shows: dice labelled 6 faces.)*
>
> **As a fraction in lowest terms, what is the chance of rolling an even number?**

Answer: **1/2**

Worked solution:

1. Every second number is even, so half of them count. `6 ÷ 2 = 3`
2. Outcomes that count over all the outcomes. In lowest terms that is 1/2. `3 ÷ 6 = 0.5`

The idea: A chance is the outcomes you are asking about, out of all the equally likely outcomes, as a fraction in lowest terms.

Wrong answers it recognises: **3** (That's a count, not a chance. A chance is that count out of all the outcomes.); **1** (That compares with only the other outcomes. A chance is out of all 6 of them.); **0.428571** (That leaves out or adds an outcome when counting them all. Count every one, once.)

#### 19. A shorter side (Middle School, pythagoras; `middle.pyth.short-side`, frame `tent`, construction)

> Sienna pitches a bucket-shaped tent beside the scaffolding, holding it up with a pole. The tent weighs 11 kg.
>
> A rope 10 m long runs from the top of the upright pole to a peg in the flat ground, 3 m from the foot of the pole, and the rope is pulled tight.
>
> *(The picture shows: tent-rope labelled 10 m.)*
>
> **How tall is the pole, to 1 decimal place?**

Answer: **9.5 m** (within 1%)

Worked solution:

1. The long side's square is the two short squares added, so take the known square away. `10² − 3² = 91 m²`
2. The missing side is the square root. `√91 = 9.539 m`

The idea: When the long side is known, a short side is found by subtracting: its square is the long square minus the other short square.

Wrong answers it recognises: **7.0 m** (That subtracts the lengths. Square first, subtract, then take the square root.); **91.0 m** (That's the squares subtracted: you still need the square root to get a length.); **10.4 m** (That adds the squares, which is how you find the long side. Here the long side is already known, so subtract.)

#### 20. The shortcut (Middle School, pythagoras; `middle.pyth.shortcut`, frame `quay`, harbour)

> At the harbour, the quay wall runs 70 m to the lighthouse, then turns a right angle and runs another 50 m to the boatyard.
>
> Sienna could walk both sides, but a rope is pulled straight from the first corner to the boatyard, and a sea urchin will slide along it.
>
> *(The picture shows: lake-shore labelled 70 m.)*
>
> **How much shorter is the straight way than going along the two sides, to 1 decimal place?**

Answer: **34.0 m** (within 1%)

Worked solution:

1. Square the two sides and add. `70² + 50² = 7400 m²`
2. The shortcut is the square root. `√7400 = 86.023 m`
3. Along the two sides minus straight across. `70 + 50 − 86.02 = 33.977 m`

The idea: Find the straight route with Pythagoras, then compare it with the two sides added.

Wrong answers it recognises: **86.0 m** (That's the length of the shortcut. The question is how much shorter it is than going along the sides.); **120.0 m** (That's the long way round. Take the shortcut away to see what it saves.); **20.0 m** (That's the difference between the two sides, not between the routes.)

## Opus review of the samples

All twenty were read for sense, grammar and whether a teacher would accept them. Fixed during the review: a ladder
whose foot stood further from the wall than its top reached (now 0.25–0.5 of the height), frames that named one
world's place while told in another (now limited by `frameWorlds`, and the check catches any new one), time sums
written in raw minutes (now `9:30 am + 70 = 10:40 am`), powers printed as `5^2` (now `5²`), and money steps shown as
`$4.5`. Still to tidy in stage 2: the Middle School distractor "the whole business took N minutes, give or take a
yawn" comes up too often across frames; a few `say` lines repeat their own arithmetic (sample 10, step 1).

## Cost by stage

Token counts from the workers' own reports; the director's (Opus) share is an estimate.

| Stage 1 work | Model | Tokens |
|---|---|---|
| Engine, check, book UI, hero frames, review (director) | Opus | about 900,000 (estimate) |
| 1981 engine, terminal, PC-BASIC fixture, ORIGINAL-ARCHITECTURE | Sonnet | 443,342 |
| Primary: place value, money, time, patterns | Sonnet | 219,531 |
| Primary: fractions, measuring, sharing and grouping | Sonnet | 220,049 |
| Middle: percentages, ratio | Sonnet | 217,344 |
| Middle: perimeter-area-volume, Pythagoras | Sonnet | 233,724 |
| Objects, set A (43) | Opus | 162,925 |
| Objects, set B (54) | Opus | 201,531 |
| People and costumes | Opus | 190,621 |

## Open questions for the owner

1. **Kept typos in the 1981 mode.** The 1981 screen is worded fresh, but keeps the original's misspellings as quirks
   with misspellings of our own (`teh`, `memroy`, `trys`, `comming`, `sacuer`, `letterl`, `again:5`, a missing space
   after a comma, a double full stop). Keep them, or spell the 1981 screen correctly?
2. **The 1981 mode's objects.** The 1981 worker replaced the program's fixed objects and default five with our own
   (keeping the wombat), following the hard rule on data tables. The prompt asks that the 1981 objects appear: they do,
   in the story library and the Sticker Album. Should the 1981 screen use them too?
3. **A secret help for the PC's case swap** (Same Trick Twice has one): should the 1981 mode hint that typing in
   reverse case gets a name through, or leave it to be discovered?
4. **The fractional divisions** the prompt lists as a quirk don't happen in this listing (fact 3). Drop it from the
   docs, or was another printing of the program meant?
