# Wombats & Other Problems: how the rebuild works

The game is a problem engine with a storybook on top. The engine, in `lib/wombats/`, is plain TypeScript with no
React in it: a **generator** writes one problem as data (story, question, relation, steps, mistakes, picture) from a
seed; an independent **solver** proves the problem has the answer it claims; and small modules mark answers, run the
guided walk, keep the score, move the difficulty ladder and plan the Daily. The book, in `components/wombats/`, draws
that data: a spread per problem, a page turn between them, and a menu, an album and an inventory around them. The
1981 program is a separate pure state machine, `lib/wombats/terminal1981.ts`, with its own terminal screen.

A problem is reproducible from three things: the generator id, the frame and the seed. Everything else (the world,
the numbers, the order of the walk's choices) is drawn from forks of that one seed, so the Daily, sharing and every
test can make the same problem again.

## Folder map

| Folder | What lives there |
|---|---|
| `lib/wombats/` | The engine: types, authoring helpers, generate, solve, walk, answer, session, ladder, daily, words, worlds, objects, units, numbers, asides, tidy, registry, manifest, progress, and the 1981 engine |
| `lib/wombats/generators/<level>/` | One file per topic; each exports its generators: `primary/`, `middle/`, `high/`, `university/` (a big topic splits into helper files beside its topic file) |
| `lib/wombats/oracles/<level>/` | High School and University only: one file per topic, a second road to every answer, keyed by generator id. `numeric.ts` holds the numerical tools. Never imported by the game |
| `lib/wombats/data/` | `materials.ts`: the cited table of material constants the science stories state |
| `components/wombats/` | The game: `Wombats.tsx` (the screens), the menu pages, the inventory, the level meter, the sound |
| `components/wombats/book/` | The open book: `Book`, `ProblemSpread`, `Scene`, `Diagram`, `StoryText`, `Walk`, `Solution` |
| `components/wombats/art/` | The drawing kit and everything drawn with it: ink, objects, props, people, backdrops |
| `components/wombats/lab/` | The lab and hero-frame pages, for judging the art |
| `components/previews/WombatsPreview.tsx` | The Hall card |
| `app/wombats/` | The route, `lab/` and `hero/` |
| `scripts/` | `check-wombats.ts`, `check-wombats-1981.ts` |
| `tests/` | `unit/wombats*.test.ts`, `e2e/wombats.spec.ts`, `fixtures/wombats-1981.json` |

## Module map

```mermaid
flowchart LR
  subgraph engine["lib/wombats (no React)"]
    types["types.ts<br/>Problem, Generator, Quantity, Step"]
    author["author.ts<br/>para, quantity, step, castFor"]
    words["words.ts<br/>player words, grammar"]
    worlds["worlds.ts<br/>15 worlds"]
    objects["objects.ts<br/>object library"]
    units["units.ts + numbers.ts<br/>units, formats, evaluate"]
    asides["asides.ts<br/>distractor facts"]
    gens["generators/primary, middle,<br/>high, university"]
    oracles["oracles/high, university<br/>a second road to the answer"]
    registry["registry.ts<br/>topics + all generators"]
    generate["generate.ts<br/>makeProblem, chooseNext"]
    tidy["tidy.ts<br/>round what the player reads"]
    answer["answer.ts<br/>mark, tolerance, text"]
    walk["walk.ts<br/>guided-walk stages"]
    session["session.ts<br/>runs, records, tally"]
    ladder["ladder.ts<br/>rungs, placement"]
    daily["daily.ts<br/>five pages a day"]
    progress["progress.ts<br/>save store"]
    solve["solve.ts<br/>independent solver"]
    t1981["terminal1981.ts<br/>the 1981 program"]
  end
  subgraph checks["scripts and tests"]
    check["check-wombats.ts"]
    check81["check-wombats-1981.ts"]
  end
  subgraph ui["components/wombats"]
    shell["Wombats.tsx<br/>screens"]
    menus["Menu, CastPage, PracticePage,<br/>DailyPage, Album, SettingsPage"]
    story["StoryTimeScreen<br/>Inventory, LevelMeter"]
    book["book/<br/>Book, ProblemSpread, Scene,<br/>Diagram, StoryText, Walk, Solution"]
    art["art/<br/>ink, objects, props,<br/>people, backdrops"]
    term["Terminal1981.tsx"]
  end
  author --> gens
  words --> author
  worlds --> author
  objects --> author
  units --> author
  asides --> gens
  gens --> registry --> generate
  generate --> tidy
  generate --> session
  session --> ladder
  registry --> daily
  answer --> story
  walk --> book
  session --> story
  progress --> shell
  generate -. solved again by .-> solve
  solve --> check
  oracles --> check
  gens --> check
  t1981 --> check81
  t1981 --> term
  shell --> menus
  shell --> story
  story --> book
  book --> art
  shell --> term
```

## The generator model

A generator (`Generator` in `types.ts`) is data plus one function:

| Field | Meaning |
|---|---|
| `id` | `<level>.<family>.<name>`, for example `primary.multiply.groups`. Unique; the id is part of a problem's identity |
| `level`, `topic` | Where the registry files it; `topic` is one of the ids in `registry.ts` |
| `title` | The page's running head ("Equal groups") |
| `frames` | Frame ids, at least four. A frame is one way of telling the same relation: a different opening, different verbs, a different shape of story |
| `worlds` | The story worlds the generator suits; absent means all fifteen |
| `frameWorlds` | Frames that name a particular place ("the quay", "the barn") and so only fit some worlds |
| `make(ctx, frame)` | Writes a `Draft`: everything about the problem except the id, seed and world, which the engine stamps |

`makeProblem` (`generate.ts`) makes one problem: from the seed it forks a stream for the frame, the world and the
`make` call, runs the generator, then `tidyDraft`, then fills the unit choices, and stamps the id
(`generator/frame/seed`), the level, topic, world and the scene's defaults. The `MakeContext` hands the generator its
seeded `rng`, the world, the player's words, Primary's chosen number size (9, 99 or 443), the currency, metric or
imperial, and the asides met recently.

### What a draft holds

- **Quantities** (`Quantity`): every number in the problem, with an id, a label (how the walk names it), a value, a
  unit and a **role**.

  | Role | Meaning |
  |---|---|
  | `given` | Stated in the story and needed |
  | `distractor` | Stated in the story but not needed (an aside) |
  | `between` | Worked out on the way, in a multi-step problem |
  | `asked` | The answer. There is exactly one |

- **The relation as residual equations** (`Equation`): `says` is the equation as the book reads it aloud ("total =
  first + more"), `vars` the quantity ids it joins, and `residual` a function that is zero when the equation holds,
  for example `v.total - v.first - v.more`. Writing it as a residual rather than as "the answer is..." is the whole
  point: the same equation can be solved for any unknown, and the checker's solver does so without ever seeing the
  generator's own arithmetic.
- **The story and the question**, as paragraphs of marked runs, written with the `para` template (below).
- **Relations** (`RelationChoice[]`): the right way of putting it plus at least two plausible wrong ones, each wrong
  one with a short reason. These are the walk's third stage.
- **Steps** (`Step`): the worked solution as data. `say` is the sentence, `work` is arithmetic as the reader sees it
  ("12 × 4"), `value` and `unit` its result, `finds` the quantity it works out. The last step finds the asked
  quantity. `work` is parsed by `evaluate` (`numbers.ts`), a small recursive-descent reader for numbers, `+ − × ÷ ^`,
  `√( )`, brackets, `%` and a time of day such as `9:30 am`; it never uses `eval`.
- **Mistakes** (`Mistake`): a wrong number a player could really type, what it means and what to do instead, and the
  index of the step where it goes wrong.
- **Hints, idea, keyWords**: nudges (at least one in Primary and two above), one line on the idea, and the words of the
  story the walk lights up.
- **The answer** (`Answer`): a number with its unit, its **form** (`whole`, `decimal`, `money`, `clock`, `fraction`
  or `signed`), its **tolerance** (`exact`, `relative` or `absolute`; Primary is always exact) and the units to
  offer; or a multiple choice.
- **The scene** (`Scene`): the people, the counted `groups` of objects and how they are arranged (`loose`, `row`,
  `boxes`, `bags`, `cans`, `holes`, `plates`, `shelves`), a caption, keepsakes the story mentions, and `props`, the
  things the picture needs for the problem to make sense (a ladder against its wall, a tent and its rope). The names
  of the props are the closed list `PROP_KINDS` in `types.ts`.
- **A diagram** (`Diagram`), a tagged union of seventeen small drawings (bar, number line, clock, coins, fraction,
  measure, pattern, rectangle, triangle, box, angle, ratio, percent, thermometer, map, circle, L-shape). Labels carry
  a `ref`, the id of the quantity they show, so the worked solution can light and fill them step by step.

### Frames, worlds, the cast

A world (`worlds.ts`) is a setting: a name, an "at the bakery" phrase, four places, three cast members with roles,
past-tense doings, containers that hold equal groups, and moments that start a story. A generator reads the world
through `worldOf(ctx.world)`, so the same relation reads as loaves in a bakery and bolts on a building site.

`castFor(ctx)` (`author.ts`) builds the people and things of a story: a friend from the player's words, two locals from
the world, and a **thing**, which is the player's about half the time (as the 1981 program used the player's objects
in some stories and its own in others) and the world's the rest. It returns `Character`s with the grammar to talk about
them (`they`, `their`, `does`, `ask`), so a story written once reads right for he, she and they.

### Authoring vocabulary

The helpers in `author.ts` keep a generator reading like the problem it makes.

```ts
para`${c.friend.run} bought ${given(first, things(a, c.thing).join(""))} ${w.at}.`
```

| Helper | What it does |
|---|---|
| `para` | A template tag for a paragraph; numbers print with separators, arrays of runs splice in |
| `given(q, text?)` | A number the story states, marked with the quantity's id so the walk can find it |
| `key(text)` | A key word the walk lights up ("more", "in each") |
| `mine(text)` | A word the player chose (set in handwritten blue) |
| `asked(text)` | The thing the question asks for (underlined) |
| `quantity`, `equation`, `step`, `mistake`, `relations` | One-line builders for each part of a draft |
| `distinctMistakes`, `sensibleMistakes`, `nearMistakes` | Keep a mistake only if it differs from the answer and the others, and a player could plausibly type it (the same sign, within forty times the answer, or a power of ten away) |
| `things(n, thing)`, `nounFor`, `arrangementFor` | Counts in English; how a container maps to an arrangement |
| `withAside`, `pickAside` (`asides.ts`) | Drop a distractor fact into a story |

### Asides

An aside is a true fact the story mentions and the question never needs ("A small crowd of 18 people stopped to
watch."). `asides.ts` holds about three dozen small writers, each a sentence around one number with a unit and a
range. A problem records the asides it used, and the variety memory passes over recent ones, so a run of problems
doesn't keep telling you how long the whole business took. An aside becomes a quantity with role `distractor`, which
the walk's first stage offers as a fact that is true but not needed.

### Number sizes and plausibility

Primary reads `ctx.numberSize` (9, 99 or 443, the 1981 program's own odd ceiling); Middle School ignores it. In
adaptive play the ladder sets it from the rung. Whole answers in Primary are exact; where a level rounds, the
generator sets a relative or absolute tolerance and `places`, and the question says how close counts.

## How to add a generator

1. **Choose the file.** Open `lib/wombats/generators/<level>/<topic>.ts`. A new topic needs three things: a `Topic`
   entry in `TOPICS` in `registry.ts` (id, level, title, blurb), a new file that exports an array of generators, and
   its spread into the level's `index.ts`. The topic picker shows only topics that have a generator.
2. **Write the generator.** Give it an id of the form `<level>.<family>.<name>`, a `level`, a `topic`, a `title` and at
   least four `frames`. If a frame names a place, list the worlds it suits in `frameWorlds`; the checker fails a story
   that wanders into another world's places.
3. **In `make(ctx, frame)`, draw the numbers** with `ctx.rng` (`between(rng, min, max)` for a range). Choose them so
   the answer comes out clean for the level (whole in Primary) and the values are plausible: a ladder's foot sits
   a quarter to a half of its height from the wall, not five times. Primary honours `ctx.numberSize`.
4. **Build the cast** with `castFor(ctx)` and the setting with `worldOf(ctx.world)`.
5. **Declare the quantities.** One `quantity(id, label, value, unit, role)` per number. Mark the answer `asked`. Add a
   distractor with `withAside` if the level calls for one (Middle School and up). A multi-step problem declares its
   intermediate results as `between`.
6. **Write the relation as residual equations**, one per link in the chain. The solver can resolve a chain one
   unknown at a time, so each equation should have exactly one unknown once the earlier ones are known. If an
   equation has two roots in range (a square, say) and only one is meant, the generator's quantity must be unsigned
   so the solver can rule the other out; otherwise the checker reports the problem as ambiguous.
7. **Write the story** with one `para` per paragraph for each frame, and the question. Use `given` on every stated
   number (the checker fails a quantity the story never states), `key` on the words that signal the operation, and
   `asked` on the thing asked for.
8. **Write the walk's relations** with `relations(right, [wrong, why], ...)`: one right, at least two wrong, each wrong
   one with a reason a child can follow.
9. **Write the steps.** Each `work` must evaluate to its `value`; the checker evaluates it itself. Use rounded numbers
   a player would write. Multi-step problems have one step per `between` quantity, and the last step finds the asked
   quantity.
10. **List the mistakes** the way a real slip goes (the diameter for the radius, a unit not converted, the operation
    swapped), each with its step index, wrapped in `sensibleMistakes` or `nearMistakes` so that implausible ones drop out.
11. **Write the hints, the idea and the key words.** Primary needs one hint; every other level two.
12. **Set the answer**: value, unit, form, tolerance, and `places` if the question names a rounding. Leave `units`
    empty to let the engine offer the right unit and its neighbours.
13. **Draw the page.** Give the scene counted `groups` where the numbers are small enough to show (the four-operations
    file counts out up to 24 things in a row and 64 in groups) and a caption where they are not, or `props` for problems
    that need a drawn situation. Add a `diagram` from the union above if the topic has one, with `ref`s that
    point at real quantity ids. If the problem needs a prop that does not exist, add its name to `PROP_KINDS` and draw
    it in `components/wombats/art/props/` (see Drawing).
14. **Register it** by adding it to its topic file's exported array. The registry spreads each level's arrays.
15. **Check it.** `WOMBATS_SEEDS=500 npx tsx scripts/check-wombats.ts <generator id>` runs just that generator
    (the argument is a prefix). Fix every failure it prints, read a few of the stories it writes in full, then run
    the whole check once.

## The independent solver

`solve.ts` is what makes the checker worth having. It knows nothing about how a generator produced its answer. It
takes the problem's `given` and `distractor` quantities as knowns and the problem's equations, and for each equation
with exactly one unknown it scans for a change of sign of the residual over a wide range (on an asinh grid, so small
and huge answers are both found), closes in on each root by bisection, and records it. It repeats until nothing is
left to solve. A quantity that must be positive (everything not marked `signed`) rules out negative roots. If an
equation has more than one root in range, the problem is not well posed and the solver says so.

When no pending equation has a single unknown (simultaneous equations, a break-even point), `solveBlock` looks for
two or three pending equations in as many unknowns and solves them together by Newton's method (`newton`, with a
Gauss–Jordan `solveLinear` for each step) from 48 deterministic starting points spread over the range, keeping every
distinct solution. More than one in range makes the problem ambiguous, as a second root does.

## Oracles: a second road above Middle School

The solver proves the stated numbers satisfy the stated equations; it cannot tell when the equations themselves are
wrong (a fin formula with a slip in it). For High School and University, where a wrong answer teaches false physics,
every generator also has an **oracle** (`lib/wombats/oracles/<level>/<topic>.ts`, ADR 0038): a function that reads
only the problem's stated quantities (`the(p, id)` in their own unit, `si(p, id)` in SI; both refuse `asked` and
`between` quantities) and reaches the asked value another way. The tools are in `oracles/numeric.ts`:

| Tool | Used for |
|---|---|
| `integrate` (Simpson), `derivative`, `secondDerivative` | Areas, volumes and work where the generator used an antiderivative; rates where it differentiated |
| `bisectRoot`, `extremum` | Searching where the generator solved by algebra: break-even, best dimensions, the time a level is reached |
| `rk4`, `rk4Until` | Stepping an ODE where the generator used its closed form: cooling, logistic growth, drag, draining |
| `shoot` | A fin's boundary-value problem, solved by shooting on the root slope |
| `slabTemperature` | Transient conduction by an explicit finite-difference grid |
| `monteCarlo` | Seeded sampling for areas and chance |

Some oracles simply simulate: a body stepped in small time steps under its forces, crests counted as a wave slides
past, interest applied month by month, a pulse marched to a cliff and back. An oracle returns the asked value in the
asked unit, `{ value, share }` when a numerical method needs a looser agreement (never looser than 0.005), or
`{ choice }` for a choice answer. Oracles never import generator code, and the game never imports oracles.

### What `check:wombats` verifies

`scripts/check-wombats.ts` makes thousands of seeded problems from every generator (2,000 per generator by default,
`WOMBATS_SEEDS` to change it), cycling every frame, every world the frame may be told in, four sets of player
words, the three number sizes, both currencies and both unit systems. Each problem is checked for:

| Check | What fails it |
|---|---|
| **Independent solve** | The solver cannot find an unknown, or finds a different value from the one the problem states |
| **Uniqueness** | More than one root fits an unknown |
| **The asked quantity** | The answer is not the asked quantity, or none is marked `asked` |
| **Steps reproduce the answer** | A step's `work` does not evaluate to its `value`, or does not match the quantity it `finds` (in the right unit), or the last step does not find the answer |
| **Units** | A step in a different dimension from its quantity; an answer unit that is not among the choices |
| **Plausible ranges** | A quantity outside what its dimension allows (a time past about ten years, a speed past 400 m/s, an angle past 360 degrees) |
| **Whole answers** | A "whole" answer that is not whole; a Primary answer that is not exact |
| **Plausible mistakes** | A mistake equal to the answer or to another mistake, pointing at no step, negative where the answer cannot be, written unlike the answer (a fraction of a cent), or more than forty times off and not a power of ten |
| **Rounded numbers** | A number of four or more decimals anywhere the player reads |
| **Props present** | A scene with nothing to count and no props |
| **The walk** | Not exactly one right relation, fewer than three relations, too few hints |
| **The story states every given** | A given or distractor quantity the story never marks |
| **World consistency** | A story told in one world that names another world's places |
| **Text** | `undefined`, `NaN`, double spaces, a space before punctuation, "a" before a vowel, a missing capital or full stop, a question without a question mark |
| **Diagram references** | A diagram `ref` that names no quantity |
| **The oracle** (High School, University) | No oracle for the generator, or the oracle reaches a different value (a part in a thousand unless it asks for a looser share) or picks another option |
| **The printed working** (High School, University) | A step's printed result not what its printed sum gives (within 1%); a later step using an earlier result other than as printed (a number within 0.5% of it but not equal); a last step that lands on a value the book would mark wrong |
| **The step rule** | A number in a step with more figures than the one rule allows: two decimals, or three significant figures below one |
| **Props match the story** | A prop whose words (`PROP_WORDS`, one regular expression per prop) the story and question never use: a lake shore for a harbour quay |
| **Variety** | A generator with fewer than four frames, or fewer than 300 distinct problem texts (half the seed count when fewer seeds are run), or a duplicate generator id |

After the run it prints a variety report: problems, distinct problems, frames and worlds per generator. A distinct
problem is a distinct text; the report is how a generator that varies too little is caught.

Run it with `npx tsx scripts/check-wombats.ts`, optionally with an id prefix (`primary.`, `middle.pyth`). Once the
script is registered in `package.json` it is `npm run check:wombats`.

## Tidying what the player reads

Generators compute in full precision, because the checker needs it, and write steps with whatever number falls out.
`tidy.ts` is the last pass before a problem leaves the engine. `tidyDraft` runs over the story, the question, the
hints, the idea, the relations, every step's `say` and `work` and every mistake's `why`, and rewrites any number with
more than two decimals the way a person would write it (`forReader`: two decimals, or three significant figures
below one). One rule covers every number in a step, the inputs and the result alike. Above Middle School each step's
value is then set to what its printed `work` evaluates to, so a student copying the working gets the book's numbers;
generators write later steps with the earlier results as printed.
Mistakes are rounded the way their answer is written (whole cents for money, the question's decimals for a
decimal), and any mistake that rounds onto the answer or onto another mistake is dropped, because it could not be
told apart. The checker fails on a long decimal that gets past it.

## The variety memory

`chooseNext` (`generate.ts`) picks what comes next from the level, the chosen topics and a memory of the last twelve
problems (`Recent`, kept in the save). It avoids the generators of the last few problems and the topics of the last
two, then the frames already used for the chosen generator, then the worlds already used, and only falls back to
repeating when the pool leaves nothing else. `remember` adds a finished problem. The same memory carries the asides, which
`makeProblem` passes to `pickAside`. Because the choice is seeded by `<run seed>/<page index>`, a page is
reproducible even though what it avoids depends on what came before.

## Marking answers

`answer.ts` marks a typed answer. `readAnswer` (`numbers.ts`) reads the text in the answer's form (money, a clock
time, a fraction, a signed number); an unreadable answer comes back with a hint on how to type it. A typed value is
converted from the unit the player chose into the answer's unit, then compared by `within` under the problem's
tolerance. The verdicts are:

| Verdict | Meaning |
|---|---|
| `right` | Within tolerance, in the right dimension |
| `wrong` with `unitSlip` | The right number in the wrong unit, or a unit of the wrong kind: the book says to check the unit |
| `wrong` with a `mistake` | The value matches one of the problem's known mistakes: the book says what probably happened |
| `wrong` | Anything else |
| `unreadable` | The text could not be read in the answer's form |

`answerText` writes the answer as the book shows it ("$4.05", "3:45 pm", "12.5 cm"), with as many decimals as the
question asked for, or three figures for a tolerance answer. `toleranceNote` writes the "within 1%" line.

## The guided walk

`walk.ts` turns a problem into data the book can show, in the 1981 help's own order of questions:

```mermaid
stateDiagram-v2
  [*] --> know
  know --> asked: every needed fact picked
  asked --> relation: the asked quantity picked
  relation --> fill: the right relation picked
  fill --> work: the step's own arithmetic picked
  work --> fill: the number is right and another step remains
  work --> [*]: the number is right and no step remains
```

`walkStages(problem)` returns one stage each for `know` (the stated quantities, with distractors as wrong options and
the reason why), `asked` (the asked quantity and two others the story already gives), and `relation` (the problem's
relation choices and the key words to light), then a `fill` and a `work` for every step. Options are shuffled with
`createRng(`${seed}/walk`)`, so the walk is the same every time for a given problem. A `fill` offers the step's own
arithmetic and up to two near misses with a reason each: the generator's own `Step.wrong` lines first (wrong ways of
putting the numbers in that a student really writes: the diameter for the radius, degrees in radian mode), then the
operation swapped or the numbers the other way round. Above Middle School a step may carry `show`, a line of algebra
("dA/dx = 120 − 4x", "Re = vD/ν") shown before its arithmetic in the walk and the worked solution.

The arithmetic a step's `work` may contain (`evaluate` in `numbers.ts`): `+ − × ÷ ^ √ ( )`, `π` and `e`, implicit
products ("2π", "3x"), `sin cos tan` taking radians so a step writes `sin(35°)`, `sin⁻¹ cos⁻¹ tan⁻¹` answering in
degrees as a calculator in degree mode, `ln log exp`, `sinh cosh tanh`, `erf erfc`, `ceil floor`, standard form as
`1.5 × 10^-5`, and named variables, so a graph's curve is written in the same notation and plotted by the same reader.
Very small and very large numbers are shown in standard form (below 10⁻³ and from 10⁸) and may be typed that way
(`1.5e-5`, `1.5×10^-5`).
Nothing moves on until a stage is right, and each stage a player stumbles on is recorded as a slip, which the
inventory later names.

## Sessions and modes

`session.ts` holds a run as plain data (`StoryTime`): its mode, length, level, topics, ladder state, seed, words,
preferences, the page index, the recent memory and a record per finished page.

| Mode | `mode` | Length | Level from | Plan |
|---|---|---|---|---|
| Story Time | `story` | 10 | the chosen level, or the ladder if adaptive | chosen as it goes |
| Placement | `placement` | 8 | the rung moves each page | chosen as it goes |
| Practice | `practice` | endless | the chosen level and topics | chosen as it goes |
| Daily Story | `daily` | 5 | the chosen level | planned in advance from the date |

`currentProblem(story)` makes the page's problem from `${story.seed}/${index}`, taking the plan if there is one and
`chooseNext` otherwise. `finishProblem` appends a `PageRecord` (the title, the bare sum as the 1981 inventory printed
it, the answer, how it went, the wrong tries, the hints, the walk and its slips, the diagnosis), turns the page, adds
to the memory and moves the ladder or the placement.

A page's **outcome** is `first-try`, `after-tries` (right after some wrong tries), `with-walk` (finished the walk) or
`shown` (gave up and was shown the solution). `tally(records)` is the 1981 score, kept to the digit:

```
right = pages not shown
wrong = every wrong try + one for each page shown
score = floor(100 × right / (right + wrong))
well done at 90, very well done at 95
```

## The ladder

`ladder.ts` has six rungs: Primary at 9, at 99 and at 443, Middle School, High School and University. Adaptive play
carries a `Climb` (rung, streak, struggles, highest). `climbAfter`: three `first-try` pages in a row climb one rung;
`after-tries` clears the streak without counting a struggle; two struggles in a row (`with-walk` or `shown`) drop a
rung. `placementAfter` is simpler: any right answer climbs a rung and any walked or shown page drops one, for eight
pages, ending wherever it stands. `standing(story)` reads the rung and gives the level and number size for the page.
The constants (`CLIMB_AFTER`, `DROP_AFTER`, `PLACEMENT_LENGTH`) are at the top of the file.

## The Daily

`daily.ts` plans five pages from the date alone. `dailyDate` (kit) gives the day number from the game's epoch
(`wombatsManifest.daily.epoch`); the plan shuffles the level's generators with a seed made of the day and level and
takes one per topic until it has five, then a frame and a world for each. `dailyWords` swaps the player's things for
the book's own, so every player counts the same wombats; the names stay the player's. The page seed is
`wombats/daily/<day>/<level>/<index>`. A Daily counts once per level per day: `StoryTimeScreen`'s `recordPage` only
writes the result if the day's entry for that level is empty. `dailyShare` writes the card with the kit's `shareString`.

## The book UI

```mermaid
flowchart TD
  Wombats["Wombats.tsx<br/>Screen union"] --> Menu["Menu and pages<br/>inside Book"]
  Wombats --> Story["StoryTimeScreen"]
  Wombats --> T81["Terminal1981"]
  Story --> Book["Book<br/>table, lamp, covers, page turn"]
  Book --> Spread["ProblemSpread<br/>ask, walk, solved"]
  Spread --> Scene["Scene<br/>backdrop, people, props, counted things"]
  Spread --> StoryText["StoryText<br/>marked runs"]
  Spread --> Diagram["Diagram<br/>17 drawings, lit and filled"]
  Spread --> Walk["Walk<br/>one stage"]
  Spread --> Solution["Solution<br/>steps, idea"]
  Story --> Inventory["Inventory<br/>Results card"]
  Story --> Meter["LevelMeter"]
```

`Wombats.tsx` holds a `Screen` union (menu, words, practice setup, daily briefing, album, settings, story, 1981) and
passes the player's saved progress to each. The menu pages are pages of one open `Book`; a story is a `StoryTimeScreen`;
the 1981 mode leaves the book for its own monitor.

- **`Book`** draws the table, the lamp, the covers, the two pages and the spine. A new `turnKey` swings a blank sheet
  over the spine and fades the new pages in underneath, after the Hall's book, so nothing on the pages is
  measured mid-turn. Reduced motion skips the swing.
- **`ProblemSpread`** is the page's state machine: `ask` (the answer line, the hint and walk buttons, the three-tries
  counter), `walk` (the `Walk` stage for the current stage index) and `solved` (the `Solution` and the turn-the-page
  button). It also owns the keys: H, W and the arrows. It reports a `ProblemResult` to its parent on turning the
  page. `SpreadStaging` lets the hero frames open it in any phase.
- **`Scene`** lays out the picture: the backdrop, a person on each side, the props in the middle, and the counted
  objects in the foreground, arranged by `ObjectGroup.arrangement`, with holders (boxes, bags, holes) drawn behind and in
  front of the things they hold. A scene too big to count shows a few and its caption.
- **`StoryText`** sets a paragraph's runs: the player's words in handwriting blue, `given` numbers heavier (and lit when
  the walk or the solution is on that quantity), key words highlighted when the walk or a hint points at them, the
  asked thing underlined.
- **`Diagram`** draws the problem's diagram in the book's ink. `lit` is the set of quantity ids to highlight and
  `found` maps ids to the values the solution has worked out so far, so the picture fills in as the steps are read.
- **`Walk`** shows one stage: choices as buttons (a wrong one is struck through with its reason; "what do you know?"
  allows several picks), or a number box for the "work it out" stage.
- **`Solution`** writes the verdict, the diagnosis if the book recognised the mistake, the steps (hover, click or
  arrows to focus one) and the idea.

`StoryTimeScreen` owns a run: it makes the current problem, records each finished page into the save
(stickers, topic tally, the ladder, practice and daily results, keycaps), plays the page-turn and right-answer
sounds, and shows the `Inventory` when the run is finished. It registers with the shell through `usePlayScreen`, which
supplies Esc, the pause menu and the leave question; Practice adds the "Finish practice" item. `Inventory` is the kit's
`Results` with the percent-sign card and a score ring.

## Drawing

The whole game is drawn in code: SVG, CSS and nothing raster.

| What | Where | To change it |
|---|---|---|
| **The ink kit** | `art/ink.tsx` | `Wash` (a flat pigment with a darker pool at its edge), `Ink` (a sepia round-ended line), `Shine`, `Dot`, `Ground`. Pigments are CSS variables, so one drawing serves both rooms. No SVG filters, because dozens of things bob on a page and a filter would repaint them every frame |
| **Palette and the two rooms** | `theme.module.css` | The `--wb-*` variables for the day room (`.book`, `.forceLight`) and the night room (`:root[data-theme="dark"] .book`, `.forceDark`): paper, ink, pigments, skin tones. The night room is a separate design (lamp-amber paper, deeper pigments), not an inversion; ink stays dark on the page in both |
| **Objects** | `art/objects/{core,set-a,set-b}.tsx`, `art/objects/index.tsx` | Each object is a component drawing into a 100 × 100 box, standing on y = 94, facing right. `ObjectSprite` places it with its idle motion. The idle (`bob`, `sway`, `wiggle`, `spin`, `blink`, `pulse`, `hop`) is named in `objects.ts` and animated in `objects.module.css`. A word with no drawing draws the gift box |
| **The library** | `lib/wombats/objects.ts` | An object's id, name, plural, tags, worlds it appears in, whether it is small enough to hold in a hand, its idle motion, and whether it was in the 1981 cast. To add one: an entry here and a drawing in a set file |
| **Props** | `art/props/{set-a,set-b,set-c,set-d}.tsx`, `art/props/index.tsx`; names in `PROP_KINDS` | A prop is drawn into a 300 × 200 box, standing on y = 190, with a hand-lettered `label`. A prop without a drawing draws nothing, and shows up in the lab |
| **People** | `art/people.tsx` | A person is drawn from a number, their `look` (hashed from the name): skin, hair, build and clothes are separate draws, so no trait drags another, and the pronoun plays no part. Costumes (`COSTUMES`) come from the world and the cast member's role (`costumeFor`). People are 100 tall, with a large picture-book head, and breathe slightly |
| **Backdrops** | `art/backdrops.tsx` | A table of places, one per world, each a sky wash, a floor and two or three signs of where we are, in a 600 × 300 box with the floor at y = 236 |
| **Scene layout** | `book/Scene.tsx` | The stage, the arrangement of counted things and holders |
| **Diagrams** | `book/Diagram.tsx` (the dispatch and the school kinds), `DiagramGraph.tsx` (graphs: curves as expressions, shading, solids of revolution, tangents), `DiagramPhysics.tsx` (vectors, circuits, forces), `DiagramFlow.tsx` (heat in strips, bars, fins and walls; pipes), `DiagramWaves.tsx` (waves, standing waves, echoes), `DiagramChance.tsx` (trees, charts, matrices), `DiagramKit.tsx` (labels, arrows, dimension lines) | One drawing per diagram kind. Every label goes through `Label` with the quantity's `ref`, so the worked solution lights it and replaces its "?" with the found value. A diagram is drawn from the story's own object and numbers, never the answer: `?sheet=stories` in the lab checks it |
| **Book chrome** | `book/Book.module.css` | The table, the lamp, the covers, the page, the sheet turn, the walk, the solution and the answer line |
| **Menu pages** | `Menu.module.css`, `Album.module.css` | Title page, contents, bookplate, settings, album |
| **Inventory and level meter** | `Inventory.module.css`, `LevelMeter.module.css` | The ruled card, the score ring, the bookmark ribbon |
| **Fonts** | `fonts.ts` | Fraunces for the story, Patrick Hand for labels and figures, both self-hosted through `next/font`; VT323 for the 1981 screen |
| **The Hall card** | `components/previews/WombatsPreview.tsx` | Wombats counted out one by one on a page, drawn still, stepping once a second and a half, and at rest while off screen, so it costs the Hall nothing |

Reduced motion and the motion setting still the page turn and the idle motions.

## Sound

`components/wombats/sound.ts` makes the book's two sounds in Web Audio through the kit's effects bus, so the top
bar's mute and volume govern them. `playPageTurn` is a filtered-noise rustle (a band-pass sweeping from 1.8 to
3.6 kHz under a quick swell and a fall); `playRight` is a soft two-note chime (E5 and B5, triangle waves). Change
the pitches, the filter and the timings in that file. The 1981 mode is silent, as the program was.

## The 1981 engine

`lib/wombats/terminal1981.ts` is the original program as a pure state machine, played turn for turn on an 80 by 25
text screen. `boot1981(seconds)` starts it from the clock's seconds, `type1981(state, keys)` gives it keys (or a typed
line, with `\r` for Enter), and `resume1981` ends one of its busy-counting pauses. Each step returns the screen as
25 rows, what happened as data (`Event1981`), and the next state. Random numbers come from the Microsoft BASIC
generator in `lib/mugwump-co/msbasic.ts`, seeded the way the listing's two `RANDOMIZE` lines are. Every message is
written fresh; what the program does, its quirks included, is its own, and is catalogued in
[ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md). `Terminal1981.tsx` is the monitor and keyboard: VT323 on black,
scaled to fit, with a hidden field for touch keyboards, and it reports events (the program turning down a name, its
score) so keycaps can be awarded.

The engine is checked against the unmodified listing: `tests/fixtures/wombats-1981.json` holds recorded PC-BASIC
sessions as kinds and numbers only, and `scripts/check-wombats-1981.ts` replays each through the engine and demands
every event match, then checks the 443 arithmetic, that divisions are always whole, and the object-roll table.

## Storage

The save is `anykey.wombats.save`, written by the kit's `createStore` (version 1, with a `normalise` that fills in
fields added later). Keycaps live in the Keyring, which the kit merges in.

| Field | What it holds |
|---|---|
| `words` | The player's name, the friend and their pronoun, and up to three things |
| `settings` | Level (or `adaptive`), chosen topics, hints, walk, show tolerance, number size, currency, units |
| `recent` | The variety memory (twelve problems: generator, frame, world, asides) |
| `stickers` | Object ids and world ids met |
| `topics` | Per topic: seen, right, hints, walks |
| `stories` | Stories played, best score, last score |
| `original` | 1981 sessions played and best percent |
| `rung`, `placed` | The ladder position, and whether the placement has been taken |
| `daily` | Date key, then level, then the result (right, pages, hints, share text) |
| `practice` | Pages and right answers in Practice |
| `achievements` | Keycap ids (kept by the Keyring) |

`progress.ts` wraps the store with `createProgress`: dailies come from `daily`, and a finished story counts as a play,
with a score of 90 or more as a win. `updateProgress(change)` applies a change and returns the keycaps it unlocked.

## Tests and commands

| Command | What it proves |
|---|---|
| `npx tsx scripts/check-wombats.ts [prefix]` | Every generator, thousands of problems, each solved again independently (and above Middle School by its oracle); the variety report. `WOMBATS_SEEDS=500` for a quick run |
| `npx tsx scripts/check-wombats-1981.ts` | The 1981 engine replays the recorded sessions event for event; the 443 arithmetic; whole divisions; the object roll |
| `npx vitest run tests/unit/wombats` | `wombats.test.ts`: number reading, the solver, player words, reproducible problems, marking, the walk, the variety memory, the 1981 score, the ladder, the Daily, asides. `wombats-1981.test.ts`: the 1981 keyboard, the nonsense rule, the capital check, the 443 limit, the random numbers, the hints, the recorded sessions. `wombats-science.test.ts`: the steps' notation (trig, logs, hyperbolics, implicit products), standard form shown and typed, the one rounding rule, simultaneous equations, the oracles' tools, every High School and University generator's oracle agreeing on a sample, the full ladder |
| `npx next build` then `npx playwright test -c playwright.wombats.config.ts` | Story Time by mouse and by keyboard (finished through the guided walk, so the tests never need an answer in advance), three wrong answers handing over to the walk, Show me, the Daily and its share card, Practice, the Album, the 1981 screen, and every way out. Port 3223 |
| `WOMBATS_E2E_URL=http://localhost:3210 npx playwright test -c playwright.wombats.config.ts` | The same, against a server already running (the shared dev server) |

The Playwright tests seed their own storage, so they run side by side.

### The lab and the hero routes

Two pages, not linked from the game, for judging the art:

- `/wombats/lab` is the lab: the object library, drawn on a day sheet and a night sheet. `?only=wombat,apple` narrows
  it, `?still=1` stops the idle motion for screenshots, `?sheet=people` shows the people, `?sheet=props`
  shows the story props, `?sheet=diagrams` every diagram kind and variant, and `?sheet=stories&only=high.heat`
  each matching generator's diagram beside its own story, one problem per frame, for checking that the picture is
  the story's object.
- `/wombats/hero?shot=...#play` stages a moment of the real game screen: `primary-story`, `primary-add`,
  `primary-left`, `middle-diagram`, `walk`, `solution`, `inventory`, `menu`, `words`, and for 15b `welded-plate`,
  `welded-plate-solution`, `pipe`, `calculus-graph`, `university-walk`, `high-bar`. `?seed=` varies the numbers.
  The shots are defined in `components/wombats/lab/HeroStage.tsx`, which builds a real run to the right page and opens
  the spread in a chosen phase through `SpreadStaging`; add a shot there.

## Known limits

- The checker proves a problem is well posed, its working right and its answer reached a second way; it cannot tell
  whether a story is funny or a picture suits it. Those are read by people: the lab's stories sheet, the hero frames,
  an independent reviewer's reading of forty random problems, and the twenty sample problems in NOTES.md.
- Choice answers have a line in the book (`Answer.choice`, numbered options, keys 1 to 9) but few generators use
  them; questions whose answer is an expression ("which is the derivative?") are left for later.
- Diagrams are drawn to fit the page, not to scale: a circle is always the same size, a track's heights are squeezed
  to fit.
- `wombats-samples.ts` prints problems in full for reading by eye: `npx tsx scripts/wombats-samples.ts high.heat 2`.
