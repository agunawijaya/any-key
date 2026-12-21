# Prompt 15 — Wombats & Other Problems (from `wombat.bas`, Michail Potts, Creative Computing, October 1981)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. A new game in its own folders. Can run in
> parallel with prompts in other game folders (§13). Recommended: Claude Opus 5.5, effort xhigh.
> Estimated cost: $80–120. This prompt builds the engine, the whole game and the **Primary** and **Middle School**
> levels; prompt 15b adds **High School** and **University**.
> **Owner checkpoint** after stage 1 (§11). Stop there and wait.

## 0. Read first

`CLAUDE.md`, `AGENTS.md`, the builder skill; `../src/wombat.bas` in full; one recent game's folders for the house
conventions (manifest, kit, docs, Hall card); this whole prompt. **Take before you build**: the kit (keyring,
achievements, daily seed, saves, stats, appearance, share), a terminal for the 1981 mode (`lib/over-short/terminal.ts`,
`lib/mugwump-co/msbasic.ts` for Microsoft BASIC's `RND`), the Book hall's page-turn idea, and any existing
illustration helpers. Record in NOTES.md what was taken from where.

## 1. The original (verify against the listing; record it in ORIGINAL-ARCHITECTURE.md)

*WOMBATS — a word problem generating program*, by Michail Potts, Creative Computing, October 1981; adapted to the
IBM PC by Patrick Leabo. It writes word problems **with the player**: it asks "What do I call you?", the name of a
person, "a he or a she?", the name of an object, then builds a little story ("Last Monday, Sienna invented a machine
that makes wombats...") and asks the answer. Choose the operations (+, −, ×, ÷) and the largest number (up to 443);
"0" plays the default (all four, up to 9, five set objects: snail, bookend, wood stove, rocking chair, tractor).

- **The nonsense detector**: a word with too few vowels for its length is "nonsense"; more than 16 letters is "too
  long for my menory"; a person's name must start with a capital ("...a CAPITAL letterl").
- **The help** after a wrong answer: "What number do you start with?", "What is the second number?", "add,
  subtract, multiply, or divide?" with the key words of the story as the clue ("The clue: ... more"), then the sum
  itself. Three tries without help, then help.
- **The inventory**: after ten problems, a report framed in `%%%%`: each problem as `objects: N1 op N2 = answer`,
  with a code for where the player went wrong, then "has gotten N right, M wrong, for a score of P%", "very" over
  95%, "WELL DONE" over 90%.
- Its quirks and bugs, kept only in the 1981 mode and documented: divisions that can come out fractional; the
  "Bill, big brother" story; "flying soucer"; dead code (the "Greedy child!" line); "I never heard of ..." for an
  unknown object.

## 2. The game: what it is

**Wombats & Other Problems.** A storybook that writes maths problems with you. You give the names and the things;
it writes the story, draws it, and asks the question. It is all in English.

It goes from **Primary school to University**: the four operations at the start, and up to algebra, geometry,
physics and calculus at the top, with longer stories. Two examples of the top end the owner gave, which must be
possible:
- *A welder heats one corner of a rectangular steel plate to 1,200 °C...* — posed so it is answerable: the
  generator states what a solver needs (the material's conductivity, the time, the air temperature, or a simplified
  model such as steady conduction along a fin with heat loss) and asks the temperature at the far corner.
- *Water runs through a pipe 50 cm across...* — laminar flow: the speed at the centre is twice the mean, and at the
  wall it is **zero** (no slip). Answers that surprise like that are the game's best moments.

**Every problem must be well posed**: enough data for exactly one correct answer, physically plausible numbers,
consistent units. A problem a teacher would mark as unanswerable is a bug.

## 3. The problem engine

Problems come from **generators written in code**, never from a language model at play time (the game is offline;
a model could invent wrong physics). Each generator holds:
- a **relation** (e.g. `v(r) = vmax (1 − r²/R²)`, `A = l·w`, `x = v·t + ½at²`), solved by code;
- **which quantity is asked** (any unknown of the relation, so one relation gives several problems: find the area,
  or the width from the area, or the time from the distance);
- **story frames** (several per generator) with slots the player fills (names, objects, places, materials) and slots
  the generator fills (numbers, units, settings);
- **number ranges** per level, chosen so answers come out clean where the level needs it (whole numbers in Primary)
  and realistic where it doesn't;
- **units** and the conversions the level teaches;
- **the solution**: the steps, as data (§5);
- **common mistakes** it can recognise (§5);
- **a diagram** drawn in code (§7).

**Rich, never boring** (the owner's requirement). Build for variety from the start:
- **Story worlds**, each with its own cast, objects, places and verbs: a bakery, a construction site, a farm, a space
  station, a school, a hospital, a harbour, a music hall, a kitchen, a garage, a rainforest, a football pitch, a
  market, a laboratory, a circus. Generators draw their frame from a world, so the same relation reads differently in
  each.
- **Several frames per generator** (at least four), and the question asked several ways (how many, how much longer,
  how far, what fraction, by how much did it change).
- **Distractors** from Middle School up: a fact in the story that isn't needed, as real problems have.
- **Multi-step** problems from Middle School up: two or three linked steps (find the speed, then the time).
- **The original's humour** kept: the player's names and objects go in, and the absurd stays (a steel plate shaped
  like a wombat; a seed packet for door knobs). The 1981 objects (apple, peanut, wing nut, ballet slipper, sharp
  pencil, red flower, wombat, sea urchin, door knob, doll shoe) all appear.
- **No repeats**: a memory of recent problems so the same generator and frame don't come back too soon; a variety
  check (§10) proving each generator yields many distinct problems.

**Player words**: keep the original's spirit (names, a he or a she, objects), with a modern, kind nonsense
detector (the 1981 rules only in the 1981 mode). Offer suggestions from the object library (§7) as the player types;
an unknown word is still accepted.

## 4. Levels and topics

| Level | Topics (this prompt builds Primary and Middle School; 15b the rest) |
|---|---|
| **Primary** | The four operations (the 1981 problems), place value, money and change, time and timetables, simple fractions, measuring (length, mass, capacity), sharing and grouping, simple patterns |
| **Middle School** | Fractions, decimals and percentages (discounts, interest, mixtures), ratio and proportion (recipes, maps, speed), negative numbers (temperature), simple equations, perimeter, area and volume, angles, Pythagoras, averages and simple probability, unit conversion |
| **High School** (15b) | Linear and simultaneous equations, quadratics, exponentials (growth, decay), sequences, trigonometry, circles, vectors, kinematics, forces, energy and power, heat, waves, electricity, probability and statistics |
| **University** (15b) | Calculus (rates of change, optimisation, related rates, areas, volumes of revolution, simple differential equations: cooling, decay, population), fluid mechanics (pipe flow, Bernoulli, continuity), heat transfer (conduction, fins, Newton cooling), mechanics (projectiles with drag, oscillation), linear algebra and probability basics |

**Choosing the level**: the player picks a level, or takes a short **placement** (about eight problems rising in
difficulty) and plays **adaptive**: difficulty moves up after a run of right answers and down after struggles,
within and across levels, shown honestly as a level meter. A **topic picker** lets a player (or a parent or teacher)
narrow to chosen topics, as the original let you narrow to chosen operations.

## 5. Answers, hints, the guided walk, the worked solution

The owner asked for explanations and for guiding the player to the right answer. Four layers, each optional:

1. **Hints**, one at a time, before answering: a nudge that doesn't give the answer away ("What changes between the
   centre and the wall?").
2. **The guided walk**: the 1981 help, generalised. The game asks the player to find each step themselves and checks
   it: *What do you know?* (pick or type the given quantities) → *What are you asked for?* → *Which relation
   connects them?* (choose from a few, with the key words of the story highlighted, as the original pointed at
   "more" and "in each box") → *Put the numbers in* → *Work it out*. A wrong step gets a short reason and another try.
3. **The worked solution** (the *pembahasan*): after any answer, right or wrong, the full solution written out step by
   step, the diagram annotated with the numbers, the units carried through, and one line on the idea behind it.
4. **Mistake diagnosis**: each generator knows the usual wrong answers and what causes them (used the diameter for the
   radius; forgot to convert minutes to hours; added instead of multiplied; dropped the square). A wrong answer that
   matches one says so kindly and points to the step ("Close: that's what you get with the diameter. The formula
   wants the radius.").

**Answers**: a number with its unit (the unit chosen from a short list or typed), fractions where the level uses them,
and multiple choice where an expression is asked. A tolerance fit for the level (exact in Primary; about 1% where
rounding is natural), stated on the question.

## 6. Modes

| Mode | What it is |
|---|---|
| **Story Time** | Ten problems at your level (or adaptive), then the **inventory** in the 1981 style, modernised: each problem, what went well, where the help was used, the score, "WELL DONE" over 90% |
| **Practice** | Endless problems on chosen topics, with the guided walk always offered |
| **Daily Story** | Five problems a day, the same for everyone at each level, shareable (`Wombats · Daily #12 · Middle School · 5/5 · no hints`) |
| **The Sticker Album** | Every object and world you meet becomes a sticker; pages to complete |
| **1981** | The original program on a terminal, as it ran, quirks and all |

## 7. Art direction

**Decided, one style, the best it can be:** a hand-illustrated storybook. Textured paper, ink and watercolour drawn
in code, one problem per spread, a page turn to the next (take the Book hall's approach: a blank turning sheet, so
nothing measures itself mid-rotation). Light and dark both designed: a book on a sunny table; a book read under a
bedside lamp.

- **The story page** draws the scene: the people (code-drawn characters, varied), the place (from the story world),
  and **the objects, counted out** (seven wombats are seven wombats) where the numbers are small enough to show,
  grouped in boxes, rows or bags for multiplication and division, so a Primary problem can be seen before it is
  solved.
- **The object library**: about 80 code-drawn objects to start, the 1981 ten included, each recognisable (the
  owner rejects lazy shapes), each with a small idle animation. An unknown typed object appears as a wrapped gift box
  with the word on its tag.
- **The diagram page** from Middle School up: a clean technical drawing in the book's ink (a plate with the weld
  point and a heat gradient; a pipe's cross-section with its velocity profile; a triangle with its sides; a graph
  of a function with the area shaded), labelled with the problem's numbers, which the worked solution annotates
  step by step.
- The 1981 mode: an IBM PC 80-column text screen, `COLOR 7,0`, as `wombat.bas` set it.

Zero raster art: everything drawn in code.

## 8. Gamification

About 12 keycaps through the Keyring, e.g. *Ten for Ten*, *No Help Needed*, *Nonsense Detected* (the 1981 detector
rejects your name), *Wombat Whisperer* (the album complete), *Climber* (rise a level in adaptive play), *Every
World* (a problem in each story world), *Zero at the Wall* (solve the pipe problem; in 15b), one or two secret.
Stats per topic (accuracy, hints used, the walk used), streaks for the Daily.

## 9. Settings

Level (or adaptive), topics, hints and guided walk (offered, on request, off), answer tolerance shown, units (metric
by default, imperial in Primary money and measures as an option), number size for Primary (up to 9 / 99 / 443, the
original's odd limit), appearance, sound, motion. Player preferences, never unlocks.

## 10. Engineering and checks

- Folders: `lib/wombats/`, `components/wombats/`, `app/wombats/`, `docs/wombats/`; game id `wombats`.
- **Generators as data plus small functions**, one file per topic, a registry by level and topic, seeded so a problem
  is reproducible from its seed (the Daily, sharing, tests).
- **`check:wombats`**: for every generator, thousands of seeded problems, each **solved independently** (a second
  solver or direct computation, not the generator's own answer), checked for: one correct answer, numbers in range,
  units consistent, plausible physical values, the worked solution's steps reproducing the answer, each mistake
  pattern producing a different number than the correct one. Plus a **variety report**: distinct problems per
  generator (at least a few hundred), frames and worlds used.
- The 1981 mode against the listing step by step for a few seeds.
- Unit tests for the engine; Playwright (game-scoped config, port **3223**): a Story Time run by mouse and by
  keyboard, a wrong answer through the guided walk, the worked solution, the Daily, the 1981 mode, every exit path.

**Efficiency** (the owner's standing rules): Opus for the art and the generator design; give generator writing in
bulk, tests and docs to Sonnet or Haiku subagents (and to Agy Flash or OpenCode DeepSeek where installed), with Opus
reviewing a sample of each topic's problems for quality and correctness. At most 8 worker threads and one heavy job at
a time. The game's own tests while working, the full `npm run check` once at the end. Only the screenshots needed.
Record the token cost per stage in NOTES.md.

## 11. Stages

1. **Stage 1**: the engine, the Primary generators and about a third of Middle School, the book with the story page
   and the diagram page, the guided walk and the worked solution working on real problems. **Hero frames** in the real
   game screen: a Primary story page with its objects counted out; a Middle School problem with its diagram; the
   guided walk mid-step; a worked solution with the annotated diagram; the inventory; the 1981 screen; light and dark
   where it applies. Also put **twenty sample problems** (Primary and Middle School, with their worked solutions) in
   NOTES.md for the owner to read. Critique yourself (three rounds), then **stop for the owner**.
2. **Stage 2** (after approval): all Primary and Middle School topics, every mode, the album, keycaps, settings,
   sound, docs, the Hall card (light on the GPU: draw only when something changes), tests and the full check once.

## 12. Docs (`docs/wombats/`, Mermaid only)

ABOUT (the original and its author, verified from sources), HOW-TO-PLAY, ARCHITECTURE (the generator model, how to add
a generator), ORIGINAL-ARCHITECTURE, CHANGES-FROM-ORIGINAL, NOTES (the reuse table, the variety report, samples, costs).

## 13. Parallel rules and report

Own folders only, plus the shared files (Hall, manifest, PROGRESS) at the very end, re-reading them first. Shared dev
server http://localhost:3210; Playwright on 3223. No commits, no pushes. Report: generators per level and topic, the
variety numbers, the independent-check results, what was taken from other games, token cost per stage, hero frame
paths.
