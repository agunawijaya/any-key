# Mugwump & Co.: about the game

Something's hiding in the marsh, several somethings in fact, and every one of them is shy. Toss a pebble and the
ripples spread out and stop exactly as far away as each mugwump. Plant a weathervane and it swings round to point
at the hurkle. Set a lantern down and draw out its ring: the snark is in the light or in the dark. Carry a
thermometer to the sleeping muffle, warmer and warmer. Stamp on the ground and count the rootle's thumps. Find
them, and a naturalist's pen draws each one into your Field Journal.

## The game

Each hunt is a little detective story on a page of an explorer's sketchbook. Every creature has its own tool, and
every try with it gives a clue, drawn straight onto the map.

- **The ripple.** A pebble arcs in from the pouch in the margin and splashes down. One ink ring per mugwump still
  hiding spreads across the page and stops at that mugwump's distance, with the number written beside it. Throw a
  second pebble and the rings of one colour cross in a place or two; fireflies hover over the squares left.
- **The weathervane.** It spins, runs down, wobbles and settles, pointing the hurkle's way. The ground it rules out
  fades to pale wash, as if rubbed out.
- **The lantern.** Set it down, drag its ring out to a whole number of squares, and let go. The ring blooms open,
  the side the snark can be on washes with warm light, and the other side sinks into pencilled shade. If the snark
  is right on the ring, the whole edge glitters.
- **The thermometer.** Footprints walk from where you last stood, the thermometer goes in, and the red runs up or
  down. A dashed line is drawn halfway between the two places, a breath of warm colour rolls over the muffle's
  side, and frost creeps over the other.
- **The footsteps.** A boot stamps, the thumps come back along the tunnels, and prints march out and round every
  square that many steps away: a diamond, not a circle, because tunnels never cut a corner.
- **The find.** The creature shows itself, the Field Journal opens over the map, and an ink line sketches it onto
  the page while a wash of colour blooms out from its middle.

Then there is the **Mixed Safari**: two to five kinds on one map and one knapsack. Each tool hears only its own
creature, though any tool set down right on top of a creature finds it, and every action spends the same budget.
Which tool tells you the most right now? The **Daily Hunt** is one such safari a day, the same for everyone, with a
line of marks to share.

## What's new

- **One family, one field guide.** Three 1970s hide-and-seek programs gave three senses: distance, direction and a
  circle. We added two of our own: warmer or colder, and steps along a tunnel.
- **Clues you can see.** Rings, vanes, pools of light, lines of equal warmth and diamonds of footprints are drawn on
  the map, and the squares left glow when you want help.
- **Mixed Safari and the Daily Hunt**, with medals against a par, and every layout dealt only if careful play is
  sure to win it.
- **The 1970s mode**: the three original programs on terminals of their own, turn for turn and quirk for quirk.
- **The Field Journal**: a page per creature whose sketch fills in as you find more of them, with your records.
- **Bigger marshes and shy creatures**: 15×15 and 20×20 grids, and a variant where creatures may slip a square.
- **Three worlds, each by day and by night**: the **Naturalist's Field Guide** (a sketchbook marsh in ink and
  watercolour, glowing ink on indigo paper by night); the **Dusk Pond**, a wide pond at golden hour seen from its
  bank, where a pebble's ripples cross the sun's reflection and break it into rings of gold, the vane stands on a
  jetty post, the lantern floats on a lily pad, the thermometer is a wading stick and creatures surface from the
  water (by moonlight the stars lie in the pond); and the **Glow Forest**, a forest floor in pale dawn light where
  ripples are pulses of light through the moss, the vane is a spinning seed pod, the lantern is a swarm of fireflies
  that forms its ring, the thermometer is a toadstool glowing warmer or cooler and footsteps light up the roots, and
  at night everything glows, and a found creature lights up and sends a wave of light through the whole forest.
  Change world any time, even mid-hunt; the clues never change.

The full list is in [CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md).

## The original

*Mugwump* hid four creatures on a 10 by 10 grid and gave you ten guesses. After each guess it typed out how far you
were from every mugwump still hiding. *Hurkle* hid one creature and said only which way to go, in five guesses.
*Snark* let you name a point and a radius and said whether the snark was inside, outside or on your circle, as many
times as you liked. They were short BASIC programs, typed in from print and played on teletypes and terminals.

## Who made it

Mugwump came out of *Hide and Seek*, a PDP-10 program written by Bud Valenti's students at Project SOLO in
Pittsburgh. Bob Albrecht of People's Computer Company (PCC) in Menlo Park, California, wrote Mugwump from it, and
PCC printed a sample run in February 1973 and the program in April 1973. Hurkle is credited to Bob Albrecht too.
Our Snark listing comes from PCC by way of a version for UNIVAC's Real-Time BASIC by Lee A. Richards; the file
itself is for Processor Technology's Extended Cassette BASIC on the Sol-20, last changed on 1 August 1977 by
"R.E.H.". Its original author isn't named. The muffle and the rootle are ours.

## Where it went

PCC's journal printed Mugwump again in 1974, and David Ahl's *BASIC Computer Games* (1978) carried Mugwump and
Hurkle to a generation of home computers. Our copies of Mugwump and Hurkle are the *BASIC Computer Games* versions,
headed "Creative Computing, Morristown, New Jersey".

## Facts and trivia

- Mugwump cut its distances short instead of rounding them: a mugwump 4.47 away was reported as 4.4.
- The four mugwumps were hidden independently, so about one game in seventeen had two in the same hole, found with a
  single guess.
- Neither Mugwump nor Hurkle seeds its random numbers. Load either into Microsoft BASIC and the first hunt is always
  the same: the four mugwumps at (1, 7), (6, 0), (8, 4) and (7, 4), the hurkle at (1, 6).
- With Hurkle's compass clues, four guesses always find it on the 10 by 10 grid; the original's five leave one to
  spare.
- Snark's first question waited ten seconds for a key. Leave it, and the screen cleared and asked again.
- Gregory Yob wrote *Hunt the Wumpus* in 1973 because he was tired of hide-and-seek games on grids like these.

## Sources

- "Mugwump (video game)", Wikipedia, read 7 December 2026: <https://en.wikipedia.org/wiki/Mugwump_(video_game)>
- "Hunt the Wumpus", Wikipedia, read 7 December 2026: <https://en.wikipedia.org/wiki/Hunt_the_Wumpus>
- David H. Ahl (ed.), *BASIC Computer Games*, Workman Publishing, 1978.
- Processor Technology, *Extended Cassette BASIC User's Manual*, 1977: <https://sol20.org/manuals/extcassbasic.pdf>
- The ECB program list at sol20.org: <https://sol20.org/ecb_programs.html>
- The three listings themselves; what we verified in them, with line numbers, is in [NOTES.md](NOTES.md).
