# Prompt 08b — Flipwire: the Hidden Circuits campaign

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 08a is committed. Runs alone, or in
> parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort xhigh.
> **Owner checkpoint** after the chapter plan and hero frames (stage 1). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/flipwire/` (engine, solver, board/rule/style interfaces, NOTES), Classic
Wiring and Light Boards, 08a's report if the owner pasted it. This whole prompt.

## 1. Scope

A campaign mode built on the existing board, rule and solver layers, in the Brass Switchboard style. Do not change
the other modes. If an interface needs more, extend it minimally and record an ADR.

## 2. Hidden Circuits

About 30 hand-designed boards in 6 chapters, each chapter adding one new idea the player must discover from the
behaviour alone (no rule text up front; the chapter title is the only hint):

| Chapter | New idea |
|---|---|
| 1. Pairs | Each switch has one hidden partner on a row of 6–10 |
| 2. The Ghost | Some partners are hidden switches off the panel; the player finds and "maps" them |
| 3. Echo | Pressing the same switch twice in a row uses a second wiring (the 1973 quirk, made deliberate) |
| 4. Rings | Switches in a ring; wiring may cross the ring |
| 5. Webs | Grids where a switch has two or three hidden partners |
| 6. Mixed | Visible neighbour rules plus hidden wires on the same board; the finale combines everything |

- Every board is solvable; the solver sets par; medals for par, par+2, any solve. Proving every board solvable
  and its par is part of `check:flipwire`.
- The notebook carries over: proven wires stay revealed, suspicions stay pencilled, so deduction is visible.
- A "Circuit Diagram" page per chapter collects the fully revealed wiring of every solved board, drawn as an
  engineering diagram in the active style.
- Chapter progression is story pacing; all of chapter 1 is open at once, and later chapters open when the previous
  chapter's last board is solved.

## 3. Art, sound, achievements

Brass Switchboard, light and dark. Signature moments: a ghost switch materialising for the first time in chapter 2;
the echo wiring shown as a second, differently coloured wire set that appears only on a repeat press; a web
lighting up across a grid on solve. Reduced-motion versions; 60 fps at 1920×1080. About eight new achievements
(e.g. one per chapter completed, All Gold, Diagram Collector).

## 4. Tests, docs, workflow

Stage 1: the chapter plan (board list with the idea each teaches and its par) plus hero frames (the echo wiring
revealed, a solved web; light and dark; five critique rounds); stop for the owner. Then build, test, critique (≥3
rounds). Checks in `check:flipwire` for every campaign board; Playwright on port **3218**; screens in
`npm run shots`. Update the six docs, the manifest's modes and stats at the very end, and the PROGRESS row.

## 5. Parallel rules and report

Kit owner: none. Touch only the game's folders, docs, manifest and `check:` script (shared files at the very end,
re-reading first). Shared dev server http://localhost:3210; Playwright on 3218. No commits, no pushes. Report as in
08a §13.
