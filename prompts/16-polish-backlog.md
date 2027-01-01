# Prompt 16 — Clearing the backlog: a flag, fair restarts and dailies, and the small things

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, alone (no other session in this repo).
> Folders: `lib/lander/**`, `components/lander/**` (Don't Crater), `lib/escape/**`, `components/escape/**`
> (Outta Here), `lib/23mtch/**`, `components/23mtch/**` (Stickler), `lib/music/**`, `components/bopbox/**` (Bop Box),
> `components/hall/**`, `components/keyring/**`, `lib/kit/manifest.ts` and the manifests, their tests and docs.
> Use the real folder names from `docs/ARCHITECTURE.md` §Folder map where these differ.
> Recommended: Claude Opus 5.5 as lead, the items themselves to Sonnet subagents (see §8). Estimated cost: $30–60.
> No owner checkpoint: verify, commit, push, report.

The owner asked for every open backlog item and the polish notes that matter to be cleared in one session. **No new
features beyond BL-004.** Everything else here is a fix to behaviour that is unfair, wrong or left over.

## 0. Check before fixing

Most items come from `docs/PROGRESS.md` §Polish candidates, written weeks ago. Some may have been fixed since.
**Reproduce each one first** (read the code, or a unit test that shows it); if it is already fine, say so in the report
and move on. Don't "fix" something that isn't broken.

## 1. Don't Crater — BL-004, a two-colour flag split in half

As `docs/BACKLOG.md` BL-004 describes: a new `FlagPattern` in `lib/lander/flags.ts`, drawn like `stripes` and `bars`
in `pattern()`: **two** of the three chosen colours, split exactly 50:50. Add both orientations as two patterns,
`Halves` (top and bottom) and `Sides` (left and right), to `FLAG_PATTERNS` and the random flag's pick list. The emblem
keeps the same `readableOn` contrast handling. Update the flag tests. Mark BL-004 done in `docs/BACKLOG.md`.

## 2. Don't Crater — two unfair keys

- **N after a failed mission opens the next mission, even a locked one.** N must only go to a mission the player has
  unlocked; after a failure it retries the same one (or does nothing, whichever the results screen already promises).
- **R mid-flight restarts at once.** A stray key shouldn't end a long descent: ask first, the same way the kit asks
  before losing progress (`losesProgress` in `components/kit/shell-context.ts`), or make R need a second press within a
  moment with a visible "Press R again to restart". Pick the kit's way if it fits.

## 3. Outta Here — restarts, keycaps and the Daily

- **R and N restart at once, even deep into a Hard run.** Same fix as Don't Crater: confirm before losing progress.
- **Keycaps are awarded only when a run ends**, so R or leaving throws away an *Under the Keys* or *Wraparound* already
  earned. Award a keycap the moment its condition is met.
- **The Daily's first try is the first finished run**, so R or leaving gives a fresh try. The first Daily run that is
  started is the one that counts: leaving or restarting it records it as it stands (and the share says so); later runs
  that day are practice and say "Practice" where the Daily number would be.

## 4. Stickler — the Daily

- An unfinished Daily isn't recorded, so leaving or restarting gives another try. Same rule as §3.
- Share on a practice replay uses the same "Daily #N" heading: practice must not look like the Daily.
- A game menu left open past midnight still offers yesterday's Daily: read the date when the Daily is opened.

## 5. Bop Box

- **PC Speaker ’81: muting the "PC speaker" track greys it out but the square wave keeps sounding.** Muting must
  silence it.
- **The Long Version keycap can be earned by jumping to the last bar.** It must need the tune heard through (time
  actually played, not the position reached). Check whether Bop Box has other keycaps with the same hole.

## 6. The Hall and the Keyring

- **Device at 1280×720: the cartridge shelf starts below the fold.** At 1280×720 the first row of cartridges must be
  visible without scrolling; don't break 1920×1080.
- **Wall at 1280×720:** the "Next on the bench" tile sits below the fold. There is no game in design at the moment;
  if the tile only shows then, leave it and say so.
- **The Keyring with 20 or more keycaps:** the caps bunch at the bottom of the ring and overlap. Let the spread grow
  with the count (test with a saved progress of 40 keycaps).

## 7. Leftovers from removed things

- The `moons` and `moonsName` manifest fields were used only by the Orbit and Book views, which were removed
  (commit 5731e71). Remove the fields from `lib/kit/manifest.ts` and from every manifest. First check whether
  `components/hall/BookView.tsx` and `OrbitView.tsx` still exist: if they do, they are dead files, so remove them
  and anything only they used.
- `lucide-react` is a dependency but nothing imports it: remove it with `npm uninstall`.
- Update `docs/PROGRESS.md` §Polish candidates: strike every item this prompt fixed (remove the line) and leave the
  rest untouched.

## 8. Efficiency (the owner's standing rules)

- Opus leads: reads, decides and reviews. Give each of §1 to §7 to a **Sonnet** subagent with the exact files; give
  §7's mechanical removals to **Haiku**. Don't repeat a check a subagent has already done and reported.
- At most 8 worker threads, and one heavy job (build, Playwright, the full test suite) at a time: the laptop has hung
  before when this was ignored.
- While working, run only the tests of the game being changed. Run the full `npm run check` **once**, at the end.
- Screenshots only where the fix is visual (§6, and one of the new flags in the flag designer), taken once after the
  fix, light and dark. Save them in one place: `E:\Projects\BASIC Programs\Porting\_review\16\`. No series, no video.
- Dev server on port 3210, Playwright on 3211.
- Record the token cost of each section in the report.

## 9. Finish

1. `npm run check` passes (lint, types, unit tests, guardrails, the games' checks).
2. Update `prompts/README.md`: this prompt's row says Done.
3. **Commit and push.** The owner has told the architect to commit and push for him (2026-12-31), so this prompt is
   the exception to CLAUDE.md rule 11: one commit per section (§1–§7) with a plain message, then
   `git push origin master`. Never add `AGENTS-CLAUDE-UPDATE-PROPOSAL.md`.
4. Write the report to `E:\Projects\BASIC Programs\Porting\_review\16\REPORT.md`: for each item, fixed / already fine
   / not done and why; the commits; the token cost per section; anything the owner has to decide or should try by hand.
