# Prompt 10b — Ten Turns in the Pit: the real-time Arena play style

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 10a is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after a playable feel prototype and hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/ten-turns/` (engine, rabbit models, play-style and style interfaces, NOTES),
Classic and Tactics, 10a's report if the owner pasted it. This whole prompt.

## 1. Scope

The third play style, **Arena**, behind the existing interfaces, in the Storybook style. Do not change Classic or
Tactics. If an interface needs more, extend it minimally and record an ADR.

## 2. Arena

Real time. The player runs freely (analogue movement, 8-way keys or mouse-follow) inside the round pit; survive
**ten pounce rounds** (about 60–90 seconds, not ten turns).
- **Telegraphs.** Before each pounce the rabbit crouches, its ears flatten and a shadow target appears where it will
  land; reaction windows shrink as the round count rises. Chained pounces keep the 1970s spirit: after a pounce the
  chance to chain is shown by the pip row, and chained pounces come faster.
- **Player tools:** a short dash with a cooldown; the burrows and carrots from Tactics appear on some arenas.
- **Rabbit varieties** (from the Tactics roster): Jumper, Stalker, the clever one that leads its target.
- **Modes inside Arena:** Survival (ten rounds), Endless (how many rounds can you last), Daily Arena (seeded).
- **Feel:** input latency under one frame, coyote time on dashes, generous hitboxes on the player's side; tune with
  playtests by bot and record numbers in NOTES.md.
- Difficulty: reaction window, chain odds, rabbit speed. Accessibility: a slower game-speed setting.

## 3. Art, sound, achievements

Storybook style, light and dark. Signature moments: the shadow target blooming under the player, a near miss with a
whoosh of fur and a slow-motion frame, a dash through the rabbit's legs. Reduced motion: no slow motion or shake.
Sound: rising tension bed per round, dash whoosh, near-miss sting. About six new achievements (e.g. Close Shave, Ten
Rounds, Endless 25, Dash Master, Never Dashed, Daily Arena).

## 4. Tests, docs, workflow

Stage 1: a playable feel prototype (plain pit, one rabbit) plus hero frames (the shadow target, a near miss; light
and dark; five critique rounds); stop for the owner. Then build, critique (≥3 rounds). Checks in `check:ten-turns`:
a bot with human-like reaction time survives Normal at a target rate you justify; Endless difficulty curve sane.
Playwright on port **3220**: Arena by keyboard and mouse, pause mid-pounce, every exit path; screens in
`npm run shots`. Update the six docs, the manifest's modes at the very end, and the PROGRESS row.

## 5. Parallel rules and report

Kit owner: none. Touch only the game's folders, docs, manifest and `check:` script (shared files at the very end,
re-reading first). Shared dev server http://localhost:3210; Playwright on 3220. No commits, no pushes. Report as in
10a §13.
