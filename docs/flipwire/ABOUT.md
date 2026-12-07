# Flipwire: about the game

A row of brass levers, a row of lamps, and behind the frosted glass a tangle of copper wire you can't see. Every
lever is wired to a secret: press one and its own lamp changes, and so does another one, somewhere. Work out the
wiring and light every lamp, in twelve presses or fewer.

## The game

You start with ten dark lamps. Press lever 3 and lamps 3 and 7 light: now you know something. As each press shows
you a pair, the frost melts away along that path and a copper wire glows from the lever up to the lamp it lights.
The notebook beside the panel writes down every press, and you can pencil your own hunches on the glass.

Then the odd things start. One press lights only its own lamp, and at the far end of the panel a bulb nobody had
noticed flickers into life: the ghost switch, the one that isn't on the panel. Press the same lever twice in a row
and a different wire answers, in a different colour. The puzzle is not just lighting the lamps; it is learning the
board fast enough to light them within the standard.

## What's new

- **Classic Wiring:** the original puzzle with every quirk made visible: the hidden wires, the ghost switch, the
  second wiring on a repeat press, the twelve-press standard. Every board is checked solvable before you see it.
- **Hidden Circuits:** a thirty-board campaign in six chapters (Pairs, The Ghost, Echo, Rings, Webs, Mixed). Each
  chapter hides a new idea in the wiring and lets you find it; a Circuit Diagram page collects what you've traced.
- **Light Boards:** twelve boards with their wiring in plain sight, from a row of five to a honeycomb and a
  six-by-six grid, each with a par and medals.
- **Daily Wiring:** one hidden circuit a day, the same for everyone, with a share card.
- **1970s mode:** the 1978 program on a green terminal, formula for formula and quirk for quirk.
- **Four looks, all yours to pick:** the Brass Switchboard (walnut, brass levers and filament lamps behind frosted
  glass), Neon Tubes (numbers bent from glass tube on a brick wall, reflected in a wet floor by night), Paper
  Lanterns (a festival garden, lanterns tied together with red thread) and Glow Sea (jellyfish joined by trails of
  light, with something deeper waiting in the dark). Each has its own day and night.

See [CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md) for everything that changed.

## The original

"Flip Flop" is a short BASIC program from Creative Computing. It prints ten X's and asks you to turn them into
O's by typing position numbers; some numbers change one letter, some change two. It looks like a toy. Its code
shows a much stranger machine: each position's partner comes from a trigonometric formula re-seeded every
puzzle, a repeat press swaps to a second formula, and some positions are wired to an eleventh slot the program
never prints.

## Who made it

A comment in the program credits **Michael Cass**. It was printed in *BASIC Computer Games, Microcomputer Edition*,
edited by David H. Ahl with Steve North (Creative Computing / Workman, 1978), page 63.

## Where it went

The book carried it to every home computer with a BASIC: people typed it in from the page. Our copy is the plain
text listing passed around with the book's other programs.

## Facts and trivia

- About two puzzles in three hide a switch wired to the invisible slot 0, so in most games one of your presses seems
  to change only its own letter.
- A position wired to itself can never go dark again: the press routine flips it, notices, and flips it back on.
- Position 10 is nobody's partner. The formula only ever gives 0 to 9.
- Typing 0 puts the X's back but keeps your press count, so the 1970s program never forgets a fumble.
- Over thousands of 1970s puzzles the best possible solve takes five to nine presses, and about one puzzle in two
  thousand can't be solved at all. A careful player who learns each switch once beats twelve about half the time.
- The Light Boards belong to a family of puzzles where pressing a light flips it and its neighbours. The family's
  mathematics is "arithmetic where 1 + 1 = 0", which is how Flipwire proves every board solvable and finds its par.

Sources: the program listing (lines 10, 180–600); *BASIC Computer Games* (1978), contents; the simulations in
[NOTES.md](NOTES.md).
