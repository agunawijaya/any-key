# Prompt 16c: every restart asks first

One Opus session, alone in the repo. You own the kit for this prompt. Read `CLAUDE.md`, `AGENTS.md` and the builder
skill first. The owner has told the architect to commit and push, so this prompt overrides hard rule 11: commit per
section and push at the end. Never add `AGENTS-CLAUDE-UPDATE-PROPOSAL.md`.

## Why

The owner's rule, agreed in prompt 16b: **every restart that would lose progress asks first.** Don't Crater and
Outta Here follow it. Prompt 16b's survey (`_review\16b\REPORT.md`, §2, the table "The other games' restart items")
found that every other game's pause-menu restart item starts over at once, mid-round included. Read that table
first: it names every item and file.

## §1 The kit asks for the game

Today the shell asks before Game menu and Back to the Hall when the screen reports `losesProgress`
(`components/kit/GameShell.tsx`, `requestLeave`). Give restarts the same guard, in one place:

- `PauseItem` (`components/kit/shell-context.ts`) gets an optional flag, for example `startsOver?: true`, and an
  optional question label if a game needs one. When the flag is set and the screen reports `losesProgress`, choosing
  the item pauses the round and shows a question in the same dialog style as the leave question: "Start
  <roundName> again?" with a confirm and a keep-playing button. Confirm runs `onSelect`; keep-playing, Esc, or
  clicking outside goes back to the pause menu. Without progress to lose, the item runs at once.
- The game's own keys (R, N and the like) must follow the same rule. Add one shell API call, for example
  `askToStartOver(action)`, that a game's key handler can use, so a key and its menu item always behave alike.
- Write the copy fresh, short and friendly. Keyboard: the dialog opens with focus on keep-playing, Enter on the
  focused button, Esc keeps playing. Light and dark, AA contrast, reduced motion as the existing dialog does.
- Unit-test the shell rule: item with and without progress, confirm, keep-playing, Esc, and the key path.
- Document it in the collection's `docs/ARCHITECTURE.md` (kit section).

Don't Crater and Outta Here have their own dialogs that already work. Move them onto the kit only if it is a small,
safe change; otherwise leave them and say so.

## §2 Every game uses it

Go through each row of the 16b table and wire the flag and the key path:
Dart Dare, Five Tanks, Flipwire, Great Remainder, Hold the Hill, Same Trick Twice, Mugwump & Co., Over / Short,
Pane & Simple, Sol y Sombra, Stickler, Ten Turns, Two Humps, including their 1970s/1978/1982 terminal screens.

While there, fix the `losesProgress` faults the survey found, because the question depends on them:
- **Hold the Hill:** a best-of series score between battles counts as progress.
- **Pane & Simple** and **Ten Turns `PitScreen`:** `losesProgress` must be false before the first move.
- **Pane & Simple "All puzzles"** and **Five Tanks "Campaign map"** leave a round; they should ask like Game menu.
- **Flipwire:** the pause item "New board" and the N key must behave the same (today only N asks). "Reset the lamps"
  (R) only resets lamps; leave it.
- **Over / Short:** R means relocate there, not restart. Don't change what R does.
- **Same Trick Twice 1978:** a fresh session forgets what the program learned, so it counts as progress once the
  program has learned anything.

Judge each game's "progress" sensibly: before the first move, or on a results screen, nothing is lost. A Daily is
already locked at its first move, so its restart rules stay as they are; report anything odd.

Check each game once in a browser (one restart mid-round, one before the first move). Keep it light: one screenshot
of the dialog in light and one in dark, from any one game, into `_review\16c\`.

## §3 Efficiency (the owner's laptop is busy)

- One session, max 8 threads, one heavy job at a time.
- Run game-scoped checks as you go; run the full `npm run check` once, at the end. If a test unrelated to your
  change fails only under load, re-run it alone and report it.
- No repo-wide screenshot jobs.

## §4 Finish

- Commit per section with plain messages; push to `origin/master`.
- Add row 16c to `prompts/README.md` as Done, and one line to `docs/PROGRESS.md`.
- Write `E:\Projects\BASIC Programs\Porting\_review\16c\REPORT.md`: what changed per game, any game you left and
  why, test results, commits, and anything for the owner to decide.
