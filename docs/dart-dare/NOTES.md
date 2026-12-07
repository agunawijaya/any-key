# Dart Dare: notes

The lab book for Dart Dare (prompt 04a): what the 1978 program really does, the meter's timing model and its
calibration, the strategy simulations, and the art rounds.

## The original, verified from its source

Source: `bullseye.bas` (read-only, outside the repo). Every point below was checked against the listing.

| Topic | What the program does |
|---|---|
| Throws and odds | One random number per throw, compared against four thresholds. Fast overarm: 35% for 40, 10% for 30, 5% for 20, 0% for 10, 50% miss. Controlled overarm: 1% / 22% / 34% / 42% / 1%. Underarm, as its thresholds are written: 5% / 20% / 30% / 40% / 5% |
| Equal averages | Fast 0.35·40 + 0.10·30 + 0.05·20 = 18. Controlled 0.01·40 + 0.22·30 + 0.34·20 + 0.42·10 = 18. Underarm 0.05·40 + 0.20·30 + 0.30·20 + 0.40·10 = 18. All three average exactly 18 points a throw |
| The lost throw | The branch on the throw number sends 1 and 3 to the same line, so the underarm throw uses the fast odds and its own thresholds are never reached. In 1978 the menu offered three throws but there were only two |
| Never ten | The fast throw's thresholds for 20 and for 10 are the same number, so the 10 band is empty: a fast throw can never score 10 |
| Input | Only a throw below 0 or above 3 is refused (line 180). 0 is accepted: the branch has no target for 0, falls through to the next line, and that line is the fast throw. A blank answer reads as 0. What the branch does with a fraction depends on the BASIC: the BASIC-80 manual says `ON` rounds it (so 1.5 to 2.4 throw controlled), Microsoft's 6502 BASICs cut it to its whole part. 1978 mode follows BASIC-80 |
| Rounds | Every player throws once in every round. Scores are checked only after the last player's turn, so the last thrower always gets the turn. Everyone at or above 200 is announced as a winner, each with their score, in player order; nobody is ranked |
| Limits | The winners' list holds 10: an 11th simultaneous winner stops the program with an out-of-range error. Names and scores hold 20: a 21st player stops it while typing names; the player count itself is never checked. With 0 players (or fewer) the throwing loop is skipped in BASICs that test a `FOR` before its first pass (BASIC-80 5, GW-BASIC) and the program prints empty rounds for ever; in BASICs that test at `NEXT` the loop runs once and a nameless player 1 throws |
| Dice | There is no `RANDOMIZE`: `RND(1)` starts from the same seed every run, so the same answers give the same game |
| Lineage | The listing's header names Creative Computing, Morristown, New Jersey, and no author. Two independent catalogues (Obsessive Gaming Chronology; VideoGameGeek's entry for the DEC BASIC type-in) credit David H. Ahl and date the first printing to *101 BASIC Computer Games*, third printing, DEC, March 1975. We have not seen that printing. The Hall says Creative Computing, 1978, author David H. Ahl |

## The meter's timing model

The throw meter has to give a player with *average* timing the 1978 odds, let a sharper player do better, and never
make one throw better than another at every skill. The model behind it, in `lib/dart-dare/meter.ts`:

- **Zones from quantiles.** A needle sweeps an arc from -1 to 1; the mark is 0. The edge of each scoring zone is the
  distance from the mark that an average player stays inside with the 1978 probability (gold 35% for Fast, and so on).
  So the average player meets the odds by construction, whatever the needle speeds are.
- **Average timing.** The spread of where an average player stops the needle grows with the square root of its speed
  (0.15 arc units for a needle doing one unit a second). A fast needle is harder to stop in place; a slow one is not
  proportionally easier. `skill` multiplies the timing spread: 1 is average, 0.5 is twice as sharp.
- **Flight drift.** Part of each throw's spread is the dart's own flight, which no timing removes: 45% (as variance)
  for Fast, 30% for Underarm, none for Controlled. Without it a sharp player would always throw Fast (see below).
- **Needles.** Fast sweeps at 4.4 units a second, Controlled at 1.0, Underarm at 2.1 with a wobble of ±45% made of two
  unrelated sine waves, so its pace never becomes a rhythm.
- **Pro two-click.** The first stop sets power against a mark on the way up (too weak lands low, too strong high), the
  second sets aim against a line on the way down. The two offsets combine into a distance from the centre; the zone
  edges are recalibrated for the two-dimensional case, so Pro meets the same odds at average timing.
- **Reduced motion** slows every needle to 55% and narrows the zones to match, so the odds do not change.

### Calibration (200,000 modelled throws per cell)

Average points per throw ± standard deviation. Skill is the timing spread relative to average; lower is sharper.

| Meter | Skill | Fast | Controlled | Underarm |
|---|---|---|---|---|
| One-click | 0.4 | 23.3 ± 18.2 | 25.1 ± 6.3 | 22.0 ± 9.0 |
| One-click | 0.7 | 20.7 ± 18.6 | 20.8 ± 7.9 | 20.0 ± 9.4 |
| One-click | 1 (average) | 18.0 ± 18.6 | 18.0 ± 8.2 | 18.0 ± 9.8 |
| One-click | 1.5 | 14.2 ± 18.0 | 14.8 ± 8.7 | 15.0 ± 10.3 |
| One-click | 2.5 | 9.6 ± 16.2 | 10.4 ± 9.2 | 10.9 ± 10.4 |
| Pro | 0.4 | 26.7 ± 17.3 | 28.6 ± 5.0 | 24.5 ± 8.8 |
| Pro | 1 (average) | 18.1 ± 18.6 | 18.0 ± 8.3 | 18.0 ± 9.8 |
| Pro | 2.5 | 5.7 ± 13.3 | 6.9 ± 8.0 | 7.5 ± 9.2 |

At average timing every ring lands within 0.3 points of the 1978 odds in both meter types, with reduced motion on or
off (Fast 34.9 / 10.1 / 5.0 / 0 / 50.0; Controlled 1.0 / 22.1 / 33.8 / 42.2 / 1.0; Underarm 5.0 / 19.9 / 30.2 / 39.9 / 4.9).
Fast keeps the largest spread at every skill. From 0.4 to 2.5 the three averages stay within about 4 points of each
other (the widest gap is Pro at 0.4, Controlled 28.6 against Underarm 24.5). None dominates another: Fast always
risks a miss that Controlled almost never has, and Controlled almost never reaches the gold.

Without the flight drift (the first version), a sharp player in Pro mode hit the gold with 93% of Fast throws and
averaged 38.9 against Controlled's 28.6. Every sharp player would have thrown Fast every time, so the drift is in.

`scripts/check-dart-dare.ts` reruns all of this on every `npm run check` (60,000 darts per cell by default).

## Strategies and rivals

The 1978 chances, average timing, `npx tsx scripts/check-dart-dare.ts` (4,000 games per line at the default `--n`; seats rotated each
game so nobody always throws first; a shared win counts as a fraction).

Darts to reach 200 alone:

| Strategy | Mean | Median | Fastest | Within 12 | 11 | 10 | 9 | 8 | 7 |
|---|---|---|---|---|---|---|---|---|---|
| Always Fast | 11.92 | 11 | 5 | 62% | 51% | 39% | 27% | 17% | 8.5% |
| Always Controlled | 11.42 | 11 | 7 | 77% | 53% | 29% | 9% | 2% | 0.1% |
| Always Underarm | 11.47 | 11 | 6 | 73% | 53% | 31% | 13% | 4% | 0.5% |

Fast is a touch slower on average and the only way to the fast finishes, which is why the Sprint pars run 12, 11, 10, 9,
8, 7: anyone makes the first step most of the time, and the last needs nerve and luck (about one run in twelve at
average timing). Clutch alone plays exactly like Controlled.

Duels:

| Match-up | Win share |
|---|---|
| Clutch v Always Fast | 55.4% v 44.6% |
| Clutch v Always Controlled | 58.9% v 41.1% |
| Clutch v Always Underarm | 60.8% v 39.2% |
| Fast v Controlled | 51.8% v 48.2% |
| Fast v Underarm | 50.4% v 49.6% |
| Controlled v Underarm | 49.2% v 50.8% |
| Four seats: Clutch, Fast, Controlled, Underarm | 35.3%, 32.1%, 15.3%, 17.3% |
| Two perfect Clutches: the first thrower | 48.5% |

The pure throws are as level against each other as the equal averages promise; reading the scoreboard is worth
five to eleven points of win share. In a crowd, Fast's high spread makes it the throw to beat: the winner of a
four-seat race is usually someone who got lucky, and Fast gets lucky most. Throwing first is a small disadvantage,
because the last thrower sees the scores.

In 1978 itself, with throw 3 sending you to throw 1's odds, "1 every time" beats "2 every time" 51.4% to 48.6%.

With twenty players all throwing 2 in 1978 mode, more than ten cross 200 together in none of 300 games: the
eleven-winner crash needs a big table of players who keep pace, or very lucky dice.

## Regression checks

- `scripts/check-dart-dare.ts`: every ring within 2 points of 1978 and the average within 18 ± 0.5 for every
  throw, meter and motion setting; Fast the widest throw and no throw dominating another (by first-order stochastic
  dominance, 0.2-point tolerance) at skills 0.4, 0.7, 1, 1.5, 2.5; the averages within 5 points of each other at
  every skill; the daily deterministic; Clutch over 52% against each pure strategy and leading a four-seat game;
  the 1978 thresholds, branches and limits.
- `tests/unit/dart-dare-original.test.ts`: golden 1978 behaviours (lost underarm, never ten, 0 and blank, refusals,
  end-of-round winners, the eleventh winner, the twenty-first name, the endless rounds, fixed dice).
- `tests/unit/dart-dare-engine.test.ts`: rules, streams, Clutch's direction, medals, keycaps, the share text.

## Hero frames (stage 1)

`docs/dart-dare/media/hero/`, all 1920 × 1080, each light (day) and dark (night), drawn live by the real scene at
`/dart-dare/lab?shot=…&t=still`:

| File | Moment |
|---|---|
| `flight-*.jpg` | (a) The follow camera rides beside the dart in slow motion, light trail behind, the board ahead in its spotlight |
| `bullseye-*.jpg` | (b) A bullseye: light ripples out of the gold, paper confetti bursts off the board, the bulbs around it chase |
| `win-*.jpg` | (c) The win: fireworks over the fair by night; streamers, balloons and paper rain by day; the sign takes the winner's colour; the crowd cheers |
| `aim-*.jpg` | Extra: the aim, with the arm riding the meter arc and the Underarm zones on it |

The meter prototype is at `/dart-dare/lab`: all three throws (`1`–`3`), One-click and Pro, Steady hands, follow
camera, reduced motion, a plain wall or the festival, light and dark, a tally of your throws against 1978, and a
button that throws 5,000 darts per style with the model at any skill.

### Critique rounds

1. Pipeline up. The view was too tight: the sign was cut off and the fair barely showed. The follow camera sat so
   close that the flights filled the screen like a plane's wings. The bullseye washed the whole board white. The
   dimming on the wall and the spotlight had hard edges. The night win drew the day celebration (the pre-roll ran
   before the appearance was read).
2. Wider lens (58°), looking up a little, so the sign, the sky and the street fit around the booth. The wall dimming
   is clipped to the wall, the beam softened, the ripple narrowed. The day crowd was see-through and read as ghosts.
3. The follow camera now rides behind and to the right of the dart, early in the flight, so the dart shows in profile
   with the booth ahead. The fireworks were painting over the back wall: they moved into the venue's sky layer (a
   `paintSkyEffects` hook in the frame). The confetti was too small to read. The lens ghosts landed on the board.
4. The hand was a block with a flag. It was redrawn: rolled sleeve, forearm, the back of the hand, three curled
   fingers, forefinger and thumb pinching the barrel. The fireworks got bigger shells, a sky flash at each burst and
   bursts on both sides. The day crowd got shirts, trousers and hair in the dusty light. The lens ghosts are gone.
5. The trail became one tapered ribbon (gold at night) instead of a chain of beads. The flights got a notched shape
   and a stripe. Under the night spotlight the ripple is held back so it does not burn out. The hand now leans
   towards the board.

### The game screens (stage 7)

Every Dart Dare screen in `npm run shots` (menu, party setup, rivals, handover, cards, aim, results, Sprint, 1978,
records), light and dark, 1280 × 720 and 1920 × 1080.

1. The menu and setup panels stretched to the full height and left a band of empty glass: they now fit their
   content. "You's dart" became "Your dart".
2. "You, pick a throw" became "Pick your throw"; the first handover said "level at the top" at 0–0 and now says
   nobody is on the board yet.
3. After a finished Sprint the strip read "Dart 16 · 210 of 200"; it now says "210 in 16 darts". The results shot
   plays a whole Sprint, which under three parallel browsers renders a few frames a second (the game's clock runs on
   frames), so it has its own ten-minute budget.

### Approved

The owner approved the stage 1 checkpoint on 7 December 2026 without asking for changes. The questions below were
not answered, so the model stays as proposed.

### Open questions

- The feel of each needle (speeds 4.4 / 1.0 / 2.1, the wobble) and the model's average spread: all one-line changes in
  `NEEDLES` and `AVERAGE_SPREAD`; the zones recalibrate themselves.
- The flight drift (45% Fast, 30% Underarm). It is what keeps a sharp player choosing; it also means a perfect stop
  on Fast is a bullseye only about half the time. The alternative is pure timing, where a sharp player always throws
  Fast.
- The target is a big fairground board (1.44 m across, 4.3 m away), so it holds the frame with the booth and the sky
  around it.

## Venues (prompt 04b)

### Hero frames (stage 1)

`docs/dart-dare/media/hero/<venue>-<moment>-<appearance>.jpg`, all 1920 × 1080, drawn live by the real scene at
`/dart-dare/lab?shot=<moment>&venue=<rec-room|space-station>&t=still`. The bullseye stills are taken a little later
than the festival's (`t=2.6` in the rec room, `t=2.1` on the station) so the green screen's cheer and the status
ring's wave are on screen.

| Moment | 1978 Rec Room | Space Station |
|---|---|---|
| `flight` | The follow camera beside the dart, the panelled room opening up behind the cork board: the green screen in the corner, the lava lamp, the rug, by day the sun shaft from the high window | The dart drifting in past the bulkhead, the dome's windows round it and the Earth's limb across the upper panes |
| `win` | A dot-matrix "WINNER!" banner unrolls under the beam, scribbled in the winner's colour; the screen reads "200! WINNER"; party poppers and streamers | Pip, the crew's plush, tumbles across the upper windows in the winner's scarf; paper scraps float off the board and never fall; the LED strip and the status ring take the winner's colour |
| `bullseye` (extra) | The screen jolts, then types "WOW!" and "BULLSEYE" in block letters | The status ring flares and rings of light run out across the padding |
| `aim` (extra) | The arm and the meter over each venue, to check the meter reads on panelling and on a sunlit Earth | |

The venue interface grew two members for these (to be written up in the ADR): `VenueFrame.since`, the seconds since
the last release, thunk, bullseye and miss, so a venue with no memory of its own can still be cheering two seconds
later; and `Venue.motion`, how loose darts move there (a miss drops, sticks in the wall or drifts off weightless; a
floaty flight bends into a lazy S with both ends fixed). Both are picture only.

### Critique rounds

1978 Rec Room:

1. First pass. The room read at once, but the high window looked like a light box (its deep reveal was pale), the
   ceiling boards were the brightest thing in the day frame, the desk lamp's shade sat on the win banner, its beam
   ended in a hard line across the board at night, the beanbag read as a basketball, and the shag rug was noise.
2. The window reveal went into shadow and got shallower; the ceiling was toned down; the lamp moved to the cork
   board's left corner and the banner narrowed to clear it; the beam now fades out instead of ending; the beanbag is
   slumped mustard vinyl with two lumps and a hollow; the rug is clean rainbow arches with the pile in each band's
   colour.
3. The bullseye frame moved later, so the screen shows its cheer rather than only the flicker.
4. The rug got a sun over its rainbow to fill its bare top; a stained-glass swag lamp breaks up the beamed ceiling.
5. A painted casing round the window, so it reads as a window in the panelling; the knots in the wood were redrawn
   long and faint (round ones read as little targets).

Space Station:

1. First pass. The radial dome worked. The Earth's limb was tipped too far, and the continents and clouds were laid
   out at the wrong scale: from 420 km most of the view is ground within a thousand kilometres, so the windows showed
   bare ocean or giant blurs. The night side was nearly black, the sun patches on the padding read as glitches, and
   the status lights were dark squares.
2. The nadir sits 57° below the view, tipped 5°, so the limb arcs across the upper windows; the map was re-laid at the
   right scale; the night ocean is moonlit; one soft band of sun sweeps the padding; the status lights are brighter.
3. Eleven smaller lands, 110 cloud clusters and a cyclone in the left windows; the window faces darken towards the
   rim; the indicator lights in the corners (noise) went.
4. A shallow-sea halo round every coast and patches of desert and forest inland; city lights as clustered pinpricks
   with glowing centres; storms flash more often (the cyclone lights up in the night win frame).
5. The bullseye's ping across the padding; a blue rim light on Pip at night; after a win the bulkhead's LED strip takes
   the winner's colour.

### Approved

The owner and the architect approved the stage 1 frames on 7 December 2026: both venues "read beautifully in light
and dark; the flight and win frames are exactly the spirit we wanted". Decided: the shag rug stays on the wall; Pip
stays as drawn, name and all; the screen's words stay ("DART / DARE / 1978", "WOW! BULLSEYE", "200! WINNER"). The
review message ended there, so the board paints stay as proposed (harvest gold, burnt orange, cream and avocado in
the rec room; gold, safety orange, white and deep blue on the station).

### Settings

The games' venue (`venue`) and 1978 mode's (`venue1978`, the rec room unless changed) are separate settings, both
in Records and settings and both in their pause menus (**Venue**, which opens a picker of the three with a line on
each). The picker holds the game like the pause menu does: the scene stops and the keys go to the dialog.

### Sound

Each venue's sounds live in its folder and are built from the shared recipes in `sound.ts` (ARCHITECTURE has the
table). The rec room's bed includes the line whine of a 1970s picture tube, 15,734 Hz, kept very quiet; younger ears
hear it, as they did then. The station's panel beeps come every 6.4 seconds while its bed plays. Nobody has listened to
these yet: the levels are matched to the festival's on paper and want a listen.

### The game screens (stages 3 to 7)

Every Dart Dare screen in both new venues (menu, throw cards, aim, a landing, records, 1978 mode, the venue picker),
light and dark, 1280 × 720 and 1920 × 1080, from the shared dev server.

1. All the screens read in both venues and both sizes; the cards, the rail and the hints sit over the scene as they
   do at the festival. The station's icon in the venue picker (a horizon, a star, dots) read as a smiling face: it is
   a ringed planet now.
2. Reduced motion, frame by frame (`/dart-dare/lab?shot=win&venue=…&t=still&reduced`): the banner is down at once,
   with no poppers or streamers; the screen shows its cheer whole; the station's status ring lights all at once;
   Pip hangs still. Two things still moved and now don't: the record player's stylus hop after a miss and the
   screen typing "BULLSEYE" letter by letter. Pip's still position covered the bulkhead's top edge; he hangs in the
   upper left window now.
3. Frame time: clouds and city lights off screen are skipped (most of the map is out of the windows at any moment),
   which keeps the station's night side as cheap as its day side.

### Performance

The scene's whole frame (advance and paint) timed inside the page, the hero shots played live at 1920 × 1080:

| Venue | Real window, GPU: frame work, mean (p95) | Headless, no GPU: frame work, mean (p95) |
|---|---|---|
| Lantern Festival (for comparison) | 2.1 to 2.9 ms (3.3 to 5.0) | 5.1 to 7.8 ms (8.0 to 11.9) |
| 1978 Rec Room | 1.6 to 1.9 ms (2.2 to 2.9) | 3.4 to 3.9 ms (5.1 to 6.0) |
| Space Station | 1.7 to 1.9 ms (2.2 to 2.4) | 4.7 to 5.7 ms (6.9 to 7.9) |

In a real window with the GPU the frame rate followed the display (54 to 75 fps across the probe, with the shared
dev server and other sessions busy on the same machine); no venue's frame comes near the 16.7 ms a 60 fps frame
allows. Headless without a GPU, Chromium rasterises a 1920 × 1080 canvas in software and every venue crawls (2.6 to
6.6 fps, the festival slowest): the main e2e suite's GPU-less browser will see the same as it does at the festival.
The probe is `%TEMP%/dd04b/perf.cjs` (scratch, not in the repo): it wraps `requestAnimationFrame` to time each frame.

### Tests

- `tests/unit/dart-dare-venues.test.ts`: the Daily, a four-rival table and a party of three, each played to its
  results in all three venues and with the venue changed halfway, come out identical dart for dart: the log, the
  scores, the winners, every landing spot and the frame each dart lands on.
- `tests/e2e/dart-dare.spec.ts` gained "the venue changes mid-game from the pause menu, and nothing else does": a game
  against Clutch moves to the station from the pause menu with the standings untouched and plays on to its results;
  then 1978 mode opens in the rec room and moves to the festival from its own pause menu, leaving the games' venue
  alone.
- The calibration, CPU, daily and 1978 checks (`npm run check:dart-dare`, the engine and original tests) pass
  unchanged.
- `npm run shots` has five new entries: each venue's menu and aim, and the venue picker. All twenty shots pass
  against the dev server; their images come from the next production run (dev-server pictures carry Next's dev
  badge, so none were kept).
- The e2e spec ran against the shared dev server through a scratch config (another session's `next start` was
  serving the production build, which a rebuild would have pulled from under it): 10 of 10 passed.
