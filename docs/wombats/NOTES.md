# Wombats & Other Problems: notes

The lab book for prompts 15 and 15b: what was taken from where, what was verified about the 1981 program, what the
checks measure, sample problems for the owner to read, the independent reviewers' reports, and the cost of each stage.
Prompt 15b (High School and University) is the last section.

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
2. The missing side is the square root. `√91 = 9.54 m`

The idea: When the long side is known, a short side is found by subtracting: its square is the long square minus the other short square.

Wrong answers it recognises: **7.0 m** (That subtracts the lengths. Square first, subtract, then take the square root.); **91.0 m** (That's the squares subtracted: you still need the square root to get a length.); **10.4 m** (That adds the squares, which is how you find the long side. Here the long side is already known, so subtract.)

#### 20. The shortcut (Middle School, pythagoras; `middle.pyth.shortcut`, frame `quay`, harbour)

> At the harbour, the quay wall runs 70 m to the lighthouse, then turns a right angle and runs another 50 m to the boatyard.
>
> Sienna could walk both sides, but a rope is pulled straight from the first corner to the boatyard, and a sea urchin will slide along it.
>
> *(The picture shows: quay-wall labelled 70 m. Before prompt 15b's fix it drew a lake shore.)*
>
> **How much shorter is the straight way than going along the two sides, to 1 decimal place?**

Answer: **34.0 m** (within 1%)

Worked solution:

1. Square the two sides and add. `70² + 50² = 7400 m²`
2. The shortcut is the square root. `√7400 = 86.02 m`
3. Along the two sides minus straight across. `70 + 50 − 86.02 = 33.98 m`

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

## The owner's answers (prompt 15's checkpoint)

The four questions asked at stage 1 were answered by the owner, and the answers are built in:

1. **Typos in the 1981 mode.** Only the original listing's own misspellings are kept, as quirks; every misspelling
   we had invented is gone. The rest of each line on the 1981 screen is worded fresh, as hard rule 1 requires.
2. **The 1981 mode's objects.** The 1981 screen uses the program's own objects and its default five, as the program
   did.
3. **The PC's case swap.** Left to be discovered. It is described only in
   [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md), never on screen or in the player's docs.
4. **Fractional divisions.** The prompt was wrong: this listing never divides badly. The claim is gone from the docs.

## Prompt 15b: High School and University

### What was built

Both new levels, on the same engine, book and help as Primary and Middle School, plus two Middle School topics the
architect found missing. At the end of 15b the book has **162 generators**: Primary 38, Middle School 60 (52 + 8 new),
High School 41 across all 16 topics, University 23 across all 7. Every High School and University generator has an
**oracle**, a second road to its answer (ADR 0038). New in the engine: oracles and their numeric tools, a block solver
for simultaneous equations, algebra lines in steps (`Step.show`), generator-written wrong fills for the walk
(`Step.wrong`), trig, logs, hyperbolics and erf in the steps' notation, standard form shown and typed, fractions and
mixed numbers shown as fractions, choice answers with a line in the book and diagnosed wrong options, one rounding rule
for every number in a step, a props-against-story check, and twenty new diagram kinds and variants (graphs with
shading and tangents, solids of revolution, vectors, circuits, forces, heat in strips, bars, fins and layered walls,
pipe profiles, narrowings and funnels, a tank with its jet, waves, standing waves and echoes, probability trees,
charts, matrices, tracks, circle sectors and segments, solids, similar shapes, stacked fraction bars). 41 new story
props (`set-c`, `set-d`). Placement and adaptive play run across all four levels (six rungs); three new keycaps:
*Zero at the Wall*, *Under the Curve*, *Graduate*.

### The owner's review of stage 1, and what changed

1. **Samples and reviewer's report missing from NOTES.md.** Both are below: a fresh independent reviewer read 40
   random problems after the review (round C) and 50 more at the end (round D), and the twenty samples are
   regenerated from the finished generators.
2. **The welded tail was drawn as a plate held at one corner.** The `plate` diagram is now a flat strip welded across
   its whole end to a post, its length measured along it, "?" at the asked place; every University fin frame and the
   High School tab use it. Every High School and University diagram was then checked against its own story, twice,
   by an agent looking at each one beside its story (`/wombats/lab?sheet=stories`): 32 mismatches the first time, 51
   (mostly in the new generators) the second, all fixed.
3. **The owner's addition: coverage gaps.** Middle School fractions and decimals (five generators: unlike
   denominators, mixed numbers, multiplying and dividing, fractions and decimals both ways, ordering), similar shapes
   and scale (three), and at High School surface area and volume of cylinders, cones and spheres (three) and
   coordinate geometry (three).

### Generators per topic

High School:

| Topic | Generators | Ids (frames) |
|---|---|---|
| Linear and simultaneous equations | 2 | `high.simultaneous.two-prices` (5), `high.linear.break-even` (5) |
| Quadratics | 2 | `high.quadratic.pen-or-arc` (7), `high.quadratic.peaks` (4) |
| Growth and decay | 2 | `high.exponential.growth` (5), `high.exponential.half-life` (5) |
| Sequences | 3 | `high.sequences.arithmetic` (4), `high.sequences.geometric` (4), `high.sequences.compare` (4) |
| Trigonometry | 3 | `high.trig.elevation` (7), `high.trig.cosine-rule` (5), `high.trig.sine-rule` (4) |
| Circles | 3 | `high.circles.sectors` (9), `high.circles.chords` (6), `high.circles.wheels` (6) |
| Surface area and volume | 3 | `high.solids.cylinders` (7), `high.solids.cones-spheres` (8), `high.solids.composite` (7) |
| Coordinate geometry | 3 | `high.coordinates.two-points` (5), `high.coordinates.line-equation` (4), `high.coordinates.lines-meet` (5) |
| Vectors | 2 | `high.vectors.crossing` (6), `high.vectors.resultant` (4) |
| Kinematics | 3 | `high.kinematics.braking` (5), `high.kinematics.vertical` (5), `high.kinematics.horizontal-launch` (6) |
| Forces | 2 | `high.forces.push` (7), `high.forces.slope-and-lift` (7) |
| Energy and power | 3 | `high.energy-power.energy-changes` (6), `high.energy-power.work-power` (7), `high.energy-power.efficiency-cost` (7) |
| Heat | 2 | `high.heat.welded-bar` (6), `high.heat.warming` (6) |
| Waves | 3 | `high.waves.wave-speed` (4), `high.waves.echoes` (4), `high.waves.strings` (4) |
| Electricity | 2 | `high.electricity.series` (5), `high.electricity.parallel-power` (5) |
| Probability and statistics | 3 | `high.probability-statistics.combined-events` (4), `high.probability-statistics.spread` (4), `high.probability-statistics.expectation` (4) |

University:

| Topic | Generators | Ids (frames) |
|---|---|---|
| Rates and optimisation | 3 | `university.calculus.optimise` (7), `university.calculus.related-rates` (5), `university.calculus.rate-of-change` (5) |
| Areas and volumes | 3 | `university.integration.area-under` (6), `university.integration.volume-revolution` (7), `university.integration.work-and-means` (5) |
| Differential equations | 3 | `university.ode.newton-cooling` (5), `university.ode.logistic` (5), `university.ode.draining-and-mixing` (5) |
| Fluid mechanics | 4 | `university.fluids.pipe-profile` (7), `university.fluids.pipe-flow` (7), `university.fluids.continuity-bernoulli` (5), `university.fluids.torricelli` (5) |
| Heat transfer | 4 | `university.heat.welded-fin` (5), `university.heat.transient-soak` (4), `university.heat.lumped-cooling` (4), `university.heat.composite-wall` (4) |
| Mechanics | 3 | `university.mechanics.oscillation` (4), `university.mechanics.drag-fall` (4), `university.mechanics.damped-swing` (4) |
| Linear algebra and probability | 3 | `university.linear-algebra.three-unknowns` (6), `university.probability.normal` (4), `university.probability.counting` (6) |

Middle School, new in 15b:

| Topic | Generators | Ids (frames) |
|---|---|---|
| Fractions and decimals | 5 | `middle.fractions.add-unlike` (6), `middle.fractions.mixed-numbers` (5), `middle.fractions.multiply-divide` (12), `middle.fractions.decimals` (9), `middle.fractions.ordering` (6) |
| Similar shapes and scale | 3 | `middle.similar.shadows` (6), `middle.similar.map-scale` (6), `middle.similar.enlargement` (8) |

### The independent check, once at the end

`npx tsx scripts/check-wombats.ts` at 2,000 seeds a generator: **162 generators, 324,000 problems, 0 failures.** Every
High School and University problem was also solved by its oracle (numerical integration where the generator used an
antiderivative, RK4 where it used the closed form, shooting for fins, a finite-difference grid for transient
conduction, time-stepped simulation for motion, enumeration or Monte Carlo for chance, iterative elimination for
systems), and agreed to a part in a thousand (five in a thousand for the Monte Carlo and finite-difference oracles).

| Level | Generators | Problems | Distinct texts | Least varied generator |
|---|---|---|---|---|
| Primary | 38 | 76,000 | 72,064 | 1,506 |
| Middle School | 60 | 120,000 | 112,929 | 926 |
| High School | 41 | 82,000 | 81,235 | 1,795 |
| University | 23 | 46,000 | 45,246 | 1,725 |

Also at the end: 96 unit tests (`wombats.test.ts`, `wombats-1981.test.ts`, the new `wombats-science.test.ts`,
manifest, keyring), 12 end-to-end tests including a High School and a University Story Time played through the guided
walk, ESLint and TypeScript clean. The new end-to-end tests caught two real faults, both fixed: the walk could not read
back standard form ("10⁻³") from its own working, and it turned down a worked-out step typed to more decimals than the
book prints.

### The independent reviewers

Four rounds, each by an agent that wrote none of the generators, each reading random problems in full and recomputing
every answer, step and mistake.

| Round | When | Problems | Answers wrong | Errors | Issues | Nits |
|---|---|---|---|---|---|---|
| A | stage 1 | 40 | 0 | 5 | not tallied | not tallied |
| B | stage 1, after A's fixes | 40 | 0 | 5 | not tallied | not tallied |
| C | after the owner's review | 40 (10 per group) | 0 | 5 | 12 | 22 |
| D | end of stage 2 | 50 (10 per group, the new Middle School topics as a fifth) | 0 | 2 | 18 | 23 |

No round found a wrong answer. What they found, and what changed for good:

- **Explanations that were false for the number they explained** (round A's "doubles the time constant", round C's
  "never takes the square root" for h ÷ g, round C's "everything since the start" for an antiderivative not zero at the
  start). Every mistake is now required to be exactly what its slip gives, and generators were re-read for the same
  slip in frames nobody sampled.
- **Printed working that led to a different answer** (round B: 98.96 carried as 99.22). Above Middle School each step's
  value is now what its printed arithmetic gives, and the check fails a step that uses an earlier result other than as
  printed, or a last step the book would mark wrong.
- **Set-ups that could not happen** (round C: a lagged strip reaching steady state in ten minutes, a tank overflowing
  before the stretch asked about; round D: a beam whose hook lands past its end). Fixed, and guarded so they are
  redrawn rather than printed.
- **Unrealistic numbers** (round C: grain piled at 48°; round D: a skier at 121 km/h, a car's road resistance 3.6 times
  the real figure, a cello string that is not one, a rod whose stated mass contradicted its size, quenching at 270°C).
  Ranges were rebuilt from real objects: angle of repose 24–34°, a skier's run losing 65–85% to friction and air, road
  resistance from rolling and air drag, a table of real instruments' open strings, masses from density and size.
- **Text belonging to another frame** (tank wording in a grain-pile problem, shadow wording in photo enlargements).
- **Pictures** (the diagram printing the answer in a series circuit, a voltmeter across the wrong lamp, props the
  story never names): see the audits above.

The full reports of rounds C and D are at the end of this file, as the reviewer wrote them; every finding in both was
fixed before the final check. Round D's summary by group: Middle School's new topics had their problems in shared generator text; High School maths solid apart
from the impossible beam; High School physics needed tighter, real ranges; University technically strong, with a few
gaps in diagrams and set-up.

### Hero frames

In `docs/wombats/media/hero/`: `welded-plate-light.png`, `welded-plate-dark.png` (re-shot after the owner's review:
the tail as a strip welded across one end), `pipe-light.png`, `pipe-dark.png`, `calculus-graph-light.png`,
`calculus-graph-dark.png`, `university-walk-light.png`, and the re-shot `middle-diagram-light.png` and
`middle-diagram-dark.png` (the ladder against the wall).

### Cost by stage

| 15b work | Model | Tokens |
|---|---|---|
| Stage 1: seven generator writers (29 generators and oracles) | Opus | about 2,600,000 |
| Stage 1: diagrams and 25 props; prop fixes in Primary and Middle School; reviewer rounds A and B | Opus | about 1,250,000 |
| Stage 2: eleven generator writers (new topics, the owner's additions) | Opus | 3,360,000 |
| Stage 2: two fix rounds (nine fixers) and the last data pass | Opus | 2,370,000 |
| Stage 2: the artist (renderers, 19 props, audit fixes) | Opus | 558,000 |
| Stage 2: reviewer rounds C and D, diagram audits 1 and 2 | Opus | 1,060,000 |
| Director (design, engine, review, docs) | Opus | about 1,500,000 (estimate) |

### For the owner

- **Ordering fractions**: the number line in "which is biggest" places only the values the story already gives as
  decimals, so it never gives the order away; a fraction's place is the player's to find. Kept that way unless you
  prefer marks.
- **Mains supplies** are drawn with a battery symbol in the circuit diagram; the stories say "supply".
- **Topics with two generators** (simultaneous equations, quadratics, growth and decay, vectors, forces, heat,
  electricity at High School): each has 5–7 frames and asks its question several ways; a third generator each is the
  natural next step if you want more.
- **Expression answers** ("which is the derivative?") are supported by the types and the choice line but no
  generator asks one yet.

### Twenty sample problems (High School, University and the new Middle School topics)

Drawn with the default player words ("Sienna", wombat), one per generator, chosen to cover the owner's two examples
(1–4), every University topic, and the new High School and Middle School topics. Each shows the props the picture
draws, the question with its tolerance, the worked steps with their algebra as the book prints them, the wrong
answers the book recognises, and the labels on the diagram.

#### 1. The welded bar (High School, heat; `high.heat.welded-bar`, frame `plate`, bakery)

> Sienna is welding the hanger for a sign in the shape of a wombat. The hanger is a flat brass tab, 40 mm wide and 7 mm thick, welded across one end to a steel post 0.8 m tall, and it reaches 0.25 m out to a clamp.
>
> Brass conducts heat at 110 W/(m·K). Once the temperatures have settled after a long weld, the weld holds the post end of the tab at 570°C, while the clamp keeps the far end at the air temperature of 11°C.
>
> The tab is lagged along its length, so none of the heat escapes from its sides, and the heat flows steadily from the weld to the clamp.
>
> *(The picture shows: welded-plate.)*
>
> **At what rate does heat flow along the tab, from the weld to the clamp?** *Within 1% counts as right.*

Answer: **68.9 W**

Worked solution:

1. Find the cross-section in square metres: millimetres times millimetres, then a million to the square metre. *A = width × thickness*. `40 × 7 ÷ 1,000,000 = 2.8 × 10⁻⁴ m²`
2. Find how far apart the end temperatures are. *ΔT = hot end − cold end*. `570 − 11 = 559 K`
3. Heat flows at the conductivity times the area times the temperature difference, shared over the length. *Q/t = kAΔT ÷ L*. `110 × 2.8 × 10⁻⁴ × 559 ÷ 0.25 = 68.87 W`

The idea: Steady heat flow through a uniform solid is the conductivity times the area times the temperature difference, divided by the length of the path.

Wrong answers it recognises: **68,869 W** (That treats the area as thousandths of a square metre. A million square millimetres make a square metre.); **17.2 W** (That forgets to divide by the length of the path.); **4.30 W** (That multiplies by the length. A longer path slows the heat, so divide.)

The diagram: heat (plate): “570°C”, “11°C”, “0.25 m”, “Q = ?”, “40 mm × 7 mm”

#### 2. The welded plate (University, heat-transfer; `university.heat.welded-fin`, frame `sculpture`, school)

> Sienna is welding a life-size wombat out of stainless steel plate for the parade at school, with a wombat in its paws. The tail is a flat strip welded to the body at one end, and the weld holds that end at 390°C long enough for the temperatures along the tail to settle.
>
> The tail is 5 cm wide and 7 mm thick, and it sticks out 15 cm from the weld. Its end face is tiny, so treat the tip as insulated: no heat leaves it. Stainless steel conducts heat at 14.9 W/(m·K) and has a density of 7900 kg/m³.
>
> The air around the sculpture is still, at 14°C, and the convection coefficient between the tail and the air is 18 W/(m²·K). Ignore radiation.
>
> *(The picture shows: welded-plate.)*
>
> **What temperature does the free end of the tail settle at?** *Within 1% counts as right.*

Answer: **52.3°C**

Worked solution:

1. Find m from the tail's perimeter P = 2(w + t) and cross-section A = wt, all in metres. *m = √(hP ÷ (kA))*. `√(18 × 2 × (0.05 + 0.007) ÷ (14.9 × 0.05 × 0.007)) = 19.84 per m`
2. At the tip x = L, so the excess over the air there is θ₀ ÷ cosh(mL). *θ_tip = (T₀ − T∞) ÷ cosh(mL)*. `(390 − 14) ÷ cosh(19.84 × 0.15) = 38.25 K`
3. Add that excess to the air temperature. *T = T∞ + θ*. `14 + 38.25 = 52.25°C`

The idea: Along a fin with an insulated tip the excess over the air falls as cosh(m(L − x)) ÷ cosh(mL), where m = √(hP/(kA)).

Wrong answers it recognises: **386°C** (That leaves m out of the cosh. Its argument is mL, a pure number.); **33.2°C** (That's the endless-strip formula. With an insulated tip the excess left is θ₀ ÷ cosh(mL).); **39.7°C** (That shrinks the whole °C reading. Only the excess over the air, T₀ − T∞, dies away.)

The diagram: heat (plate): “390°C”, “14°C, h = 18 W/(m²·K)”, “15 cm”, “5 cm × 7 mm”, “?”

#### 3. The pipe (University, fluid-mechanics; `university.fluids.pipe-profile`, frame `glass-tube`, laboratory)

> Quinn, the lab assistant, sets up a flow experiment in the laboratory: water from a header tank runs through a straight glass pipe 2 m long and 4 mm across the inside, at a mean speed of 10.5 cm/s.
>
> The water is at 10°C, where its density is 1000 kg/m³ and its kinematic viscosity is 1.31 × 10⁻⁶ m²/s.
>
> Sienna slips a tiny bead shaped like a moon rock into the water. It weighs the same as the water it pushes aside and drifts along with the flow, keeping 0.9 mm from the centre of the pipe all the way along.
>
> *(The picture shows: pipe-section.)*
>
> **What is the speed of the bead?** *Within 1% counts as right.*

Answer: **16.7 cm/s**

Worked solution:

1. First check that the flow is laminar. With the speed and the diameter in metres (10.5 cm/s = 0.105 m/s, 4 mm = 0.004 m), work out the Reynolds number. Below 2300 the flow is laminar: smooth layers sliding over one another. *Re = v̄D/ν*. `0.105 × 0.004 ÷ (1.31 × 10⁻⁶) = 320.61`
2. The liquid touching the wall sticks to it (the no-slip condition), so the speed rises from zero at the wall to its greatest at the centre. For the laminar parabola, the centre runs at twice the mean speed. *v_max = 2v̄*. `2 × 10.5 = 21 cm/s`
3. Distances across the pipe are measured from the centre, so you need the radius: half the diameter. *R = D ÷ 2*. `4 ÷ 2 = 2 mm`
4. Put the bead's distance from the centre into the parabola. *v = v_max(1 − r²/R²)*. `21 × (1 − 0.9² ÷ 2²) = 16.75 cm/s`

The idea: In slow, laminar pipe flow the liquid touching the wall sticks to it (no slip), so the speed climbs along a parabola from zero at the wall to twice the mean speed at the centre.

Wrong answers it recognises: **8.37 cm/s** (That starts the parabola from the mean speed. Double the mean to get the centre speed first.); **19.9 cm/s** (That uses the diameter as the radius. R runs from the centre to the wall, half the diameter.); **11.6 cm/s** (That drops the square: the speed falls as 1 − r²/R², a parabola, not a straight line.)

The diagram: pipe: “4 mm”, “mean 10.5 cm/s”, “max”, “? at 0.9 mm”

#### 4. Pipe flow (University, fluid-mechanics; `university.fluids.pipe-flow`, frame `cooling-coil`, bakery)

> Priya, the cake decorator, checks the cooling coil of the chocolate tempering machine at the bakery: a copper pipe 8 m long and 6 mm across the inside, with cold water running through it at a mean speed of 24.5 cm/s.
>
> The water is at 10°C, where its density is 1000 kg/m³ and its kinematic viscosity is 1.31 × 10⁻⁶ m²/s.
>
> At the far end, Sienna catches the water in a bucket that holds 5 l.
>
> *(The picture shows: pipe-section.)*
>
> **How long does the bucket take to fill, in minutes?** *Within 1% counts as right.*

Answer: **12.0 min**

Worked solution:

1. Work in metres: the diameter is 6 mm = 0.006 m. The cross-section is a circle. *A = πD²/4*. `π × 0.006² ÷ 4 = 2.83 × 10⁻⁵ m²`
2. The flow rate is the mean speed times the area, with the speed in metres a second (24.5 cm/s = 0.245 m/s). A cubic metre holds 1000 litres, and a minute is 60 seconds. *Q = v̄A*. `0.245 × (2.83 × 10⁻⁵) × 1000 × 60 = 0.416 l/min`
3. The time is the volume divided by the flow rate, both in litres. *t = V ÷ Q*. `5 ÷ 0.416 = 12.02 min`

The idea: The flow rate is the mean speed times the area across the pipe; the mean already averages the still liquid at the wall (no slip) and the fast liquid in the middle.

Wrong answers it recognises: **3.01 min** (That uses the diameter as the radius, so the flow comes out four times too big and the time too short.); **6.01 min** (That doubles the mean speed, as if the centre speed held all the way across.)

The diagram: pipe: “6 mm”, “mean 24.5 cm/s”, “? min to fill”

#### 5. The best value (University, calculus; `university.calculus.optimise`, frame `crate`, hospital)

> Sienna builds an open crate from a square sheet of plywood 66 cm on each side, which is 6 mm thick, and the thickness can be ignored.
>
> She cuts a square out of each corner, all the same size, and folds up the four flaps to make the sides of the crate.
>
> *(The picture shows: shipping-crate.)*
>
> **What is the largest capacity of the crate, in litres?** *Within 1% counts as right.*

Answer: **21.3 l**

Worked solution:

1. The crate has height x and a base of 66 − 2x by 66 − 2x, so V = x(66 − 2x)². Set the derivative to zero and take the smaller root, because the larger would cut away more than the sheet has. The second derivative is negative at the smaller root, so it is a maximum. *dV/dx = 12x² − 528x + 4356 = (6x − 66)(2x − 66) = 0*. `66 ÷ 6 = 11 cm`
2. The base is the sheet side with a corner square cut from each end. *66 − 2x*. `66 − 2 × 11 = 44 cm`
3. The volume, in cubic centimetres, divided by 1000 is the capacity in litres. *1 litre = 1000 cm³*. `11 × 44 × 44 ÷ 1000 = 21.3 l`

The idea: A smooth quantity is largest or smallest where its slope is zero: write it as a function of one variable, set the derivative to zero, then check the second derivative to see which kind of point you have found.

Wrong answers it recognises: **33.3 l** (That takes away only one corner cut from each side of the base. There is one at each end of a side.); **21,296 l** (That is the volume in cubic centimetres. Divide by 1000 for litres.)

The diagram: graph: “cut x (cm)”, “volume (cm³)”, “V(x)”, “largest capacity = ?”

#### 6. Area under a curve (University, integration; `university.integration.area-under`, frame `bed`, rainforest)

> A flower bed in the rainforest has a straight edge along the ground and a curved edge opposite it, y = 1.5 e^(−0.1x) metres above the straight one, where x is the distance in metres along it. Sienna has planted 29 shrubs in it.
>
> The bed is cut off by two straight lines across it, at x = 1 and x = 5, both in metres.
>
> *(The picture shows: garden-bed.)*
>
> **What is the area of the bed?** *Within 1% counts as right.*

Answer: **4.47 m²**

Worked solution:

1. Find an antiderivative of the height of the edge and put in the upper limit, x = 5. *F(x) = −(1.5 ÷ 0.1)e^(−0.1x), and its size is (1.5 ÷ 0.1)e^(−0.1x)*. `1.5 ÷ 0.1 × exp(−0.1 × 5) = 9.1 m²`
2. Put in the lower limit, x = 1. `1.5 ÷ 0.1 × exp(−0.1 × 1) = 13.57 m²`
3. The antiderivative runs negative here, so work with its size: the total is the size at the start minus the size at the end. *total = |F(1)| − |F(5)|*. `13.57 − 9.1 = 4.47 m²`

The idea: The area under a curve between two lines is a definite integral: the antiderivative at the upper limit minus the antiderivative at the lower limit.

Wrong answers it recognises: **13.6 m²** (That is the size at the start alone. Take away the size at the end.); **3.64 m²** (That multiplies the height of the edge at the end by the length of the bed, as if it never changed. It changes all the way along, so integrate.); **0.447 m²** (That leaves out the division by the number multiplying x in the exponent when integrating an exponential.)

The diagram: graph: “distance x (m)”, “height y (m)”, “y(x)”, “area = ?”

#### 7. Cooling down (University, differential-equations; `university.ode.newton-cooling`, frame `kettle`, bakery)

> Priya, the cake decorator, switches off a kettle at the bakery just as the water boils, at 99°C. The room is a steady 20°C, and the kettle holds 1.6 litres of water.
>
> Assume the water cools by Newton's law of cooling: the gap between it and the room shrinks at a rate proportional to the gap. Priya reads the temperature after 17 min: the water has cooled to 83°C.
>
> *(The picture shows: kettle.)*
>
> **How long after the kettle was switched off will it be before the water has cooled to 43°C?** *Within 1% counts as right.*

Answer: **92.7 min**

Worked solution:

1. The reading after 17 minutes fixes the cooling constant k: the gap above the room has shrunk from 79 K to 63 K. *T − Tₐ = (T₀ − Tₐ)e^(−kt), so k = ln[(T₀ − Tₐ) ÷ (T₁ − Tₐ)] ÷ t*. `ln((99 − 20) ÷ (83 − 20)) ÷ 17 = 0.0133 per min`
2. Compare the gap at the start with the gap at the temperature to reach. *ratio = (T₀ − Tₐ) ÷ (T − Tₐ)*. `(99 − 20) ÷ (43 − 20) = 3.43`
3. The gap shrinks by e^(−kt), so the logarithm of the ratio, divided by k, is the time. *t = ln(ratio) ÷ k*. `ln(3.43) ÷ 0.0133 = 92.67 min`

The idea: Newton's law of cooling: the gap above the surroundings shrinks like e^(−kt), so two readings fix k and then the curve answers anything else.

Wrong answers it recognises: **80.4 min** (That used the whole temperatures instead of the gaps above the surroundings, in k and in the ratio.); **62.6 min** (k is right, but the ratio must use the gaps above the surroundings, not the whole temperatures.); **134 min** (That treats 1 ÷ k as a half-life. It is the time for the gap to shrink by a factor e; halving takes ln 2 ÷ k.); **40.3 min** (log is base 10. The exponential is undone by the natural logarithm, ln.)

The diagram: graph: “time (min)”, “temperature (°C)”, “T”, “surroundings 20°C”, “99°C”, “83°C”, “43°C at ?”

#### 8. Heat soaking in (University, heat-transfer; `university.heat.transient-soak`, frame `cold`, circus)

> Sienna has cast a solid copper wombat, holding a clown nose, on a block base 15 cm deep, and it has been sitting at 20°C. She stands it on the frozen surface of the ice rink, which holds the bottom face of the base at −3°C from that moment on. A thermometer probe is set into the base to read the temperature inside.
>
> Copper has a thermal diffusivity of 1.17 × 10⁻⁴ m²/s and a conductivity of 401 W/(m·K). The base is far thicker than the depth the heat reaches in the time that matters, so treat it as semi-infinite.
>
> *(The picture shows: thermometer.)*
>
> **How long after the base is stood on its cold surface is it before the metal 24 mm in from the face reaches 14°C?** *Within 1% counts as right.*

Answer: **1.95 s**

Worked solution:

1. First, the share of the starting difference still left when it reaches the stated temperature. *(T − Ts) ÷ (Ti − Ts) = erf(z)*. `(14 − (−3)) ÷ (20 − (−3)) = 0.739`
2. Read the erf table backwards: erf(z) = 0.739 when z = 0.795. Then z = x ÷ (2√(αt)), so t = x² ÷ (4αz²), with x in metres. *z = erf⁻¹(0.739) = 0.795, t = x² ÷ (4αz²)*. `(24 ÷ 1000)² ÷ (4 × 1.17 × 10⁻⁴ × 0.795²) = 1.95 s`

The idea: A face suddenly held at a new temperature sends the change into a thick solid as erf(x ÷ (2√(αt))): the depth reached grows with the square root of time.

Wrong answers it recognises: **3.89 s** (Squaring 2√(αt) gives 4αt: the 4 belongs in the bottom, not a 2.); **2.25 s** (That puts the erf value in place of z. Undo the erf first.); **22.2 s** (That uses the share of the change already made; erf(z) is the share still left.)

The diagram: heat (wall): “−3°C”, “20°C”, “24 mm”, “14°C”

#### 9. Back and forth (University, mechanics; `university.mechanics.oscillation`, frame `spring`, rainforest)

> Dr Luz, the explorer, fastens a spring of stiffness 28.8 N/m to a clamp in the rainforest and hangs a block of mass 0.2 kg from it. The spring is 33 cm long when relaxed.
>
> Sienna pulls the block down 19 cm from where it hangs at rest and lets go. Ignore friction and the air, so the bobbing is simple harmonic motion that never dies away.
>
> *(The picture shows: spring-mass.)*
>
> **What is the speed of the block 0.7 s after it is let go?** *Within 1% counts as right.*

Answer: **1.95 m/s**

Worked solution:

1. A mass on a spring is simple harmonic motion, and its angular frequency comes from the stiffness and the mass. *ω = √(k ÷ m)*. `√(28.8 ÷ 0.2) = 12 per s`
2. Multiply ω by the time to get the angle the motion has turned through, in radians. *angle = ωt*. `12 × 0.7 = 8.4`
3. Change the 19 cm pulled into metres, so the speed comes out in metres a second. `19 ÷ 100 = 0.19 m`
4. The velocity follows a sine, and the speed is its size. It is greatest at the middle, so Aω is its ceiling. *v = −Aω sin(ωt)*. `0.19 × 12 × abs(sin(8.4)) = 1.95 m/s`

The idea: Anything that obeys x″ = −ω²x swings as x = A cos ωt: ω fixes the period 2π ÷ ω, and the speed is greatest at the middle, Aω.

Wrong answers it recognises: **1.18 m/s** (The speed follows a sine here: it is zero at the start, when it is let go.); **0.333 m/s** (That reads the angle in degrees. ωt is in radians.); **195 m/s** (The amplitude is still in centimetres, so that is centimetres a second.); **2.28 m/s** (That is the greatest speed, only reached at the middle. Multiply by |sin(ωt)|.)

The diagram: graph: “time (s)”, “displacement below rest (cm)”, “x”, “19 cm”, “speed here?”

#### 10. Three unknowns (University, linear-algebra-probability; `university.linear-algebra.three-unknowns`, frame `orders`, music-hall)

> Maestra Ruiz, the conductor, is going through the takings at the music hall. Three bookings were paid for, but the price list has gone missing.
>
> The first booking was for 6 stalls seats, 2 circle seats and 3 balcony seats, and came to $277. The second booking was for 6 stalls seats, 3 circle seats and 5 balcony seats, and came to $334.50. The third booking was for 6 stalls seats, 6 circle seats and 4 balcony seats, and came to $381.
>
> The takings for the whole day came to $1,092.50. Every booking was charged at the same three prices.
>
> *(The picture shows: receipt.)*
>
> **What does one balcony seat cost?**

Answer: **$18.00**

Worked solution:

1. Set the coefficients out as a grid, one row for each fact and one column for each unknown, and find the determinant D by expanding along the first row. Name the entries a, b, c along the top row, d, e, f along the middle row and g, h, i along the bottom row. *D = a(ei − fh) − b(di − fg) + c(dh − eg)*. `6 × (3 × 4 − 5 × 6) − 2 × (6 × 4 − 5 × 6) + 3 × (6 × 6 − 3 × 6) = −42`
2. Replace the column that belongs to the price of one balcony seat with the right-hand sides and find that determinant the same way. *D_z is D with column 3 replaced by the right-hand sides*. `6 × (3 × 381 − 334.5 × 6) − 2 × (6 × 381 − 334.5 × 6) + 277 × (6 × 6 − 3 × 6) = −756`
3. By Cramer's rule, the price of one balcony seat is the replaced determinant divided by D. *z = D_z ÷ D*. `(−756) ÷ (−42) = $18.00`

The idea: Three facts about three unknowns have exactly one answer when the determinant of the coefficients is not zero, and Cramer's rule gives each unknown as one determinant divided by another.

Wrong answers it recognises: **$30.00** (That is the price of one stalls seat, not the price of one balcony seat. Replace the column of the unknown you are asked for.); **$21.50** (That is the price of one circle seat, not the price of one balcony seat. Replace the column of the unknown you are asked for.); **$11.45** (That adds the middle term when finding D. The signs along the first row go plus, minus, plus.)

The diagram: matrix: “z = ?”

#### 11. The bell curve (University, linear-algebra-probability; `university.probability.normal`, frame `bottles`, farm)

> A filling machine on the farm pours drink into bottles as they pass along a conveyor belt. The volume in a bottle is normally distributed, with a mean of 500 ml and a standard deviation of 4 ml.
>
> The bottles go into crates of 20.
>
> *(The picture shows: conveyor-belt.)*
>
> **What percentage of the bottles hold less than 504 ml?** *Within 1% counts as right.*

Answer: **84.1%**

Worked solution:

1. Standardise the limit: how many standard deviations is it from the mean? *z = (x − μ) ÷ σ*. `(504 − 500) ÷ 4 = 1`
2. Read the area under the bell curve to the left of z, from a normal table or with the error function, and write it as a percentage. *Φ(z) = ½ (1 + erf(z ÷ √2))*. `50 × (1 + erf(1 ÷ √2)) = 84.13%`

The idea: A normal distribution is symmetric about its mean, and converting a value to a z-score, the number of standard deviations from the mean, lets one table of areas, or the error function, serve every normal distribution.

Wrong answers it recognises: **15.9%** (That is the share above the limit, not below it.); **59.9%** (That divides by the variance σ² instead of the standard deviation σ when standardising.)

The diagram: graph: “volume (ml)”, “density”, “normal curve”, “?”, “504 ml”

#### 12. The draining tank (University, fluid-mechanics; `university.fluids.torricelli`, frame `aquarium`, market)

> Mama Ada, the fruit seller, is emptying a round aquarium tank at the market that has an old drain hole in its side. The tank is 70 cm across and stands on a table, so its water surface is 1 m above the floor; the hole, 8 mm across, is 0.4 m above the floor.
>
> The hole is sharp-edged, so the stream narrows just outside it and only 0.62 of the ideal flow gets through: that is the discharge coefficient. Otherwise treat the water as ideal, and take g as 9.81 m/s².
>
> The water is at 20°C.
>
> *(The picture shows: fish-tank.)*
>
> **What is the flow rate through the hole just after the plug is out, in litres a minute?** *Within 1% counts as right.*

Answer: **6.42 l/min**

Worked solution:

1. The water at the hole is pushed out by the water above it, so what counts is the depth over the hole: the surface height minus the hole's height. *h = surface − hole*. `1 − 0.4 = 0.6 m`
2. Torricelli: water leaves a hole at the speed a drop would have after falling through the depth, so ½v² = gh. *v = √(2gh)*. `√(2 × 9.81 × 0.6) = 3.43 m/s`
3. Work in metres: the hole's diameter is converted from millimetres, and its area is a circle's. *a = πd²/4*. `π × 0.008² ÷ 4 = 5.03 × 10⁻⁵ m²`
4. The flow is the discharge coefficient times the hole's area times the jet's speed. A cubic metre holds 1000 litres, and a minute is 60 seconds. *Q = Cd × a × v*. `0.62 × (5.03 × 10⁻⁵) × 3.43 × 1000 × 60 = 6.42 l/min`

The idea: The flow through the hole is the jet's speed times the hole's area, cut down by the discharge coefficient because the stream narrows just outside a sharp edge.

Wrong answers it recognises: **10.3 l/min** (That leaves out the discharge coefficient: the stream narrows just outside the sharp edge, so less gets through.); **25.7 l/min** (That uses πd², with the diameter where the radius belongs: four times the area.); **8.28 l/min** (That uses the height above the ground for the speed. Only the water above the hole pushes on it.)

The diagram: tank (round): “surface 1 m up”, “0.4 m”, “8 mm”, “Q = ?”

#### 13. Angles of elevation (High School, trigonometry; `high.trig.elevation`, frame `mast`, harbour)

> A mast at the harbour is held upright by steel stay ropes. Old Fergus, the harbourmaster, weighs the mast: it has a mass of 400 kg. It stands 20 m tall.
>
> One stay rope runs from the very top of the mast down to an anchor in the ground. It makes an angle of 58° with the level ground.
>
> *(The picture shows: mast-rope.)*
>
> **How long is the stay rope?** *Within 1% counts as right.*

Answer: **23.6 m**

Worked solution:

1. The mast is opposite the angle and the rope is the long side, so the sine joins them. Find the sine. *sin θ = opposite ÷ long side, so rope = mast ÷ sin θ*. `sin(58°) = 0.848`
2. Divide the mast's height by that sine. `20 ÷ 0.848 = 23.58 m`

The idea: The long side of a right-angled triangle is the opposite side divided by the sine of the angle.

Wrong answers it recognises: **17.0 m** (That multiplies by the sine. The rope is longer than the mast, so divide.); **37.7 m** (That divides by the cosine, which would be right if the angle were measured at the top of the mast.); **12.5 m** (That is how far the anchor is from the mast's foot. The rope is the slanting side.)

The diagram: triangle: 

#### 14. Chords and segments (High School, circles; `high.circles.chords`, frame `window-width`, hospital)

> The arched window at the hospital is set into a wall with its sill 1.2 m above the floor. The curve of the arch is part of a circle of radius 1.4 m.
>
> If you drew lines from the centre of that circle to the two ends of the arch, they would make an angle of 150°. Sienna wants to hang a curtain rail straight across the bottom of the arch, from one end to the other.
>
> *(The picture shows: arched-window.)*
>
> **How long must the curtain rail be?** *Within 1% counts as right.*

Answer: **2.70 m**

Worked solution:

1. The line from the centre to the middle of the chord splits the angle in two, so start with half of it. `150 ÷ 2 = 75°`
2. Half the chord is the radius times the sine of that half angle, so the whole chord is twice that. *chord = 2r sin(θ ÷ 2)*. `2 × 1.4 × sin(75°) = 2.7 m`

The idea: A chord of a circle of radius r that makes an angle θ at the centre has length 2r sin(θ ÷ 2).

Wrong answers it recognises: **1.35 m** (That is half of the chord. The curtain rail goes the whole way across.); **1.40 m** (That uses the whole angle. The right-angled triangle only has half of it.); **3.67 m** (That is the length of the curved arch, not the straight rail.)

The diagram: circle: “150°”, “?”

#### 15. Cones and spheres (High School, solids; `high.solids.cones-spheres`, frame `bowl`, music-hall)

> Benny, the drummer, has a punch bowl shaped like exactly half of a sphere, with its flat rim level at the top. The rim is 22 cm across.
>
> The punch bowl weighs 450 g empty, and Benny fills it to the rim with fruit punch.
>
> *(The picture shows: mixing-bowl.)*
>
> **How many litres of fruit punch does the bowl hold?** *Within 1% counts as right.*

Answer: **2.79 l**

Worked solution:

1. The bowl is half a sphere, and a whole sphere has volume ⁴⁄₃πr³. The radius is half the distance across. *V = ½ × ⁴⁄₃πr³ = ⅔πr³*. `2 ÷ 3 × π × (22 ÷ 2)³ = 2787.64 cm³`
2. A litre is 1000 cubic centimetres, so divide by 1000. `2787.64 ÷ 1000 = 2.79 l`

The idea: A hemisphere holds half the volume of the sphere, ⅔πr³, and 1000 cubic centimetres make a litre.

Wrong answers it recognises: **5.58 l** (That is the whole sphere. The bowl is only the lower half.); **22.3 l** (That uses the distance across as the radius, which makes the volume eight times too big.); **2788 l** (That is still in cubic centimetres. Change it to litres.); **0.253 l** (That squares the radius where a volume cubes it.); **1.39 l** (That takes a third of π r³, which is the cone's rule, not the hemisphere's.)

The diagram: solid (bowl): “22 cm”, “V = ?”

#### 16. Where lines meet (High School, coordinate-geometry; `high.coordinates.lines-meet`, frame `paths`, school)

> At school, Sienna is studying the plan of a park. Distances are in metres: x is how far east and y is how far north of the south-west corner.
>
> The first path follows the line y = 0.25x + 24.75 and the second follows the line y = −0.75x + 41.75. The two paths cross.
>
> The first path is 3 m wide.
>
> *(The picture shows: park-paths.)*
>
> **How many metres east of the south-west corner do they cross?** *Within 1% counts as right.*

Answer: **17.0 m**

Worked solution:

1. At the crossing both lines have the same y: m₁x + c₁ = m₂x + c₂. Collect the numbers without an x on one side: first find how far apart the two starting heights are. *(m₁ − m₂)x = c₂ − c₁*. `41.75 − 24.75 = 17 m`
2. Divide by the difference of the gradients to find x. *x = (c₂ − c₁) ÷ (m₁ − m₂)*. `17 ÷ (0.25 − (−0.75)) = 17 m`

The idea: Two lines cross where they have the same x and the same y. Set their two y expressions equal, solve for x, then put x back into either line for y.

Wrong answers it recognises: **34.0 m** (That adds the two gradients. Collecting the x terms on one side subtracts them.); **66.5 m** (That adds the two starting heights. Moving c₁ across the equals sign takes it away from c₂.); **68.0 m** (Both lines have an x term. Use the difference of the two gradients.)

The diagram: graph: “east (m)”, “north (m)”, “first path”, “second path”, “?”

#### 17. Echoes and timing (High School, waves; `high.waves.echoes`, frame `cliff`, hospital)

> Sienna stands facing a 40 m cliff across the valley and sends one sharp click out from a loudspeaker.
>
> The echo comes back 1.3 s later. Sound travels through the air at 343 m/s.
>
> *(The picture shows: loudspeaker.)*
>
> **What is the distance from the loudspeaker to the cliff face?** *Within 1% counts as right.*

Answer: **223 m**

Worked solution:

1. The sound travels at its speed for the whole time of the echo. *distance = speed × time*. `343 × 1.3 = 445.9 m`
2. That is the way out and the way back, so the cliff is half as far. `445.9 ÷ 2 = 222.95 m`

The idea: An echo's journey is out and back, so the distance to the reflector is half of the speed times the echo time.

Wrong answers it recognises: **446 m** (That is the whole path, out and back. The cliff is half of it away.); **111 m** (That halves twice. The path is halved once, for out and back.); **264 m** (That divides the speed by the time. The distance is the speed times the time.)

The diagram: wave: “?”, “1.3 s”

#### 18. Combined events (High School, probability-statistics; `high.probability-statistics.combined-events`, frame `bus`, rainforest)

> Sienna rides the bus to work in the rainforest, a journey of 40 min.
>
> It rains on 30% of mornings. On a rainy morning the bus is late 30% of the time, and on a dry morning only 5% of the time.
>
> *(The picture shows: bus.)*
>
> **This morning the bus is late. As a fraction or a decimal, what is the chance that it is raining?** *Within 1% counts as right.*

Answer: **18/25**

Worked solution:

1. It rains on 0.3 of mornings and then the bus is late 0.3 of the time, so rain and a late bus together have chance 0.3 × 0.3. *P(rain and late) = P(rain) × P(late, given rain)*. `0.3 × 0.3 = 0.09`
2. The bus is late after a rainy morning or after a dry one, so add the two chances. `0.09 + (1 − 0.3) × 0.05 = 0.125`
3. Out of all the mornings the bus is late, the share that were rainy is the chance of rain and late, divided by the chance of late. *P(rain | late) = P(rain and late) ÷ P(late)*. `0.09 ÷ 0.125 = 0.72`

The idea: A conditional chance is the chance of both things, as a share of the chance of the thing you know.

Wrong answers it recognises: **3/10** (That is the chance the bus is late given rain. The question runs the other way: rain, given a late bus.); **9/100** (That is rain and late out of all mornings, not out of the late ones. Divide by the chance of a late bus.)

The diagram: tree: “rain”, “late”, “rain, given late = ?”, “on time”, “rain, on time”, “dry”, “late”, “dry, late”, “on time”, “dry, on time”

#### 19. Fractions with different bottoms (Middle School, fractions-decimals; `middle.fractions.add-unlike`, frame `flour`, bakery)

> Tomasz, the night baker, is making dough at the bakery. The first mixing bowl takes 1/2 cup of flour.
>
> The second bowl needs 3/4 cup, and both go into one big tub.
>
> *(The picture shows: mixing-bowl.)*
>
> **How much flour, as a fraction of a cup, is that altogether?**

Answer: **5/4**

Worked solution:

1. The bottom numbers are 2 and 4. 2 goes into 4 (4 ÷ 2 = 2), so use 4 as the common bottom number. `2 × 2 = 4`
2. 3/4 already has 4 on the bottom. Rewrite 1/2 as 2/4. Now add the tops and keep 4 on the bottom: 5/4 = 1 1/4. `2/4 + 3/4 = 5/4`

The idea: Fractions can only be put together or taken apart when their pieces are the same size, so give them the same bottom number first, then work with the tops. The total comes out as a fraction.

Wrong answers it recognises: **2/3** (That adds the tops and the bottoms (4/6). The bottom number says how big the pieces are, so it doesn't change when you add.); **1** (You found the common bottom number, 4, but the tops stayed as they were. Each top has to be scaled up with its bottom first.)

The diagram: fraction: “1/2 = 2/4”, “3/4”, “?”

#### 20. Shadows and similar triangles (Middle School, similar-shapes; `middle.similar.shadows`, frame `tower`, circus)

> Rook, the juggler, is 1.8 m tall and stands in the sun at the circus, casting a shadow that a tape measure shows to be 1.3 m long.
>
> The tower next to them throws a shadow 32.5 m long at the same moment. Both shadows come from the same parallel sunlight, so the two triangles are similar.
>
> It all happened outside number 120.
>
> *(The picture shows: tape-measure.)*
>
> **How tall is the tower?**

Answer: **45 m**

Worked solution:

1. How many times bigger is the large triangle? Compare the two sides you know in both. `32.5 ÷ 1.3 = 25`
2. Use that same factor to scale the matching side of the small triangle up. `1.8 × 25 = 45 m`

The idea: Things that cast shadows at the same moment make similar triangles: one is the other scaled by a single factor, for heights and shadows alike.

Wrong answers it recognises: **33 m** (That adds or takes off the gap between the two triangles. Similar shapes grow by a factor, so it is multiplying and dividing that carries across.); **23.47 m** (That flips the ratio inside one triangle (shadow ÷ height where height ÷ shadow was needed, say). Compare the sides in the same order in both.)

The diagram: similar (shadows): “1.3 m”, “1.8 m”, “32.5 m”, “?”

### The reviewer's report, round C (40 problems, after the owner's review)

As written by the reviewing agent, problem numbers referring to the forty problems it was given. Every finding was
fixed in the generator, in every frame sharing the text.

#### Review of 40 drawn problems (review-40c)

Every answer, every step's arithmetic and every mistake value was recomputed independently (by hand and with
`node -e`). **All 40 printed answers are correct to their stated tolerance.** The findings are in the
explanations, the story set-ups, the diagrams and the props.

Totals: **5 errors, 12 issues, 22 nits.**

##### Summary

| # | Generator | Verdict | Note |
|---|---|---|---|
| 1 | high.vectors.crossing | correct | 100.8 m exact; steps and both mistakes check |
| 2 | high.quadratic.pen-or-arc | correct | Diagram label "w + 2 m" is untidy |
| 3 | high.simultaneous.two-prices | correct | All four mistakes reproduce |
| 4 | high.exponential.half-life | correct with issues | Last step prints 1201.6, answer 1199; prop not in story |
| 5 | high.exponential.growth | correct | "2000 thousand" is awkward |
| 6 | high.linear.break-even | correct | "for each one" should be "for each day" |
| 7 | high.trig.elevation | correct with issues | Diagram has no eye height and no "?" at the pole |
| 8 | high.trig.cosine-rule | correct | Radian-mode slip checks (13.2 km) |
| 9 | high.vectors.crossing | correct with issues | Prop is a lake shore; the story is a river |
| 10 | high.quadratic.pen-or-arc | correct | Step 2 does not reuse step 1's value |
| 11 | high.electricity.series | correct with issues | **Diagram prints the answer (11 Ω)**; 5.40 Ω slip value is off |
| 12 | high.heat.warming | correct with issues | "Started warm" is false for 8°C; aluminium slip can't happen |
| 13 | high.heat.welded-bar | correct | Run-on sentence in the story |
| 14 | high.forces.push | correct | Clean |
| 15 | high.kinematics.vertical | correct with issues | **1.43 s mistake explanation is false** |
| 16 | high.electricity.parallel-power | correct | "all" for two lamps; battery drawn for a mains supply |
| 17 | high.kinematics.braking | correct | Clean |
| 18 | high.electricity.series | correct | Clean |
| 19 | high.heat.warming | correct | "Drops" ice on a space station; thermometer prop |
| 20 | high.heat.welded-bar | correct with issues | Steady state unrealistic after 10 min; plate strip is not insulated |
| 21 | university.ode.newton-cooling | correct | Clean, every slip checks |
| 22 | university.integration.volume-revolution | correct | Very fat nose cone for a 1.2 kg rocket |
| 23 | university.ode.logistic | correct | "The numbers follows"; prop not in story |
| 24 | university.integration.area-under | correct | Hint talks about e^(kx) in a polynomial problem |
| 25 | university.calculus.related-rates | correct with issues | **Tank wording ("depth", "surface") for a pile**; slope steeper than grain allows; slip printed to 6 s.f. |
| 26 | university.calculus.optimise | correct | Diagram marks the width, not the asked side |
| 27 | university.ode.newton-cooling | correct | Clean |
| 28 | university.integration.volume-revolution | correct | Clean, (∫y)² slip checks |
| 29 | university.ode.logistic | correct | Hint says "population" for mould |
| 30 | university.integration.area-under | correct with issues | **2911 l explanation false; tank overflows (1036 l into 1000 l)** |
| 31 | university.fluids.pipe-profile | correct with issues | Diagram has two "?" (centre speed is not asked) |
| 32 | university.mechanics.oscillation | correct | Clean |
| 33 | university.fluids.pipe-flow | correct | Water through a fuel line is odd practice |
| 34 | university.fluids.continuity-bernoulli | correct with issues | Prop is a garden hose; story is a fire hose |
| 35 | university.heat.welded-fin | correct | Clean physics; label spacing |
| 36 | university.heat.transient-soak | correct | Step shows 0.017 m; thermometer prop |
| 37 | university.mechanics.drag-fall | correct with issues | Slip printed as "0.000 m/s"; linear drag at this Re |
| 38 | university.heat.lumped-cooling | correct | Bi printed "0.003" |
| 39 | university.fluids.pipe-profile | correct | Clean |
| 40 | university.mechanics.oscillation | correct | Hint 3 talks about speed for a position question |

##### Findings

**1. #2 high.quadratic.pen-or-arc — nit.** The diagram's height label is "w + 2 m", which mixes a symbol and a
unit; and the distractor "Fence posts stand 2 m apart" reuses the number 2 that is also the length difference,
which invites a muddle. Fix: label "w + 2"; give the posts a different spacing (e.g. 1.5 m).

**2. #4 high.exponential.half-life — nit.** Step 1 rounds 90/68 = 1.3235 to 1.32, so step 2 prints
3000 × 0.5^1.32 = 1201.6 while the answer is 1199 (the exact value is 1198.7). A student who follows the steps
sees a different number from the answer. Fix: carry three decimals in step 1 (1.324 → 1198.9) or print the
exponent unrounded in step 2's arithmetic.

**3. #4 high.exponential.half-life — issue.** Prop `bar-chart "3000 counts a second"`: the story has a counter
and a lead pot, no bar chart. Fix: use a counter/detector prop, or the lead pot.

**4. #5 high.exponential.growth — nit.** "The starter holds 2000 thousand yeast cells" reads oddly. Fix:
"2 million yeast cells", answer in millions (128 million).

**5. #6 high.linear.break-even — nit.** The $616 mistake: "The fixed fee is paid once, not for each one." Fix:
"not for each day".

**6. #7 high.trig.elevation — issue.** The diagram is only the sight-line triangle (rise 10.8, run 18 m,
31°). The pole height asked for (rise + 1.4 m eye height) is not drawn, there is no "?", and the eye height,
the one thing students forget, is missing. Fix: draw the 1.4 m eye height under the triangle and put "?" on the
full pole height (rise can stay unlabelled or "rise").

**7. #8 high.trig.cosine-rule — nit.** Hint 2: "the pier, and the two ferries make a triangle" has a stray
comma. Fix: "the pier and the two ferries make a triangle".

**8. #9 high.vectors.crossing — issue.** Prop `lake-shore`, but the story is a flowing river (a lake has no
current). Fix: a river-bank prop.

**9. #10 high.quadratic.pen-or-arc — nit.** Step 2's arithmetic rewrites √(0.6² + 4 × 1.2 × 0.15) instead of
using step 1's printed 1.08. Fix: `(0.6 + √1.08) ÷ (2 × 0.15) = 5.46 m`.

**10. #11 high.electricity.series — error.** The diagram labels the unknown resistor "11 Ω", which is the answer.
Fix: label it "?".

**11. #11 high.electricity.series — issue.** Mistake "5.40 Ω: multiplies voltage by current" (step 1). A student
who makes that slip and then carries on with step 2 gets 5.4 − 4 = 1.40 Ω, not 5.40; and 9 × 0.6 is a power in
watts, not ohms. Fix: value 1.40 Ω, explanation "That starts from voltage × current, which is a power. The total
resistance is voltage ÷ current."

**12. #12 high.heat.warming — issue.** Mistake 174 s: "The liquid started warm, so only the rise needs heat."
The water starts at 8°C; calling it warm is false. Fix: "The water started at 8°C, so it only needs heating
through the rise from 8°C to 100°C."

**13. #12 high.heat.warming — issue.** Mistake 34.5 s "uses the specific heat capacity of aluminium". The story
never mentions aluminium or gives its value, so no student can make this slip. Meanwhile the story's own
distractor invites a real slip that is not caught: adding the kettle's 1.2 kg to the water gives
2.45 × 4180 × 92 ÷ 3000 = 314 s. Fix: replace the aluminium slip with "314 s: That heats the kettle's mass as if
it were water. Only the water's mass goes in." Also "The empty kettle weighs 1.2 kg" → "has a mass of 1.2 kg".

**14. #13 high.heat.welded-bar — nit.** The third sentence is a run-on ("…and the rod is lagged…, and the heat
flows steadily…, so…"). Fix: split it: "The rod is lagged along its length, so no heat leaves its sides. Heat
flows steadily along it, so the temperature falls in a straight line from tip to handle."

**15. #15 high.kinematics.vertical — error.** Mistake "1.43 s: That never takes the square root, as if the
spanner fell at a steady rate." 1.43 = h ÷ g = 14 ÷ 9.81. Leaving out the square root gives 2h ÷ g = 2.85 s
(or, through the printed steps, v = 2gh = 274.7 and t = 28.0 s), and a steady-rate fall has nothing to do with
h ÷ g. The explanation is false for the value. Fix: either change the value to 2.85 s with "That forgets the
square root in √(2h ÷ g)", or keep 1.43 s with "That uses h ÷ g: it drops both the 2 and the square root."

**16. #15 high.kinematics.vertical — nit.** Prop `crane-load`; the story has a hoist platform and a dropped
spanner. Fix: a hoist or spanner prop.

**17. #16 high.electricity.parallel-power — nit.** "runs 2 floodlights at once … all on one circuit" → "both on
one circuit"; "Commander Ito, in charge of the station, … on the space station" says station twice. The prop and
diagram draw a battery for a 120 V supply; a supply symbol would match the story better.

**18. #19 high.heat.warming — nit.** "Sienna drops 0.35 kg of ice … into a pot on the space station": nothing
drops in orbit, which reads as a slip rather than whimsy. Fix: "puts" or "pushes". Prop `thermometer` is not
named in the story (only temperatures); acceptable but could be "pot" or "heater".

**19. #20 high.heat.welded-bar — issue.** Two realism problems. (a) The story says welding took 10 minutes and
the heat flows steadily. For iron, L²/α = 0.5² ÷ 2.3 × 10⁻⁵ ≈ 3 hours, so a 0.5 m strip is nowhere near steady
after 10 minutes. (b) "A narrow strip of the plate … none escapes from its sides" — a strip inside a plate is
surrounded by more plate, so heat certainly leaves its sides. Fix: make it a separate iron bar or tab (lagged),
drop the "10 minutes" or replace it with "after a long weld, once the temperatures have settled". Also nit: the
33.1 W slip (using 590 as ΔT) is tagged step 3; the slip happens in step 2.

**20. #22 university.integration.volume-revolution — nit.** A 60 cm cone with base radius 12 cm (24 cm across,
9 litres) on a rocket of 1.2 kg total is implausibly fat and light. Fix: y = 0.08x (radius 4.8 cm, 1.45 l) or
raise the mass.

**21. #23 university.ode.logistic — nit.** "The numbers follows the logistic law: it grows…" → "The number of
fish follows the logistic law: it grows…". A 5 km lake that feeds at most 7250 fish, at a music hall, is odd;
"5 m deep" or a pond of 50 m would sit better. Prop `population-sign` is not in the story; a fish or lake prop
would be.

**22. #24 university.integration.area-under — nit.** Hint 2 tells the student "for e^(kx) divide by k, the
number multiplying x" in a polynomial problem in t. Fix: make the hint per flow shape (polynomial here). Prop
`fish-tank`; the story has a glass tank of water at a bakery, no fish. (Same prop in #30.)

**23. #25 university.calculus.related-rates — error.** Step 2 and the hints are the tank-filling template: "k is
the radius divided by the depth", "dV/dh is the area of the surface at the depth reached", "in terms of the depth
alone". This is a pile growing upwards from the ground; there is no depth and no liquid surface. For a pile of
fixed shape, πk²h² is the area of its *base*, and the "surface" statement is false here. Fix: "k is the radius
divided by the height … dV/dh = πk²h², the area of the pile's base" and replace "depth" with "height" in step 2
and hints 1 and 3; prop `cone-tank "slope kept"` → a grain-pile prop.

**24. #25 university.calculus.related-rates — issue.** r = 0.9h means sides at atan(1/0.9) = 48° to the ground.
Dry grain stands at about 25–30° (angle of repose), so this pile would slump. Fix: r = 1.8h (29°); then
dh/dt = 0.12 ÷ (π × 6.3²) = 9.62 × 10⁻⁴ m/s. Also 7200 l/min dropped by a 1 m conveyor "in the rainforest"
is large but acceptable.

**25. #25 university.calculus.related-rates — issue.** The only mistake is printed "3.84955 m/s", breaking the
two-decimals rule (should be 3.85 m/s). One slip is thin for a three-step problem. Add: "0.0115 m/s: That keeps
the radius fixed while differentiating, (π/3)r². The radius grows with the height, so V goes as h³." (value
0.12 ÷ ((π/3)(3.15)²) = 0.0115).

**26. #26 university.calculus.optimise — nit.** The diagram marks "best width" at x = 37, but the question asks
for the side along the wall (74 m) and nothing carries a "?". Fix: label the point "width 37 m → wall side ?",
or draw the rectangle with "?" on the wall side. Prop `fence-plot "148 m of tape"` is fine-ish (tape, not fence).

**27. #29 university.ode.logistic — nit.** Hint 1: "the limit the population can never pass" — it is an area of
mould. Fix: "the limit the mould can never pass".

**28. #30 university.integration.area-under — error.** Mistake "2911 l: That is everything since the start of
the graph." With F(t) = (75/0.04)e^(0.04t), F(0) = 1875, not 0, so F(11) = 2911 is not the total since the tap
was turned on; that total is F(11) − F(0) = 1036 l. The explanation is false. Fix: value 1036 l, "That is
everything since the tap was turned on. Subtract what had already run in by 5 minutes." (And 2911 can be kept
as a separate slip: "That is the antiderivative at 11 alone. An antiderivative only means something as a
difference.")

**29. #30 university.integration.area-under — error.** The story is self-contradictory: 1036 l has run in by
t = 11 min, but the tank "holds 1000 litres when full", so it would have overflowed before the stretch ends.
Fix: make the tank hold 1500 litres (or more), or cut the base flow (e.g. 50 e^(0.04t)).

**30. #30 university.integration.area-under — nit.** The 24.9 l slip says "the number multiplying x in the
exponent"; the variable is t. Hint 2 also talks about raising powers in an exponential problem.

**31. #31 university.fluids.pipe-profile — issue.** The diagram has `"centre":{"label":"?"}` as well as the point
"? for 3.7 cm/s". Only the distance is asked; the extra "?" on the centre speed suggests a second unknown. Fix:
label the centre "8 cm/s" (or leave it blank, since working it out is step 2), keep the single "?" on the
distance. Also the point sits at r/R = 0.5; the true point is 0.73, which would read better.

**32. #33 university.fluids.pipe-flow — nit.** Leak-testing a fuel line with water just before fitting it to an
engine is bad practice (water in fuel). Fix: make it a deck-wash or cooling-water line.

**33. #34 university.fluids.continuity-bernoulli — issue.** Prop `garden-hose "24 mm"` for a 60 mm fire hose
with a fire nozzle. Fix: a fire-hose prop. (Numbers are realistic: 60 mm at 4.7 m/s ≈ 800 l/min, nozzle jet
29 m/s.)

**34. #35 university.heat.welded-fin — nit.** Diagram air label "14 °C" has a space; the hot label is "440°C".
Make them match ("14°C").

**35. #36 university.heat.transient-soak — nit.** Step 2 prints "0.017 m"; the rounding rule asks for three
significant figures, "0.0170 m". "11 s after the face changes" is stiff; "11 s after the block goes on the
griddle" is clearer. Prop `thermometer` is not in the story.

**36. #37 university.mechanics.drag-fall — issue.** Mistake value "0.000 m/s" (b divides → W × b = 1.96 × 10⁻⁴)
prints as zero, against the three-significant-figures rule, and the explanation does not say what was done.
Fix: "0.000196 m/s: That multiplies the weight by b. A stronger push-back lowers the terminal speed, so divide
by b."

**37. #37 university.mechanics.drag-fall — nit.** At about 2 m/s a paper rocket a few centimetres across has
Re ≈ 10³–10⁴, where drag is quadratic, not linear; the story presents linear drag as fact. Fix: "Model the air's
push as 0.01 N for every metre a second" (flags it as a model). The diagram has no "?" (the terminal line could
carry it).

**38. #38 university.heat.lumped-cooling — nit.** Step 1 prints Bi as "0.003"; three significant figures gives
"0.00299".

**39. #40 university.mechanics.oscillation — nit.** Hint 3 ("distances in metres wherever a speed in m/s comes
out") and the idea's last clause ("the speed is greatest at the middle, Aω") are about speed, but this question
asks for a position in cm. Fix: hint 3 "Is your calculator in radian mode? The answer is in the units of the
amplitude"; trim the idea to the position.

##### Overall quality

**High School maths (1–10):** Solid. Every answer, step and mistake value reproduces, including the radian-mode
and sine/cosine slips; distractors are harmless. Problems are cosmetic: one diagram that hides the eye-height
step (#7), a mismatched prop (#9), a step that disagrees with the answer by 0.2% (#4).

**High School physics (11–20):** Physics and numbers are right and realistic (kettle, braking, series/parallel,
ramp). The weak spots are in the mistakes and pictures: #11's diagram gives the answer away, #15's 1.43 s
explanation is false, #12 has an impossible aluminium slip and a false "started warm", and #20's steady-state
strip is not physically believable as told.

**University maths (21–30):** The calculus is correct throughout, and the cooling, logistic and revolution
problems are exemplary (every slip, including (∫y)² and log₁₀, checks). The related-rates pile (#25) carries tank
wording that is false for a pile and a slope no grain pile holds, and the exponential area-under problem (#30)
has a false explanation and a tank that overflows. Hints for area-under are generic across flow shapes.

**University physics/engineering (31–40):** The strongest group. Reynolds numbers are laminar where laminar is
assumed (1155, 1444), material data are consistent (steel α = k/ρc checks; brass α right; semi-infinite and Bi
checks hold), and the fin, erf and lumped-cooling results all reproduce with every slip. Remaining points are
presentation: a second "?" in #31, a prop mismatch in #34, and number formatting in #37 and #38.

### The reviewer's report, round D (50 problems, end of stage 2)

As written by the reviewing agent. Every finding was fixed; the one "error" on problem 8 was a fault in the sampling
script, which printed the right option's name for every mistake on a choice answer; the generator's mistakes already
named the wrong options.

#### Review of 50 drawn problems (review-50d)

Every answer, step value and mistake value was recomputed (by hand and with `chk50d.cjs` in the scratchpad).
All 50 printed answers are correct to their tolerance. Every step's arithmetic gives its printed value within
1%, and nearly every mistake value is what its slip produces. The defects are in two mistake lists, one
physically impossible set-up, several diagrams, and the realism of some numbers.

##### Summary

| # | Generator | Verdict | Note |
|---|-----------|---------|------|
| 1 | middle.fractions.add-unlike | correct | One hint does not fit a subtraction |
| 2 | middle.similar.enlargement | correct with issues | Mistake text talks about shadows; mistake values rounded to whole cm |
| 3 | middle.similar.shadows | correct with issues | "Low sun" but the shadow is shorter than the mast; prop is not in the story |
| 4 | middle.similar.map-scale | correct | Clean |
| 5 | middle.fractions.mixed-numbers | correct with issues | Step 1 shows a negative "l" and says it borrows; step 2 never does |
| 6 | middle.fractions.multiply-divide | correct with issues | Diagram shows 1/3 of a whole bar, not 1/3 of the quarter |
| 7 | middle.fractions.decimals | correct | Clean |
| 8 | middle.fractions.ordering | wrong | Both mistakes are "Tane", which is the right answer; number line gives the answer away |
| 9 | middle.fractions.add-unlike | correct | Odd LCM arithmetic; ceiling at a football pitch |
| 10 | middle.similar.enlargement | correct with issues | Same shadow text and rounding as #2; the idea says "enlargement" for a reduction |
| 11 | high.circles.sectors | correct | Prop is a pizza, the story has a cake |
| 12 | high.circles.wheels | correct | Clean |
| 13 | high.trig.cosine-rule | wrong | A level beam cannot hang from those chains: the hook would be 1.4 m past the beam's end |
| 14 | high.solids.cones-spheres | correct | Clumsy wording |
| 15 | high.simultaneous.two-prices | correct | Clean |
| 16 | high.probability-statistics.combined-events | correct | No "?" on the tree diagram |
| 17 | high.linear.break-even | correct with issues | "profit = ?" marker sits on the cost line |
| 18 | high.coordinates.two-points | correct with issues | Coordinates reach 235 m, far bigger than a football pitch |
| 19 | high.vectors.resultant | correct | Odd label on the pennant prop |
| 20 | high.solids.cylinders | correct | Clean |
| 21 | high.energy-power.energy-changes | correct with issues | 121 km/h after 34 kJ of losses is unrealistic; diagram length and prop don't match |
| 22 | high.electricity.parallel-power | correct | Clean |
| 23 | high.heat.welded-bar | correct with issues | A 1.5 kg mass contradicts the rod's size (steel would be 3.9 kg) |
| 24 | high.waves.strings | correct with issues | 196 Hz is not a cello open string; 0.2 mm is far too thin; diagram has no length |
| 25 | high.waves.wave-speed | correct | Heavy fork; one mistake value is arguable |
| 26 | high.energy-power.work-power | correct with issues | 1350 N of resistance at 80 km/h is about 3.6 times the real figure |
| 27 | high.waves.echoes | correct | Rounding and step tags on mistakes |
| 28 | high.heat.warming | correct | No "?" on the diagram |
| 29 | high.kinematics.horizontal-launch | correct | Title says "rolled", the story says kicked |
| 30 | high.electricity.series | correct | "a 8 V" |
| 31 | university.probability.normal | correct | Prop and capital letter in the relation |
| 32 | university.ode.logistic | correct | Clean |
| 33 | university.integration.area-under | correct | Clean |
| 34 | university.calculus.related-rates | correct with issues | A 38 m³ hopper in a kitchen, filled by hand at 3.6 m³ a minute |
| 35 | university.integration.work-and-means | correct | Clean |
| 36 | university.integration.volume-revolution | correct | Prop is not in the story |
| 37 | university.linear-algebra.three-unknowns | correct with issues | The three equations and the current directions are never given |
| 38 | university.calculus.rate-of-change | correct | Answer has no $ unit |
| 39 | university.ode.draining-and-mixing | correct with issues | The plotted curve bounces back up after the tank empties at 12.7 min |
| 40 | university.calculus.optimise | correct | Clean |
| 41 | university.heat.composite-wall | correct with issues | Explanation for the 1.00°C mistake does not match the slip |
| 42 | university.mechanics.drag-fall | correct | Clean |
| 43 | university.heat.welded-fin | correct | The weld is both "cooling" and holding a steady 290°C |
| 44 | university.mechanics.oscillation | correct | Hint repeats itself |
| 45 | university.heat.lumped-cooling | correct with issues | Quenching from 270°C does not harden steel |
| 46 | university.fluids.torricelli | correct | Clean |
| 47 | university.heat.transient-soak | correct | Clean |
| 48 | university.fluids.continuity-bernoulli | correct | Clean |
| 49 | university.fluids.pipe-flow | correct | Clean |
| 50 | university.fluids.pipe-profile | correct with issues | Too easy for university level (the answer is 0); "0.000 cm/s" |

##### Findings

**F1. #8 middle.fractions.ordering — error.** Both mistakes are listed with the value "Tane", which is the
correct answer. The book would mark a right answer as a mistake, or never recognise the real slips. The
"more digits is bigger" slip picks 4.55, which is **Dr Luz**. The "other end of the list" slip picks 4.25,
which is **Sienna**. *Fix:* set the option of each mistake to the ribbon the slip really picks: Dr Luz for
the digits mistake, Sienna for the smallest one. Add a guard that drops any mistake whose option equals the
answer.

**F2. #8 middle.fractions.ordering — issue.** The number line places all three values at their true
positions, so 4 9/10 is visibly furthest right, and the diagram answers the question. *Fix:* leave out the
number line for "which is biggest" (or show the values in a row with no scale). If a line is kept, put a "?"
on it and only place the decimals the player works out.

**F3. #8 — nit.** Step 3's work `4.9 = 4.9 m` adds nothing; write `4.9 > 4.55 > 4.25`. "Iggy is 85 years
old" names a character the story never introduces. *Fix:* use someone from the cast.

**F4. #13 high.trig.cosine-rule — error (physically impossible).** Put the beam ends at x = 0 and x = 6 m.
With chains of 9 m and 5.3 m, the hook sits at x = (81 − 28.09 + 36)/12 = 7.41 m, past the end of the beam,
and the angle at the 5.3 m chain's end is 105°. A uniform beam hanging from one hook needs its centre (x = 3)
under the hook, so it cannot hang level. The 320 kg detail makes the set-up feel real, which makes this worse.
*Fix:* drop "hangs level" and use a frame where the triangle is free, such as two ropes from a peg to two
stakes, or two crane jibs. If this frame is kept, require the chains to be nearly equal and the angle at
each beam end to be acute: |a − b| small, and a² < b² + c² for both ends.

**F5. #5 middle.fractions.mixed-numbers — issue.** Step 1's value `1/2 − 5/6 = -1/3 l` puts a negative
amount of juice, in litres, in front of a Middle School reader. It also says "a whole will be borrowed", but
step 2 never borrows: it computes 2 − 2/6, which is subtracting the shortfall. *Fix:* either borrow for real
(step 1: `5 1/2 = 4 + 9/6`, step 2: `9/6 − 5/6 = 4/6`, step 3: `4 − 3 = 1`, total 1 4/6 = 1 2/3), or say
"we are 2/6 short, so take 2/6 off the 2 wholes" and give step 1 no unit.

**F6. #2 and #10 middle.similar.enlargement — issue.** The "flips the ratio" mistake says "(shadow ÷ height
where height ÷ shadow was needed, say)". That text comes from the shadows generator; these problems are
about photos. *Fix:* per scene: "(width ÷ height where height ÷ width was needed)".

**F7. #2 and #10 middle.similar.enlargement — issue.** Mistake values are rounded to whole centimetres,
against the rounding rule. #2: 33 shown for 33.33. #10: 41 for 40.5, 21 for 20.5, and 9 for 9.39. A student
who makes the flip slip in #10 types 9.39, which is 4% from the stored 9 and may not be recognised. *Fix:*
store the exact slip value and show it to two decimals (33.33, 40.5, 20.5, 9.39).

**F8. #2, #3, #10 — nit.** The "scales the wrong way" mistake is tagged step 1, but the wrong direction
happens in step 2, where the factor is applied. "The large one is the bigger" / "the small one is the
smaller" is circular. *Fix:* tag step 2; "the enlargement is bigger, so multiply by the factor" / "the copy
is smaller, so divide by it".

**F9. #3 middle.similar.shadows — issue.** "The low sun throws its shadow 5 m" for a 6.5 m mast. A shadow
shorter than the object means the sun is 52° up, which is high, not low. *Fix:* drop "low", or only say
"low sun" when the shadow is longer than the object.

**F10. #3 — nit.** The prop `tape-measure "6.5 m"` is not in the story, which names a mast. *Fix:* use a
mast or flagpole prop, or have Sienna measure the shadows with a tape.

**F11. #1 middle.fractions.add-unlike (subtract case) — nit.** The third hint ends "If the top is bigger
than the bottom, the answer is more than one whole", which cannot happen when taking away. *Fix:* keep that
sentence for the adding version only.

**F12. #6 middle.fractions.multiply-divide — issue.** The second bar is a whole bar in thirds with one third
shaded, labelled "1/3 of that". It shows 1/3 of a whole tin, not 1/3 of the quarter. *Fix:* draw one bar
split into quarters with one quarter shaded, then split that quarter into three and shade one (12 parts,
1 shaded), labelled "?".

**F13. #6 — nit.** The prop `paint-pots` (plural) stands for "a tin of paint". *Fix:* use a single paint-tin
prop.

**F14. #9 middle.fractions.add-unlike — nit.** Step 1's work `12 × 2 ÷ 2 = 12` is a strange way to show
that 12 is a multiple of 2. *Fix:* `12 ÷ 2 = 6, so 12 works`. "14 balloons bobbed against the ceiling" at a
football pitch: *Fix:* "in the clubhouse", or "on the fence". The answer "11/12" has no unit; the question
asks for a fraction of a cup. *Fix:* "11/12 cup".

**F15. #10 — nit.** The idea and the hint say "An enlargement multiplies every length…" and "How many times
as big does it become?", but this copy is a reduction. *Fix:* "An enlargement or a reduction multiplies
every length by one scale factor…" and "how many times smaller".

**F16. #11 high.circles.sectors — nit.** The prop is `pizza`, but the story bakes a cake. "Cuts a slice for
a tractor" reads as a slip rather than whimsy. *Fix:* a cake prop; "for the tractor driver".

**F17. #14 high.solids.cones-spheres — nit.** "Fills a rolled leaf for drinking with water" and "fill the
rolled leaf for drinking to the brim" are awkward. *Fix:* "rolls a leaf into a drinking cone and fills it
with water… How many millilitres fill the leaf cone to the brim?"

**F18. #16 and #28 — nit.** Neither diagram marks the asked place. The tree in #16 has no "?", and the
thermometer in #28 only shows 15 to 36. *Fix:* #16: label the rain–late outcome "rain, given late = ?";
#28: label the rise "Q = ?".

**F19. #17 high.linear.break-even — issue.** The point labelled "profit = ?" sits at (96, 144.7), on the
cost line. Profit is the gap between the takings and cost lines, not a point on either. *Fix:* draw a
vertical bracket between y = 144.7 and y = 187.2 at x = 96, labelled "profit = ?".

**F20. #17 — nit.** The prop is a till; the story mentions no till. "Doughnut badges" is unclear (badges
shaped like doughnuts?). *Fix:* "badges shaped like doughnuts", and name a till ("at the till").

**F21. #18 high.coordinates.two-points — issue.** The take-off and landing points are 185–235 m east of the
corner, and the axes run to 325 m. A football pitch is about 105 × 68 m, so the drone lands well outside
the field it is said to be over. *Fix:* keep coordinates inside the scene, about 0–100 by 0–70 for a pitch.
Or make the grid a park or farm, and drop "over the pitch".

**F22. #19 high.vectors.resultant — nit.** The pennant prop is labelled "240 and 35 km/h", but a pennant
shows only the wind. "At the market, a small plane flies…" is odd. *Fix:* label "35 km/h"; "Over the
market…".

**F23. #21 high.energy-power.energy-changes — issue (realism).** 33.6 m/s is 121 km/h at the bottom of a
500 m run, which is racing speed. Snow friction alone (μ ≈ 0.05) takes about 17 kJ, and air drag at those
speeds takes far more than the remaining 17 kJ. *Fix:* make the losses 55–65% of mgh. Here 60 kJ gives
about 20 m/s; check that v stays under 25 m/s. Also, the diagram track is 273 m across for a 105 m drop
(about 290 m long), not 500 m: draw the slope to scale. The prop `sled-slope` shows a sled; the story has a
skier.

**F24. #23 high.heat.welded-bar — issue.** A steel rod of 4.5 cm² × 1.1 m has a volume of 4.95 × 10⁻⁴ m³.
At 7850 kg/m³ it has a mass of 3.9 kg, not 1.5 kg (1.5 kg would mean a density of 3000 kg/m³). Even unused,
a distractor must not contradict the other data. *Fix:* work the mass out from the size and density, or drop
it. Nit: hint 2 says "along the tab or rod", which is generator text; say "along the rod".

**F25. #24 high.waves.strings — issue (realism).** A cello's open strings are 65, 98, 147 and 220 Hz.
196 Hz is a violin's G, and cello strings are about 0.8–1.5 mm thick, not 0.2 mm. The diagram shows
"λ = 2L" but never the 63 cm length, which is the one number that has to go on the string. *Fix:* cello A
string, 69 cm, 220 Hz, about 0.8 mm thick (v = 303.6 m/s), or a violin G string at 32.5 cm and 196 Hz.
Label the string length on the diagram. Nit: the prop `guitar-string` should be a cello.

**F26. #25 high.waves.wave-speed — nit.** A 930 Hz tuning fork weighs about 50 g, not 300 g. The 2.71 cm
mistake is "divides the frequency by the speed", but a student who makes that slip and then follows
step 2 gets 271 cm. *Fix:* fork about 50 g; add 271 cm as a second value for that slip.

**F27. #26 high.energy-power.work-power — issue (realism).** At 80 km/h a 1550 kg car meets about 350–450 N
of drag plus rolling resistance, which needs about 8–10 kW at the wheels. 30 kW and 1350 N is about 3.6
times that. *Fix:* power 8–12 kW at 80 km/h (force about 360–540 N), or keep 30 kW at 120–130 km/h.

**F28. #27 high.waves.echoes — nit.** "0.093 s" breaks the three-significant-figure rule: 0.0933. The
0.093 and 0.373 slips happen in step 1 (the path), but both are tagged step 2. *Fix:* 0.0933 s; tag step 1.

**F29. #29 high.kinematics.horizontal-launch — nit.** The title says "Rolled off an edge"; the story kicks
the ball off a school roof. *Fix:* have it roll off ("rolls a ball off the edge of a flat roof"), which is
also kinder to the school.

**F30. #30 high.electricity.series — nit.** "a 8 V battery" should be "an 8 V battery". *Fix:* choose
"a/an" from the spoken number (8, 11, 18, 80–89 take "an").

**F31. #31 university.probability.normal — nit.** The prop is `measuring-jug "pouring drink"`; the story
names a filling machine and bottles. The relation starts with a capital letter, unlike the others. *Fix:* a
bottle prop; "convert to z-scores…".

**F32. #34 university.calculus.related-rates — issue (realism).** The hopper holds (π/3)·9·4 = 37.7 m³, the
size of a small silo, and it "stands in the kitchen". Sienna "tips grain in" at 3600 l/min, which is 3.6 tonnes
of grain a minute by hand. *Fix:* put it at the farm or mill, fed from a chute or auger. Or scale it to a
kitchen: radius 15 cm, depth 20 cm, 0.5 l/s.

**F33. #37 university.linear-algebra.three-unknowns — issue.** The steps start from a coefficient grid that
nothing derives. The story never says what I₁, I₂ and I₃ are or which way each one flows. The diagram's rows
(I₁ − I₂ + I₃ = 0, 2I₁ + 5I₂ = 19, 5I₂ + I₃ = 16) appear without explanation. A student cannot check them.
*Fix:* add a step 0: "Let I₁ and I₃ flow up the outer branches and I₂ down the middle. The current at the top
junction gives I₁ − I₂ + I₃ = 0. Round the left loop, 19 = 2I₁ + 5I₂; round the right loop, 16 = I₃ + 5I₂."

**F34. #38 university.calculus.rate-of-change — nit.** The answer "228" has no unit; the question asks for
dollars. *Fix:* "$228". The title "How fast it changes" undersells a maximisation; this frame could take a
title like "The best day's work".

**F35. #39 university.ode.draining-and-mixing — issue.** The diagram plots (1.732 − 0.1361t)² from 0 to
14 min. The tank empties at t = 12.7 min, after which the formula rises again, so the plotted depth goes back
up. *Fix:* clamp the curve at zero for t beyond 2√h₀ ÷ k, or end the axis at the emptying time.

**F36. #39 — nit.** Step 2 prints 0.915 and step 3 prints 0.837, but the answer is 0.838 and a mistake is
0.916 (exact √h = 0.9156). *Fix:* print √h as 0.916 so that 0.916² = 0.838 matches the answer.

**F37. #41 university.heat.composite-wall — issue.** The 1.00°C mistake says "the temperature does not fall
evenly". 1.00°C is the halfway point between 22 and −20°C. An even fall across the three layers would give
22 − 14 = 8°C. *Fix:* "That puts the joint halfway between the two faces. The joint is only 14 mm into a
72 mm wall, and the wallboard resists little, so most of the drop comes later." Or store 8°C for the "even
per layer" slip.

**F38. #41 — nit.** Gypsum wallboard in a space-station hull is odd, and real station hulls do not have a
−20°C face held by air. The book's whimsy may allow it, but a lab, cabin or shed frame would fit the
materials better. Step 1's value 1.77 has no unit: m²·K/W.

**F39. #43 university.heat.welded-fin — nit.** The strip is to be bent "once the weld has cooled", but the
weld also "holds that end at 290°C" while the strip reaches steady state. *Fix:* "a heater block holds the
weld end at 290°C while the strip is preheated", or drop the cooling clause. "The welded plate" title vs a
strip: harmless.

**F40. #44 university.mechanics.oscillation — nit.** Hints 2 and 3 both end "Is your calculator in radian
mode?". *Fix:* keep it once, in hint 2.

**F41. #45 university.heat.lumped-cooling — issue (realism).** "Hardening" steel by quenching from 270°C is
wrong: hardening needs austenitising at about 800–850°C. Quenching from there would also leave the lumped,
constant-h model (film boiling). 270°C is a tempering temperature. *Fix:* "tempering… come out of the
tempering oven at 270°C and are cooled in a water bath". Nit: the 110°C mistake (D/3 for Lc) happens when
τ is computed and could be tagged step 2.

**F42. #50 university.fluids.pipe-profile — issue.** The answer is 0 by the no-slip condition alone. The
Reynolds number and centre speed are never needed, which is thin for a university problem. "Answer:
0.000 cm/s" looks like a calculation, and the snagged bead stays because it is snagged, not because the
water is still. *Fix:* ask for the speed at a stated radius (for example r = 2 mm:
19 × (1 − 0.25) = 14.25 cm/s) or for the centre speed, and keep no slip as a mistake ("the wall speed is
zero, but r is not R"). If the wall question stays, show "0 cm/s".

**F43. #36 university.integration.volume-revolution — nit.** The prop `chalkboard-graph` is not in the
story, which names a table and a lathe. *Fix:* a turned table-leg or lathe prop.

##### Overall quality by group

**Middle School (fractions, similar shapes).** The arithmetic is right throughout and the step text is clear
and well pitched. The weak points are in the generators' shared text. The ordering generator lists the right
answer as both of its mistakes (F1) and its diagram gives the answer away (F2). The similar-shapes family
mentions shadows in photo problems, rounds mistake values coarsely, and tags mistakes to the wrong step. The
mixed-number step talks about borrowing but never borrows. Fix F1 before release.

**High School maths.** Solid. Every answer, step and mistake checks out, and the explanations are good. One
real error: the cosine-rule beam cannot hang level (F4), so the beam frame needs a geometry check. The
others are diagram placement (#17) and the scene's size (#18).

**High School physics.** The formulas, steps and mistakes are all correct. The weak spot is how realistic
the numbers are: the skier's speed, the car's resistive force, the cello string, and the rod's mass do not
match the real world. These generators need tighter ranges for their realistic numbers.

**University maths.** Strong. Every value is right and the step chains are complete and easy to follow.
Gaps: Cramer's-rule circuit never states its equations (F33), the draining-tank plot runs past empty
(F35), and the related-rates hopper is an absurd size for a kitchen.

**University physics/engineering.** Very good technically: Biot check, fin efficiency, erf inversion and
the composite wall are all right, and the material data is good (AISI 1010 values). Fix the one wrong
mistake explanation (#41), the "hardening at 270°C" framing, and the trivial no-slip question.

**Counts:** 2 errors (F1, F4), 18 issues, 23 nits.
