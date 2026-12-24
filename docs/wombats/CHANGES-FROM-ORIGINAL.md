# Wombats & Other Problems: changes from the original

The soul we kept: a program that writes word problems about *you*. You lend it a name, a friend and some things, it
builds a story around them and asks the question, it helps you when you slip, and after ten problems it prints an
inventory with your score. Everything else, the storybook, the fifteen worlds, the picture of every problem, the
walk, the worked solutions and the levels from counting to Pythagoras, is there to make that idea go further.

## Kept

| In the original | In Wombats & Other Problems |
|---|---|
| The player lends the program a name, a person (a he or a she) and some things, and the stories use them | The words page: your name, a friend with he, she or they, and three things. They go into every story, in handwritten blue |
| The four operations, as stories: more, taken away, equal groups, sharing out | The first topic of Primary, with five frames for each operation, told in new words and spread across fifteen worlds |
| The default game: press 0 for all four operations, numbers up to 9 and a set of things | The 1981 mode keeps it. In the book, Primary has the same first rung: numbers up to 9 |
| The largest number is the player's choice, and the ceiling is 443 | "Primary's largest number": up to 9, 99 or 443. 443 stays as the biggest option, as an homage |
| A nonsense detector for what you type | A kinder one (see Changed) |
| Three tries without help, then the help | Three wrong tries on a page hand you over to the guided walk |
| The help walks through what number you start with, the second number and the operation, pointing at the key words of the story | The guided walk asks the same questions of every problem (what do you know, what are you asked, which relation, put the numbers in, work it out), with the key words of the story lit |
| The inventory after ten problems, framed in rows of percent signs, one line per problem with where you slipped | The inventory card, framed the same way, one line per page with how it went, the hints and the walk stage you slipped on |
| The score: right answers against right answers plus every wrong try, "WELL DONE" from 90, "very" from 95 | The same arithmetic, the same thresholds, the same words |
| Ten problems, then more or quit | Story Time is ten pages, then the inventory and a choice of another story or the menu |
| The humour: a stand-in person who is always there, a machine that makes wombats, the absurd taken straight | Kept deliberately. A stand-in person is always on hand (Sienna, until you name a friend); the wombat is the book's mascot; the absurd stays (a seed packet for door knobs) |
| The ten things the stories were about | All ten, and the five of the default game, are in the library, drawn, and open the Sticker Album |

## Changed

| In the original | In Wombats & Other Problems | Why |
|---|---|---|
| A text screen, one problem at a time | A hand-illustrated storybook: a spread per problem, a picture of the story with the things counted out, a diagram on the facing page, a paper page turn | The collection draws everything in code. A picture lets a child see a Primary problem before solving it |
| A person typed their words one at a time, and a word with too few vowels, over sixteen letters, or a name without a capital was turned away | One page asks for everything. A missing capital is fixed for you. Only something that cannot be a name or a thing is refused: a keyboard sneeze, a very long word, symbols, a word a family storybook does not print. Any other word is accepted | The detector was clever for 1981 but unkind: it rejected real words and real names. Ours says what is wrong and never turns away something odd |
| An unknown object was refused ("I never heard of it") | An unknown thing arrives as a gift box with the word on its tag | A word the book has no drawing for is still a word. The surprise is part of the fun |
| Help was offered after every wrong answer, and any key but a capital N said yes | A hint button, a walk button, and a Show me button, all visible; help is a choice in Settings (offered, on request, off) | Help should be clear, and no one should have to guess what a key means |
| The hint walk ended by printing the answer and rushing on to the next problem without a pause | The walk ends with the problem solved, the worked solution beside it, and a button to turn the page when you are ready | The answer was on screen for about a second. The worked solution is the point |
| A wrong answer was only wrong | A wrong answer that matches a known slip is named, kindly, and pointed to the step where it happened. Right numbers in the wrong unit get a nudge about the unit | The 1981 inventory's code for where a player slipped was the seed of this idea |
| The player's own object was used every time it was asked for, because the line meant to use it only sometimes never did anything | About half the stories use your things and the rest use the world's own, so the book surprises you as well as echoing you | The "sometimes" was in the original's plan, and a story that never surprises you gets tired. Half and half is our own choice |
| Singular and plural worked story by story, and some stories got "1 apples" right and others wrong | One grammar for every story: counts, plurals, "a" and "an", and he, she and they agree | A general engine needs one rule, and a child reading "1 apples" learns something wrong |
| A five-way choice of story for each operation | At least four frames per problem family, each in any story world that suits it, plus distractor facts and multi-step problems from Middle School up | The owner's requirement: rich, never boring |
| Whole numbers only: every answer was a whole number, and every division was exact | Whole numbers in Primary; decimals, percentages, fractions and rounded answers at higher levels, with the tolerance stated on the question | The original's divisions were always exact by construction. Higher levels need numbers that come out in the real world |
| The random numbers from the clock's seconds, so sixty different games | Every problem is made from a seed. The same seed always writes the same problem | Reproducible problems make the Daily, sharing and testing possible |
| Leaving after a right answer dropped that problem from the inventory | Every finished page is in the inventory | A page you answered belongs on the report |
| An answer over 32,767 stopped the program with an overflow | Numbers are floating point; no overflow | The 16-bit limit was the machine's, not the idea's |
| A single score at the end, and nothing remembered | A save in your browser: your words, your settings, your stickers, a tally per topic, your Daily results, your keycaps | A book that remembers who you are |
| One level | Primary and Middle School, with High School and University to come; a placement and an adaptive ladder that finds your level and moves you up and down | The program stayed on four operations; the book goes on to algebra, geometry, physics and calculus |

## Added

- **The guided walk's five stages**, the worked solution with its annotated diagram, the idea behind each problem, and
  the diagnosis of known mistakes.
- **Hints**, one at a time, that never give the answer away.
- **A diagram page** from Middle School up: a triangle with its sides, a box with its dimensions, a bar of percent, a
  map with its scale, a circle with its radius, drawn in the book's ink and labelled with the problem's numbers.
- **Fifteen story worlds** with their own cast, places and doings; **about a hundred drawn things**; **people** drawn
  from a number, so a baker looks the same on every page; **props** for problems that need a drawn situation.
- **Story Time, Practice (with a topic picker), the Daily Story with a share card, the Sticker Album, and Let the
  book decide**, a placement and a ladder with a level meter.
- **Settings**: help, the tolerance line, Primary's largest number, imperial units and money.
- **Keycaps**, stats by topic, a light and a dark room (a book on a sunny table; a book by a bedside lamp), page-turn
  and answer sounds, reduced motion, full keyboard play.
- **A check script** that makes thousands of problems from every generator and solves each one a second time with an
  independent solver, so a problem that is not well posed cannot ship.
- **High School and University** (prompt 15b): fourteen High School topics and seven University topics, from
  simultaneous equations to fins and pipe flow, with graphs, vectors, circuits, force diagrams, heat gradients, flow
  profiles, waves, probability trees and charts; worked solutions that show the algebra; standard form; a choice
  line for questions that are a choice. Every one of these generators has an **oracle** that reaches its answer by a
  different road (numerical integration, an ODE stepper, shooting, a finite-difference grid, a simulation), and an
  independent reviewer read forty random problems before the owner did. The 1981 program stopped at
  multiplication and division of whole numbers up to 443; nothing here replaces that mode.

## Left out

- **The original's wording.** Every line of the book, and of the 1981 screen, is written fresh.
- **The five fixed objects of the default game, as an unchangeable list.** They are in the library like any other
  thing; the 1981 mode still uses them.
- **The "Greedy child!" line, the unreachable objects and the other dead code.** Never reachable in the original, and
  not in the book. The 1981 mode keeps the program's reachable behaviour.
- **The chain to the menu program.** The original ended by loading a menu program that is not part of the listing; the
  1981 mode returns to the game menu.

## Fixes and quirks

The 22 quirks catalogued in [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md) are all fixed in the book and all
kept in the 1981 mode. The rule is simple: if it was a mistake, the book does not make it; if it is a behaviour the
program had on purpose, the book keeps the idea.

| What the original did | In the book | In the 1981 mode |
|---|---|---|
| A fussy keyboard routine and a vowel rule that together refuse honest typing | Typing works as you expect; a missing capital is fixed | Kept, as the original ran |
| The capital check let digits through and refused a capital Z | Any name that starts with a letter is a name | Kept |
| Only a capital N declined help; after the first forced walk help was never forced again until a right answer | Help is a choice; three wrong tries on a page always hand over | Kept |
| The first hint printed a blank line | Every hint says something | Kept |
| A line meant to use the player's object only sometimes always used it | About half and half, on purpose | Kept |
| The player's object was stored in slots 0 to 4 and read from 1 to 5 | Your three things are all used | Kept |
| A quarter of rolls landed on one object and two fixed objects were unreachable | The world's things and yours, drawn evenly | Kept |
| The third division story swapped the object for a word for seeds | The object is the object | Kept |
| Multiplication and division threw away a random draw; zero was a legal first number | Each generator chooses its numbers on purpose | Kept |
| 443 was one under the real limit, which is 444 | 443 stays as the biggest Primary option | Kept: the ceiling is 443 |
| Leaving after a right answer dropped that problem from the inventory | Every page is in the inventory | Kept |
| A hint walk ended without waiting | The walk ends with the solution and your own button | Kept, with a short pause |
| The delete key printed a glyph | Delete deletes | Kept |
| Some stories lost a space after a comma, one hint omitted half its facts, two never pluralised | Fixed in every frame; the checker fails on broken text | Kept in the program's own stories |
| An answer past 32,767 stopped the program with an overflow | No overflow | Kept: the program stops, and Enter runs it again |
| The messages contained misspellings | Spelled correctly | Kept: where the listing misspelled a word, the 1981 screen does too, in our own words around it |

## Faithful modes

**The 1981 mode** plays the original program on an 80-column text screen, light grey on black, as `COLOR 7,0` set it.
It is the real program's behaviour, turn for turn, not an imitation:

- The menu, the largest number (up to 443), five things, the player's name, the person and the he or she, the stand-in
  person, and the operations picked by the menu's digit are all there.
- The random numbers are Microsoft BASIC's own generator, seeded from the clock's seconds as the listing seeds it, so
  the same second gives the same game.
- Every quirk in the table above runs as it did, including the original's own objects, the stories'
  shapes, the numbers each operation draws, the inventory's rows and the score.
- It is checked against the unmodified listing run in PC-BASIC 2.0.8: 19 recorded sessions, thousands of events, each
  compared with our engine decision by decision (`scripts/check-wombats-1981.ts`).

Where it has to guess or differ:

- **The words are ours.** Every message and story is written fresh, because the original's text is not ours to copy. The
  *behaviour* is exact, and so are the original's misspellings, kept as quirks.
- **The pauses.** The original's counting loops are estimated at the speed of a 4.77 MHz PC; the program has no timer.
- **The ending.** The original chains to a menu program we do not have. The 1981 mode returns to the game menu.
- **A crash.** An answer past 32,767 stops the program as the original did, with an overflow message; press Enter to
  run it again.
- **The delete key.** On a PC, `PRINT` shows a glyph for it. We could confirm this only in an emulator, not on
  hardware, and that is stated in the original's architecture notes.
