# Wombats & Other Problems: about the game

A storybook that writes maths problems with you. Tell it your name, a friend's name and three things you like, and it
paints a little story around them (seven wombats in a bakery, a door knob on a building site, a ladder against a
wall) and asks you the question. Stuck? It walks you through, one step at a time, and when you are done it shows you
the working. It started life as a 1981 program that did the same trick with a plain text screen.

## The game

Every page of the book is a problem, and every problem is about *your* things. You pick the words once: a name for
yourself, a friend (he, she or they), and three things to count. The book mixes them with its own cast of bakers,
skippers, farmers and astronauts, drops them into one of fifteen story worlds, and writes the page. The left-hand page
is the picture, drawn in ink and watercolour: the people, the place, and the things counted out one by one, so seven
wombats really are seven wombats. The right-hand page holds the question and your answer.

It goes from counting to calculus, and the numbers are chosen so that every problem has exactly one right answer
and the answer is something a teacher would accept: whole numbers where a child needs them, tidy decimals where
the maths calls for them, and units that agree with each other. Some stories carry a fact the question never uses,
because real problems do that, and some take two steps instead of one.

A page can go four ways, and you choose how much help you want:

- **Just answer.** Type the number, pick the unit if there is a choice, press Enter.
- **Ask for a hint.** One nudge at a time, never the answer.
- **Take the guided walk.** The book asks what you know, what you are asked, which sum joins them, and then makes you
  put the numbers in and work them out, one step at a time. A wrong pick gets a short, kind reason and another try.
  Three wrong answers in a row and it offers the walk without being asked.
- **Look at the worked solution.** After any answer, right or wrong, the page writes the solution out step by step,
  with the units carried through and the diagram lit up beside it, and one line on the idea behind it.

If you type a wrong answer the book knows how to get to, it says so. A number that is what you get by using the
diameter where the formula wanted the radius, or by adding where you should have multiplied, is met with something
like "close, that is what you get if...", pointing at the step where it happened.

## What's new

- **A hand-drawn storybook.** Textured paper, ink and watercolour, all drawn in code, one problem per spread and a
  paper page turn between them. By day the book lies open on a sunny table; by night you read it under a bedside lamp.
- **Fifteen story worlds** (a bakery, a building site, a farm, a space station, a school, a hospital, a harbour, a
  music hall, a kitchen, a garage, a rainforest, a football pitch, a market, a laboratory and a circus), each with its
  own people, places and doings, so the same sum reads differently every time.
- **About a hundred drawn things**, each one recognisable and each with a small idle motion. A thing the book has never
  heard of arrives as a wrapped gift with the word on its tag, so nothing you type is turned away for being unknown.
- **Problems written by code, never guessed.** Every problem comes from a generator that knows its relation, solves
  it, and writes out the steps. A separate checker solves each one a second time on its own and fails the build if
  the two disagree. A hundred and sixty-two generators write the problems, and each can tell the same sum in many different
  frames.
- **The guided walk, worked solutions and mistake diagnosis**, described above. The walk is the 1981 program's "what
  number do you start with?" help, grown up for every kind of problem.
- **Four levels, Primary to University**: counting and change at the start; algebra, trigonometry, waves, circuits
  and chance at High School; calculus, differential equations, water in a pipe (twice as fast at the centre as on
  average, and still at the wall) and a strip of steel glowing from its weld at University. Every science problem is
  checked a second way, by numerical integration, an ODE stepper or a simulation, and read by a reviewer who did not
  write it.
- **Let the book decide.** A short placement of eight pages finds your level, and after that the book moves you up
  after a run of right answers and down after a run of struggles, shown honestly on a level meter beside the page.
- **Modes**: Story Time (ten problems, then the inventory), Practice (endless pages on the topics you choose), the Daily
  Story (five pages, the same for everyone), the Sticker Album, and the **1981 mode**, the original program running on
  an IBM PC text screen, quirks and all.
- **Keycaps** through the Keyring, including two secret ones.

The full list of what changed, and why, is in [CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md). How to play is in
[HOW-TO-PLAY.md](HOW-TO-PLAY.md).

## The original

*WOMBATS*, "a word problem generating program", is a 325-line program for the IBM PC, written in BASIC. It asks what to
call you, the name of a person, whether that person is a he or a she, and the name of a thing, and then builds a
short arithmetic story around them: someone invents a machine that makes your thing, a hat by the road fills up with
it, a bag of it is shared among sisters. You choose which of the four operations to practise and the largest number
to use, up to 443, or press 0 and take the standard game (all four, numbers up to 9, five things of its own).

Its best idea is the one this game is built on: the problem is about *you*. Its second-best idea is the help. Get an
answer wrong and it offers to walk you through, asking what number you start with, what the second number is and
whether you should add, subtract, multiply or divide, pointing at the key words of the story as it goes. After ten
problems it prints an inventory framed in rows of percent signs: each problem, a code for where you slipped, and a
score, with "WELL DONE" for anything over 90.

It also had a nonsense detector. A word with too few vowels for its length was nonsense; a word of seventeen letters or
more was too long to remember; a person's name had to start with a capital. This book keeps the idea, with a kinder and
more forgiving check.

## Who made it

The program's own opening remarks name **Michail Potts** as the author and say it was printed in **Creative Computing**
in October 1981. The same remarks credit **Patrick Leabo** with adapting it, first to another machine and then to the
IBM PC. That is all we know about them: we have the listing, not the magazine page, and have not traced a biography
for either name. The credit and the date are the program's own, and we are as sure of them as a program's own remarks
allow.

## Where it went

The program ends by chaining to a menu program that is not in the listing, which tells us it came off a disk of
programs loaded from a menu. Beyond that we can say little about its travels: the remarks mention an earlier
adaptation for another machine, and this copy reached us as a text listing. Everything we say about how it behaves comes from reading that listing line by line and running it
unmodified in an emulator (PC-BASIC), not from any documentation. [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md)
has the details.

## Facts and trivia

All of these come from the listing and were checked in the emulator.

- The largest number you may ask for is 443, and the reason is neat: the program multiplies two numbers it draws at
  random, and the biggest product at 443 is 221 × 147 = 32,487, which stays inside the 16-bit whole numbers BASIC
  counts in. The real edge is a little further on: 444 still fits, and 445 is the first limit that could overflow.
- The program never divides badly. It builds every dividend as a multiple of its divisor, so a division always comes
  out whole.
- A quarter of the time the program's choice of object lands on the same one, because of a slip in how it rolls the
  dice, and two of its built-in objects can never be picked.
- It is seeded from the clock's seconds, so there are only sixty different games.
- The inventory's score is right answers against right answers plus every wrong try, and it keeps its own
  arithmetic: the 1981 mode and the book's inventory give the same percentages.

## Sources

- The listing, `WOMBAT.BAS`, read line by line ([ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md)): the title,
  author, magazine and date, and the credit to the adapter, are from its opening remarks.
- PC-BASIC 2.0.8 running the listing unmodified, with the clock fixed and a trace added at every decision; the
  recorded sessions are the fixture the 1981 mode is tested against ([NOTES.md](NOTES.md)).
