# Prompt 16b — The streak counts finished Dailies, every restart asks, and a full Keyring grows more rings

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, alone (no other session in this repo).
> Folders: `lib/kit/**` (streak only), `components/kit/TodayStrip.*`, `components/keyring/**`, `lib/lander/**`,
> `components/lander/**`, `lib/outta/**`, `components/escape/**`, `lib/23mtch/**`, `components/23mtch/**`, their tests
> and docs. Use the real folder names from `docs/ARCHITECTURE.md` §Folder map where these differ.
> Recommended: Opus 5.5 as lead; §1 and §2 to Sonnet subagents, §3 to Opus (it is drawing). Estimated cost: $15–30.
> No owner checkpoint: verify, commit, push, report.

Three decisions the owner left open after prompt 16 (see `_review\16\REPORT.md`, "For the owner to decide"). They are
settled now. Read prompt 16's commits first (33a9399..1709404) so you build on what they did.

## 1. The daily streak counts **finished** Dailies

Two things were mixed up in prompt 16, and they must be kept apart:

- **The day's try** is taken at the first move, as prompt 16 made it (Stickler, Outta Here). That stays: leaving or
  restarting a started Daily uses up the day's try.
- **The streak** (Keyring, Today strip, `lib/kit/stats.ts`, `lib/kit/keyring.ts`, `lib/kit/progress.ts`) advances only
  for a Daily **played to the end, won or lost**. An entry marked unfinished (`left: true` in Outta Here, `open` in
  Stickler, or whatever each game uses) keeps the day's try but does **not** keep the streak going.

Check every game's daily entry, not just these two, so that no game's unfinished entry counts as played for the streak
(or for "N of 16 dailies" in the Today strip). The Keyring's line "Finish any game's daily to keep it going" is then
true; leave it. Add unit tests: a finished Daily extends the streak, an abandoned one doesn't, and a replay the same day
changes nothing.

## 2. Every restart that would lose progress asks first

The collection's navigation standard: confirm before losing progress. So:

- **Don't Crater:** the pause menu's "Restart flight" must ask too, with the same dialog R uses, when the flight has
  started and not ended. Before the first move and on the results, it restarts at once (as now).
- **Outta Here** already asks on every path; check it follows the same rule (no question before the first move or on
  the results) and change it only if it doesn't.
- Check the other games' pause-menu "Start again" items against the same rule and list what you find in the report.
  Fix only Don't Crater and Outta Here here; anything else goes in the report for the owner.

## 3. A full Keyring grows more rings

The Keyring page hangs every earned keycap on one ring. Past about 30 caps they cover each other (prompt 16's
`keyring-40-*.png`), and there are 260 to earn. Make it grow like a real, crowded bunch of keys:

- **One ring holds up to 30 caps.** The 31st starts a second ring, the 61st a third, and so on.
- The rings hang **side by side on one short chain or clip**, overlapping a little like real split rings, all of them
  spinning together when dragged. The first ring stays where it is now; later rings hang behind and to the side, a
  little smaller, so the newest caps are still easy to find.
- Each ring keeps its own physics and spread (`spreadFor` in `ring-physics.ts`), so caps on one ring never tangle with
  another ring's.
- Caps go on rings in the order they were earned (oldest on the first ring), so a player's ring doesn't reshuffle when
  a cap is added.
- Check the layout at 1280×720 and 1920×1080 with 10, 40, 90 and 260 keycaps: the rings must fit beside the level panel
  without overlapping it. Light and dark, drawn in code (no raster), reduced motion honoured (no spin without a drag).
- Performance: 260 caps must not drop the page below a smooth frame rate; draw far rings more simply if needed.

## 4. Efficiency (the owner's standing rules)

- At most 8 worker threads, one heavy job (build, Playwright, full test suite) at a time. The laptop also runs other
  sessions; keep it light.
- While working, run only the tests of what you changed. Run `npm run check` **once** at the end. If a simulation test
  outside these folders fails only on time (as three did in prompt 16), rerun it alone; if it passes alone, note it.
- Screenshots only for §3: the Keyring with 40 and 260 caps, light and dark, at 1280×720, taken once after the work, in
  `E:\Projects\BASIC Programs\Porting\_review\16b\`. No series, no video.
- Dev server on port 3210, Playwright on 3211.

## 5. Finish

1. Update `docs/PROGRESS.md` and the affected games' docs only where behaviour changed.
2. Add this prompt's row to `prompts/README.md` as Done.
3. **Commit and push** (the owner has asked for this): one commit per section, then `git push origin master`. Never add
   `AGENTS-CLAUDE-UPDATE-PROPOSAL.md`.
4. Write `E:\Projects\BASIC Programs\Porting\_review\16b\REPORT.md`: what changed, what was already right, the other
   games' restart findings, the commits, and the token cost per section.
