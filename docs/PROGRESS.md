# Progress

One row per game. Each session edits only its own row and its own polish list, once, at the end of its prompt.
This file is excluded from formatters (`.prettierignore`) so parallel sessions don't rewrite each other's lines.

| Game | id | Status | Docs | Achievements | Daily | Last prompt |
|---|---|---|---|---|---|---|
| Bop Box | `music` | Playable | 6 of 6 | 9 (5 common, 3 rare, 1 legendary) | None | 13 bopbox three tunes (2026-12-20) |
| Stickler | `23mtch` | Playable | 6 of 6 | 14 (7 common, 4 rare, 3 legendary) | Daily puzzle, numbered from 2026-01-01 | 00 retrofit (2026-10-07) |
| Outta Here | `escape` | Playable | 6 of 6 | 14 (7 common, 5 rare, 2 legendary) | Daily Escape, numbered from 2026-01-01 | Backlog BL-002 Copycat, BL-006 Mega bomb (2026-10-10) |
| Don't Crater | `lander` | Playable | 6 of 6 | 15 (7 common, 5 rare, 3 legendary) | Daily Drop, numbered from 2026-01-01 | 00 retrofit (2026-10-07) |
| Two Humps | `two-humps` | Playable | 6 of 6 | 15 (5 common, 7 rare, 3 legendary) | Daily Crossing, numbered from 2026-10-09 | 03 two-humps (2026-10-09) |
| Same Trick Twice | `long-memory` | Playable | 6 of 6 | 11 (5 common, 4 rare, 2 legendary) | Daily Endgame, numbered from 2026-10-09 | 09a long-memory light preview (2026-12-12) |
| Over / Short | `over-short` | Playable | 6 of 6 | 20 (5 common, 12 rare, 3 legendary) | Daily Barrage, numbered from 2026-10-10 | 07c over-short eras (2026-12-21) |
| Ten Turns in the Pit | `ten-turns` | Playable | 6 of 6 | 24 (9 common, 11 rare, 4 legendary) | Daily Pit and Daily Arena, numbered from 2026-10-10 | 10c ten-turns styles (2026-12-19) |
| Sol y Sombra | `sol-y-sombra` | Playable | 6 of 6 | 19 (7 common, 10 rare, 2 legendary; 2 secret) | Daily, numbered from 2026-12-20 | 11c Career, the Course Camarguaise, the Recortes, the Daily (2026-12-20) |
| Dart Dare | `dart-dare` | Playable | 6 of 6 | 13 (5 common, 6 rare, 2 legendary; 1 secret) | Daily Dare, numbered from 2026-12-07 | 04b dart-dare venues (2026-12-07) |
| Flipwire | `flipwire` | Playable | 6 of 6 | 17 (6 common, 8 rare, 3 legendary; 1 secret) | Daily Wiring, numbered from 2026-12-07 | 08a–08c flipwire (2026-12-07) |
| Mugwump & Co. | `mugwump-co` | Playable | 6 of 6 | 18 (5 common, 10 rare, 3 legendary; 2 secret) | Daily Hunt, numbered from 2026-12-07 | 06c mugwump-co worlds (2026-12-08) |
| The Great Remainder | `great-remainder` | Playable | 6 of 6 | 19 (9 common, 9 rare, 1 legendary; 3 secret) | Daily Riddle, numbered from 2026-12-07 | 05c great-remainder acts (2026-12-08) |
| Hold the Hill | `hold-the-hill` | Playable | 6 of 6 | 12 (5 common, 6 rare, 1 legendary; 2 secret) | Daily Hill, numbered from 2026-12-21 | 14 hold-the-hill (2026-12-21) |
| Wombats & Other Problems | `wombats` | Playable (Primary, Middle School, High School, University) | 6 of 6 | 15 (7 common, 6 rare, 2 legendary; 2 secret) | Daily Story, per level, numbered from 2026-12-22 | 15 wombats (2026-12-22), 15b High School and University (2026-12-24) |
| Five Tanks | `five-tanks` | Playable | 6 of 6 | 12 (5 common, 6 rare, 1 legendary; 3 secret) | Daily Battle, numbered from 2026-12-25 | Built in the cloud (2026-12-25) from the approved mock-up |
| Pane & Simple | `pane-and-simple` | Playable | 6 of 6 | 13 (6 common, 6 rare, 1 legendary; 2 secret) | Daily Window, numbered from 2026-12-31 | Built in the cloud (2026-12-31) from the approved mock-up |

## Polish candidates

Weaknesses noticed during the retrofit: in its screenshots (`docs/media/shots/`) and while the six docs of each
game were checked against the code. Prompt 00 was told not to redesign the games, so these are left for the polish
prompts. Items it did fix are not listed.

### Hall, Keyring and kit

- Wall at 1280×720: the "Next on the bench" tile for the game in design sits just below the fold; only its kicker shows.
- Device at 1280×720: the cartridge shelf starts below the fold (its label shows; the cartridges don't).
- Keyring with 20 or more keycaps: the caps bunch at the bottom of the ring and overlap; the spread could grow with
  the count.
- The shortcuts sheet lists only the keys a game passes in; Stickler, Outta Here and Don't Crater leave out some of
  theirs (see below).
- Games with their own CSS motion rules (Stickler) follow only the system setting; the kit's `data-motion` attribute
  could drive them too.
- `lucide-react` is still a dependency, but nothing imports it any more.
- Owner question: some game menus name the original or its machine in their own copy ("a 1980 program called
  ESCAPE", "TRS-80 · white phosphor", "first flown in 1979"). Rule 2 names the original only in the inspired-by line.

### Bop Box

- Studio at 1280: long tune names are cut with an ellipsis in the tune list ("Funeral March of a…").
- The key hint on the selected style card ("1" on Orchestra) almost disappears against the card's gradient.
- Hip-hop and Original Score have no accent colours of their own, so the page stays gold.
- In PC Speaker ’81, muting the "PC speaker" track greys it out but the square wave keeps sounding.
- How to play and Settings can't be opened from the studio (no pause menu); a help button in the studio would do it.
- Arrow keys on the view tabs and the 1981/Full switch move through bars instead of moving focus.
- The position slider reads out a time that ignores the speed setting.
- "Less motion" doesn't slow the scrolling score or the falling notes.
- Leftover "soon" and "No full version yet" labels: every tune has a full version now.
- The Long Version keycap can be earned by jumping to the last bar.
- Play counts are recorded but shown nowhere; the last tune and style aren't remembered between visits.
- Live view: woodwind fingers close more holes for lower notes instead of each instrument's real fingering; guitar
  chords show the fret of their lowest note.
- Owner question: bring PC Speaker ’81 closer to the 1981 timing (Humoresque, Blue Danube, Sakura and the Mozart
  excerpt differ in length by 12–38 %).
- William Tell's Original Score has Rossini's parts only for the call and the first galop (bars 226–259); the rest is
  our setting for his orchestra.
- The three new tunes (M, N, P) were built and checked in every style but not yet listened to style by style by ear.
- The listings model GW-BASIC's arithmetic, not the PC's sound driver (fast timer steps, about 3 % slower); a recording
  on real hardware would settle it. `WMTELL.BAS`'s screen keeps its brown on blue, below AA contrast.

### Stickler

- Top bar at 1280 during a round: the inspired-by line is cut ("People's Comput…"); a shorter form would fit.
- The "You win!" title on the results card is light orange on near-white; check it against AA for large text.
- An unfinished Daily isn't recorded, so leaving or restarting gives another try; Share on a practice replay uses the
  same "Daily #N" heading; a game menu left open past midnight still offers yesterday's Daily.
- The Sparky level and stick style pickers are radio groups that don't answer the arrow keys.
- "Solved today ✓" uses a typed check mark; the kit's SVG icon would match the rest.
- In 1981 mode the "4?" button doesn't unlock Rule Bender, though it is the same joke.
- The shortcuts sheet doesn't say that Space also strikes.
- "N hints" in the share text and the stars counts the deepest Coach step reached, not the presses.
- The share heading reads "Stickler Daily #N", while the kit's format is "Title · Daily #N" (kept so old shares match).

### Outta Here

- Run, first screen: the start hint ("Find your way to the +…") covers the bottom rows of the field, near the exit.
- 1980 mode at 1920×1080: the screen is very large, so the key legend under it falls below the fold.
- One action has five labels: "Again", "Try again", "Play again", "Start again", "Run it again".
- The game menu says "Badges" where the rest of the collection says keycaps.
- The shortcuts sheet leaves out comma and full stop, the menu letters, Enter for the next screen, and the Versus and
  1980 keys.
- Keycaps are awarded when a run ends, so R or leaving throws away an Under the Keys or Wraparound already earned.
- The Daily's first try is the first finished run; R or leaving before the end gives a fresh one.
- R and N restart a run at once, with no question, even deep into a Hard run.
- The warning squares for falling blocks differ by colour only; they could borrow the landed blocks' shapes.
- The Screens map has no address of its own: browser Back from it leaves for the Hall.
- The No Hesitation hint says "Normal or Hard", but the Daily counts too and Screens don't.
- Small tidies: Versus and 1980 mode don't skip keys typed into text fields; `stunnedUntil` and `resetProgress` are
  unused. (The duplicate comment in `Play.tsx` and Versus's "Bomb 1" on Chill were fixed with BL-002 and BL-006.)
- The Copycat is on Hard only (and Versus on Hard); whether it should reach Normal, the Daily or the Screens is the
  owner's call.
- Normal's bot band was raised from 55–85% to 55–90%: the Mega bomb lifts Normal from 80% to about 84–87%.

### Don't Crater

- Results panel at 1920: the three standard actions wrap, with Back to the Hall alone on a second row.
- Lobby: the sun and moon glyphs in the "light theme lands on the day side" note sit above the text, not beside it.
- N after a failed mission still opens the next mission, even a locked one.
- N after a named Free Flight site starts a random site, though no New site button shows.
- The shortcuts sheet leaves out U, S, F and X, Enter for Ten-Second, N, and R mid-flight.
- R mid-flight restarts at once, with no question, so a stray key can end a long descent.
- The flag designer says "5 km/h or less", but outside 1979 mode the flag goes up only under 5.
- With the Ten-Second slider focused, the digit, F and X keys do nothing.
- After Forget my data, the kept flag can still carry an emblem that is locked again.
- W and S move the throttle in Live but not in Free Flight, where S is the scan.

### Two Humps

- The seed sack's drop target is "left of the camel, low on the sand", not the jerboas themselves.
- On small portrait screens the HUD stacks over much of the scene; the game is designed for landscape.
- The rival's caravan is drawn further from you than it really is, so a close race still shows two caravans.
- 2560 × 1440 runs at 53–56 frames a second with a laptop GPU (60 at 1920 × 1080); without a GPU, 20–30.
- Keys pressed while a turn is still playing out are ignored rather than queued; the cards say "Wait" meanwhile.
- 1982 mode's `F1`–`F6` submit numbers, which the original's soft keys never did (they typed words).

### Same Trick Twice

- Owner question: Oware is a solved draw, so against perfect play no Oware table can be won; the Hard Scholar
  is strong but not perfect. Does "every table winnable" need more than that for Oware?
- The Daily Endgame uses only 1978 Awari and Kalah: Oware positions can repeat, which the exact solver can't
  prove its way through.
- With reduced motion on, seeds can't be carried by hand: a drag sows the pit when it is let go.
- Without WebGL2 only the 1970s terminal can be played; a flat Canvas 2D board would keep the rest playable.
- Without a graphics card the light board shows faceted pit rims and a toothed front edge; a mesh that is dense
  only around the pits would smooth them at little cost.

### Over / Short

- The observer looks along the line of fire: a round far over is a small burst near the horizon, one far short can
  land right under the glasses. A post off to the side would show over and short as left and right.
- In Classic and the Campaign, hills and valleys are stated on the target card; the side view does not raise or
  sink the target. Field Artillery draws its real ground, with heights squeezed.
- Without a graphics card the night battlefield runs at 21–30 frames a second in the Campaign and 26–35 in Field
  Artillery (painted at 0.6 of the pixel ratio); the duel at 38.
- One frame of about 120 ms at a session's first shot in Field Artillery, in the graphics process; it does not
  repeat.
- F3 Crosswind's twist is mild: a player who ignores the forecast's crosswind needs only a tenth of a round more on
  average, since the observer's left and right correct it at once. It can cost a medal, never the shoot.
- The duel shows no observer's glasses; both observers' reports are on slips over the ridge.
- Owner question: the methodical commander is the hardest for a player at the screen in simulation (38% against
  53–57% for the other two). Is that the right order, or should the cautious one be the hardest?
- Eras (07c): The Great War, Age of Sail, The 1970s and Toy Tabletop, chosen in the settings or from the pause
  menu mid-game. Frame rates were compared era against era in software rendering only; 60 fps at 1920×1080 on a
  graphics card is not yet measured.
- The briefings, the target card and the results screen still speak of destroying a target in the Toy Tabletop;
  only the slips have the era's own words.
- The Toy Tabletop's blocks bounce off the edge of the storybook the fort stands on, not the table's rim.

### Ten Turns in the Pit

- The Daily Pit is generated in the browser, 1 to 3 seconds in a Web Worker; a browser without module workers can't
  open it.
- The Tactics solver leaves out tools, carrots and second rabbits, so every pit's proof is by a policy that looks one
  turn ahead with them: a lower bound on good play.
- Without a graphics card the squish runs at 32 to 37 frames a second while its zoomed backdrop is repainted.
- The release scene (surviving a pit) is not in `npm run shots`: reaching it takes a whole game; the hero frames in
  `docs/ten-turns/media/hero/` show it.
- Arena (10b): the real-time play style, with Survival, Endless and the Daily Arena. Its difficulty is set by a
  stand-in with a person's reaction time: 90 % on Normal, 61 % on Fierce, and a game lasts about a minute (ADR 0034,
  NOTES). By the owner's wish the Arena's camera never moves. Three more looks are prompt 10c, and they will need to
  draw the Arena's shadow target and the run and dash poses.
- Styles (10c): the Gladiator Arena and the Sci-Fi Lab are themes of the Storybook's drawing; the 1970s Graph Paper
  is a pen-plotter style of its own (ADR 0035). All four cover every play style, run at about 60 frames a second at
  1920 × 1080 on the dev build, and can be changed mid-game from the pause menu's Game settings.
- Lifeline (10d): fifteen pits, each proved escapable with all three medals; the sensible stand-in player gets out
  88, 73, 60 and 51 % of the time by chapter (targets 85, 70, 60, 50). Rules changed from the prompt by simulation
  are in ADR 0017. No Daily Lifeline yet: its pits come from a search that would have to run in the browser.
- Lifeline has a lab page for its hero frames, `/ten-turns/lab` (not indexed).
- Owner question: the Hall card and the inspired-by line credit Philip Stanway from the book's notes as reproduced on
  the Internet Archive; the printed page has not been read yet.

### Sol y Sombra

- Owner question: the program's author. Accounts of _BASIC Computer Games_ credit David Sweet of Dartmouth, with
  changes at Lexington High School and by Steve North of Creative Computing; the printed page has not been read, so
  the Hall names Creative Computing only.
- A resting bull folds its legs but doesn't roll onto a hip; the crew never fold their capes; the hurt matador walks
  between his helpers rather than being carried.
- On the poster a bull in the bulls' doorway is drawn over the barrier (figures are drawn over the cached stands); the
  frame leaves it out while all of it is behind the wall.
- The bull keeps off the boards, not off people: nothing steers it round a man standing between it and the boards
  (no run in 91 of the matador's passes was turned along the boards before passing him). The crew never slip behind
  the burladeros.
- The 11e end-to-end suite ran against the shared dev server (port 3210); 11c's ran on a production build on 3221
  (23 of 23).
- Career posters reuse one picture per kind of moment under each event's lettering; a pose per event would mean
  playing each through (seconds apiece).
- The bull's leap over the barrier always comes home through the bulls' door; near the door it goes the long way
  round the passage (rare: the run is laid away from the door).
- Three season goals moved from the plan to be winnable (event 6 to 28, event 14 to 35 with a full vault, Tormenta
  follows the cloth); the numbers are in NOTES.
- The Stylized 3D style on an integrated GPU: medium about 35 fps at 1080p (low about 50); the 60 fps target is for a
  mid-range laptop GPU, which has not been measured.
- An Arena goring follows the bull's clean line; the hook implies the last centimetres (ADR 0036).

### Dart Dare

- The kit's `players` field allows only "1" and "1–2"; Dart Dare seats eight in a party (kit candidate: "1–8").
- Venues are picked from the pause menu through the game's own dialog; the kit candidate Flipwire names below (a
  game's own controls in the shell's in-play Settings sheet) would let the venue sit there instead.
- The 1978 Rec Room's and the Space Station's sounds have not been listened to by anyone yet.
- The e2e spec ran against the shared dev server for 04b (another session's server was using the production build).
- The board is drawn planar-affine; a true projective board would only matter at steeper camera angles.
- The 1975 DEC printing that catalogues name as the program's first appearance has not been seen.

### Flipwire

- The Hall's demo board always uses the Brass Switchboard; it could follow the player's chosen style.
- Kit candidates: a GF(2) solver (`lib/flipwire/gf2.ts`), `useClock` (a clock that runs only while something
  moves), and a way for a game to add its own controls to the shell's in-play Settings sheet (Flipwire adds a
  "Board style" pause item instead).

### Mugwump & Co.

- The e2e suite and the shots ran against the shared dev server, in 06b and again in 06c: a production build on
  port 3216 would have replaced `.next` under other sessions.
- On a safari in the Dusk Pond or the Glow Forest, the tool tray under the map keeps the Field Guide's icons; the
  notes card on the map uses each world's own.
- The Hall's preview card always shows the Field Guide; it could follow the chosen world.
- The sound beds of the pond and the forest have not been heard by the owner yet.
- Where the 1977 snark hid is unverified (Extended Cassette BASIC's `RND` with a negative argument); the owner chose
  not to emulate the Sol-20, so the 1970s Snark hides anew each game. See `docs/mugwump-co/NOTES.md`.
- The Hall's demo is still a Mugwump hunt; it could show a safari.
- On a safari, `Tab` on the map picks tools, so keyboard users leave the map with `Esc`.
- Kit candidates: `scratchLayer`/`stamp` (reusable offscreen canvases), `inkLine` and `wash` (hand-drawn strokes and
  watercolour), the candidate-set solver pattern, `typing.ts` (typing a grid square by its numbers), a 1970s
  terminal state machine with Microsoft BASIC's `RND` and `INPUT` (`msbasic.ts`; Over / Short has its own copy),
  and a medal note for par-based results.

### Five Tanks

- Built in one cloud session from the approved mock-up, without a numbered prompt; the balance numbers are in
  `docs/five-tanks/NOTES.md`.
- The Aggressive Commander is the strongest of the three against a passive stand-in; the Campaign places it
  accordingly. Worth a human playtest of fields 2 and 5.
- The original mode keeps its two quirks (shared last direction, the freeze), as the approved mock-up said; the
  modern modes drop both.
- Kit candidates: the CGA text renderer (`components/five-tanks/original/textMode.ts`), the tilt-shift pass and the
  night light cut-out in `components/five-tanks/scene/painter.ts`, and the fixed-tick input reader for two players
  and gamepads (`components/five-tanks/play/controls.ts`).

### Pane & Simple

- Built in one cloud session from the approved mock-up, without a numbered prompt.
- Not judged on a real graphics card or by ear yet: the cloud has neither.
- On a phone held upright the table is small; the keys are large and the game is playable.
- Kit candidates: the coloured light maps (`scene/table.ts`), the stage that outlives its screens (`stage.ts`) and
  `useRound` with `useKeys` (`play/`).

### Hold the Hill

- The e2e spec ran against the shared dev server (`HTH_E2E_URL`); its own port, 3222, needs a production build.
- The computer commanders hit within 15 shots on 85–91% of fields in a steady wind (77–86% in a varying one): on a
  steep ridge in a strong wind a lob's landing jumps chaotically between neighbouring speeds. The next knob is the
  strong-wind handling in `lib/hold-the-hill/commander.ts`.
- In the Long War a company broken by a near miss in mid-season (under 10 men, below the 12-man floor) ends the war
  at once; only a season's recruits can save it. Deliberate, but harsh.
- The hero staging route `/hold-the-hill/hero` stays until the owner approves the re-shot frames.
- The modern modes' bugle calls and the PC speaker's have not been heard by the owner yet.
- Kit candidates: the camera (`components/hold-the-hill/play/camera.ts`, framings eased in zoom and pan), the
  supersampled cut-away ground with strip repaints, and the duel loop that runs a game's live preview and menu
  backdrop at a capped frame rate.

### The Great Remainder

- All seven acts are built: Acts 5 and 6 (Always 1089, Doomsday) arrived in 05c, Acts 2–4, Speed Apprentice and
  Perform in 05b.
- 05c owner decisions (2026-12-08): matching end digits are allowed and caught honestly at the subtraction; every
  number on the slate keeps three digits (099, leading zeros faint); the player types every step, with "check that
  again" and "let the chalk do it"; the Apprentice stops at four digits (five only in NOTES); Doomsday is Gregorian
  only, the 1752 switch explained in the Reveal and NOTES; 20 July 1969 kept for the hero frame.
- 05c frame rate, headless Chromium on the production build at 1920 × 1080: the envelope opening 59 fps (light) and
  47 fps (dark), the calendar rings 60 and 43; 05b's Undo Machine in the same harness runs 60 and 49, so the dark
  cost is mostly the evening spotlight's mask under software rendering. A real-browser check in the dark theme is
  worth doing.
- 05c's e2e (28 of 28, three spec files) and shots (80 of 80, `-g great-remainder`) ran on a production build on
  3215 and 3211 while only the shared dev server was up.
- All three magicians (Madame Vesper, The Old Professor, Kit Marigold) stay, as a player setting: the owner's choice
  at the hero checkpoint, against the brief's "one variant, not a setting".
- 05b's e2e suite and shots ran on a production build (`next build`, then `next start` on 3215 and 3211); only the
  shared dev server was running at the time, and it serves from `.next/dev`.
- 05b's frame rate: 60 fps (longest frame 17 ms) for the Mind Cards reveal, the Undo Machine's climb and the 21-card
  deal and finale in headless Chromium on the production build; with headless ANGLE D3D11 flags every scene, 05a's
  idle menu included, runs slower (34–50 fps), so a real-browser check on the owner's machine is worth doing.
- The Undo Machine's host character from `CHIEF.BAS` is removed entirely; its arithmetic and quirks stay.
- ADR 0031 extends the act interface (quick questions for Speed Apprentice); check its number against other
  sessions' new ADRs at commit time.
- Perform has the dials, the six cards and the 21 cards; no Liar's Gear, Undo Machine, envelope or calendar apparatus yet.
- The flight's gold dust is still light against the matinee's pale sunburst; the bow pose reads a little like a
  shrug; Kit's quiff can read as a bun from the back row.
- Owner question: the 1978 date is the brief's; no dated printing of either listing was seen. Whether `CHIEF.BAS`
  ever had a line 500 in another printing is open.
- Kit candidates: `mod`/`rebuild`/`weightsFor` (`lib/great-remainder/arithmetic.ts`), `useAfter` and `usePoseTween`
  (`components/great-remainder/theatre/motion.ts`), `useEscBack` for game-menu pages (`components/great-remainder/hooks.ts`),
  and a way for a game to add its own controls to the shell's Settings sheet (the hint, entry and pacing settings
  live in Records and settings instead). From 05b: exact fractions with decimal reading and printing
  (`Fraction`, `readFraction`, `show` in `lib/great-remainder/undo.ts`), a timed-round clock that pauses with the
  shell (`SpeedApprentice.tsx`), and catching Esc while a text box has the focus (the shell leaves typing alone).
  From 05c: a Gregorian date toolkit with Doomsday working (`lib/great-remainder/doomsday.ts`), a three-box date
  entry with reasons for refusals (`acts/doomsday/DateParts.tsx`), and digit helpers that keep leading zeros
  (`lib/great-remainder/always-1089.ts`).
