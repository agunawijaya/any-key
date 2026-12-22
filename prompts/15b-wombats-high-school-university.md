# Prompt 15b — Wombats & Other Problems: High School and University

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after 15 is committed. Own folders
> (`lib/wombats/`, `components/wombats/`, `docs/wombats/`, their tests). Can run in parallel with prompts in other
> game folders. Recommended: Claude Opus 5.5, effort xhigh. Estimated cost: $70–110.
> **Owner checkpoint** after stage 1 (§5). Stop there and wait.

## 0. Read first

`CLAUDE.md`, the builder skill, `docs/wombats/` (ARCHITECTURE: the generator model; NOTES: 15's report, the samples,
the owner's comments at 15's checkpoint), prompt 15 in full (its rules all hold here: well-posed problems, story
worlds, rich variety, the four help layers, independent checking, efficiency). This whole prompt.

**First, four small carry-overs from 15** (the architect's review of its stage 2):
- Sample 20 (the quay shortcut) draws a *lake shore* for a harbour quay wall: a prop that doesn't match its story.
  Check every frame's props against its world and story text (add it to `check:wombats`).
- Step results still show three decimals where `tidy.ts` promises two (`70 + 50 − 86.02 = 33.977 m`): one rounding
  rule for every number in a step, the inputs and the result alike.
- NOTES.md still lists the four "Open questions for the owner" that were answered at 15's checkpoint: replace them with
  the answers.
- The hero frames predate the story-props fix: re-shoot the Middle School ladder frame so it shows the ladder and the
  wall.

## 1. Scope

The **High School** and **University** levels from prompt 15's table, built on the existing engine, book and help.
Extend the engine only where these levels need it (symbolic steps, expressions as answers, graphs), with an ADR.

## 2. The two examples the owner gave, built first

- **The welded plate.** A welder holds one corner of a rectangular plate at a high temperature. Pose it so it is
  answerable at each level it appears: at High School as steady conduction along a bar (linear temperature drop, the
  far end held at air temperature); at University as a fin with heat loss to the air (`T(x) = T∞ + (T0 − T∞)
  cosh(m(L − x)) / cosh(mL)` or the long-fin exponential), or as transient heating with a stated time and the
  material's diffusivity, solved numerically by the checker. The story states every number a solver needs. The
  diagram shows the plate with a heat gradient from the weld, the far corner marked.
- **The pipe.** Water flows through a pipe of stated diameter at a stated mean speed (laminar, the Reynolds number
  given or computed and checked below the limit): the speed at the centre (twice the mean), at the wall (zero, no
  slip), at a given radius (`v(r) = vmax (1 − r²/R²)`), and the flow rate. The diagram shows the cross-section and the
  parabolic profile. The worked solution says why the wall speed is zero.

## 3. Variety and quality bar

Each topic gets several generators, each with at least four story frames across the story worlds, the question asked
several ways, distractors, and multi-step chains (two to four steps at University). Problems read like good textbook
problems with a story, never a bare formula in disguise. Numbers realistic (real material constants from a small,
cited table in `lib/wombats/data/`, with the source named). Units SI, with conversions where the topic teaches them.

## 4. Correctness, independently checked

The stakes are higher here: a wrong physics or calculus answer teaches something false. For every generator,
`check:wombats` solves thousands of seeded problems **by a second, independent route** (numerical integration or
differentiation, an ODE stepper, a direct simulation, or the closed form computed separately), and checks each
worked solution's steps reproduce the answer. A **separate reviewing agent** that did not write the generators reads
a sample of 40 problems with their solutions (10 per level-topic group at random) and reports any error, ambiguity or
implausible number; fix everything it finds before the checkpoint.

## 5. Stages

1. **Stage 1**: the two examples above and about a third of the generators of each level; the diagram types they
   need (graphs with shaded areas, vectors, circuits, force diagrams, heat gradients, flow profiles); the guided walk
   and worked solutions working on them. **Hero frames** in the real game screen (the welded plate and the pipe, light
   and dark; a calculus problem with its graph; a guided walk mid-step at University). **Twenty sample problems** with
   worked solutions in NOTES.md for the owner, and the reviewing agent's report. Then **stop for the owner**.
2. **Stage 2**: the rest of both levels, the keycaps that belong to them, placement and adaptive play across all four
   levels, docs, tests, the full check once.

## 6. Efficiency, parallel rules, report

As prompt 15 §10 and §13: Opus designs and reviews, subagents write generators and tests in bulk, at most 8 worker
threads and one heavy job at a time, the game's own tests while working, the full check once at the end, only the
screenshots needed, token cost per stage in NOTES.md. Playwright on 3223. No commits, no pushes. Report: generators per
topic, variety numbers, independent-check results, the reviewer's findings and fixes, hero frame paths.
