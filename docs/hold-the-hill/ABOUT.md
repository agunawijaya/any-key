# Hold the Hill: about the game

Two field guns face each other across a hill. Each has a company of about a hundred men behind it, and every time
a shell leaves a barrel a man slips away from each camp. You call an angle and a speed, the wind pushes the shell
about, and it comes down somewhere: on the other gun, short of it with the men scattering, in the hillside where
it digs a crater, or off the edge of the field and gone. Hold the Hill is a two-gun duel from a 1982 IBM PC
program, rebuilt as a painted hill with its layers cut away, a camera that follows every shell, and a long war
that carries the fight from one battle to the next.

## The game

Every shot is a small act of judgement. The ground between the guns is different each battle: two shelves of
unequal height, one always low, with a peak or a single long slope between them. The wind is written on the
screen as a number and an arrow, and it may change from shot to shot. You type an angle and a speed, or drag the
barrel back like a slingshot, or nudge it with the arrow keys, or use a gamepad. The gun fires.

What happens next depends on where the shell comes down:

- **A hit.** The shell reaches the other gun and the battle is over. The burst is bright, and the casualty
  figures for both companies are read out.
- **A near miss.** The shell lands within a few paces of the other gun. It digs a crater, and the men nearest
  pay for it: the closer the shot, and the more men in the company, the more fall. A near miss that would leave a
  company too thin to fight counts as a direct hit.
- **A crater.** Anywhere else on the hill the shell bites out a bowl and the ground changes for everyone. Shots
  fired to flatten a hill, or to dig a gun a better view, are part of the game, and the original says so itself.
- **Lost.** The shell sails off either edge of the field and nothing happens, except that another man deserts.

That last point matters. Before every shot a man leaves each camp, so a battle that goes on too long wears both
companies down. When a company is down to five men or fewer its gun misfires, and the shell falls back on the
gun that fired it.

## Modes

- **Classic**: the 1982 duel. Play against a computer commander, cautious, aggressive or methodical, or against a
  friend at one keyboard. Fight a single battle, or the best of three or five.
- **The Long War**: three seasons of three battles. Strength carries over from one battle to the next, there are
  reinforcements between them, and the running totals the original promised and never kept are kept.
- **Daily Hill**: one battlefield a day, the same for everyone.
- **1982**: the program's own screen: four colours at 320 by 200 pixels, its palette, its layout and the numbers
  typed on the keyboard, as the program did it. Our labels and our drawing, its behaviour.

## Aiming

Typed numbers, the arrow keys, a slingshot drag with the mouse or a finger, or a gamepad: all four set the same
two things, an angle and a speed. A camera frames the battery that is aiming, follows the shell along its arc and
settles on the place it lands. If you would rather see the whole field at once, that is a setting.

## The picture

The hill is a painted diorama, cut away at the front so its layers show: turf, topsoil, clay, rock. The guns, the
tents and the men stand on the top behind the cut, and the battle is fought along its edge. A crater is a bowl in
the turf and a notch in the layers. By day it is golden hour; by night there is a moon, and the craters burn.
Everything is drawn in code; there are no images.

## The original

The program is a single BASIC file, `ARTILL.BAS`, for the IBM PC's colour/graphics adapter. Its own title screen
calls it "Artillary", and its header says it comes from the Portland IBM Personal Computer Club and was submitted
by Joe Lipska in July 1982. It shows two guns on a hill drawn in four colours, takes an angle and a speed from
each side in turn, and runs until a shell lands on a gun. How it works, line by line, is in
[ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md); everything we changed is in
[CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md).

Some of its habits survive on purpose, because they are part of how it plays: the desertion, the craters that
reshape the hill, the near misses that cost men, the company that misfires when it is too small to fire. Some are
bugs we kept in the 1982 mode and fixed elsewhere (see ORIGINAL-ARCHITECTURE.md, Quirks).

## Who made it

- **Joe Lipska** is named in the listing's own header comment as the person who submitted the program, in July
  1982.
- **The Portland IBM Personal Computer Club** is the group named in the same header. The listing does not say
  what the club was, where it met or how it passed programs around, and we have found no reliable source that
  does.

Other databases of old PC software list the game as *Artillery* (1982) by Joe Lipska, published by the club, and
give his name as the only credit. MobyGames, whose entry gives the release as July 1982, is one of them
([mobygames.com/game/72746/artillery](https://www.mobygames.com/game/72746/artillery/)). These sources repeat
what the file says; none we found adds anything about Lipska himself, the club's disks, or how the program
reached the people who collected it. We have left the rest out rather than guess.

## Where it sits in the history

Artillery games are among the oldest kinds of computer game, and nobody can say with confidence which was first.
The Wikipedia article on the genre calls *War 3* by Mike Forman, written in the FOCAL language
(its date unknown, with ports recorded in 1972 and 1975), "one of the earliest known games in the genre",
and says that perhaps the first with a visual display was *Potshot* in 1969, credited to Arthur Luehrmann. It
also lists *Gunner* (1973) by Tom Kloos, which our Over / Short remakes
([Wikipedia: Artillery game](https://en.wikipedia.org/wiki/Artillery_game)). Hold the Hill is not on that list
of firsts and does not claim to be.

What can be said is where the 1982 listing falls among the games that people remember:

| Year | Game | Who and where |
|---|---|---|
| 1973 | *Gunner* | Tom Kloos, text BASIC; remade as [Over / Short](../over-short/ABOUT.md) |
| July 1982 | *Artillery* (this program) | Joe Lipska, Portland IBM Personal Computer Club, BASIC on the IBM PC |
| 1982, with ports from 1983 | *Artillery Duel* | Perkins Engineering for the Bally Astrocade, first released October 1982; Xonox published the Atari 2600, ColecoVision, Commodore 64 and VIC-20 versions |
| 1991 | *Gorillas* | `GORILLA.BAS`, distributed with QBasic in MS-DOS 5 |
| 1991 | *Scorched Earth* | Wendell Hicken, MS-DOS shareware |
| 1995 | *Worms* | Team17, first on the Amiga |

Read the table carefully. Lipska's program is older than *Gorillas* and *Scorched Earth* by nearly a decade, and
it was submitted a few months before the Astrocade's *Artillery Duel*, if we take the club's July date
and the database's October 1982 release at face value, and well before that game's 1983 and 1984 ports. It is
not the first of its kind, it did not inspire any of those that came later so far as we know, and we do not
claim it did. Its place is only in the same line of games: two guns, a shell you aim by trial and error, and the
ground between.

Two details of the table are less settled than they look:

- *Gorillas* is dated 1991 in the genre article and 1990 in its own Wikipedia entry. Both say it first shipped
  with MS-DOS 5. Neither names the programmer; the game's own page lists Microsoft as developer and publisher,
  and the entry links an "original version by IBM", which we have not traced.
  ([Wikipedia: Gorillas](https://en.wikipedia.org/wiki/Gorillas_(video_game)))
- *Artillery Duel* is listed with 1982 for the Astrocade and 1983 for the Atari 2600 in Europe, the later ones
  for the other machines. ([Wikipedia: Artillery Duel](https://en.wikipedia.org/wiki/Artillery_Duel))

*Scorched Earth* is credited to Wendell Hicken, who wrote it in C++ and assembler; its Wikipedia entry names the
1983 Spectrum type-in game *Tanx* as an inspiration
([Wikipedia: Scorched Earth](https://en.wikipedia.org/wiki/Scorched_Earth_(video_game))).

## Facts and trivia

All of these come from the listing, read line by line, and were checked by running it in PC-BASIC (NOTES.md).

- The program can only start from fifteen different seeds, so only fifteen different wars exist.
- The right-hand gun opens every war. The program's attempt to pick the opening side at random always gives the
  same answer.
- The ground is 320 columns wide, one height for every pixel column, and a crater is seven columns wide.
- The program's degree constant has two digits swapped, so every angle is off by about one and two-thirds per
  cent.
- It tells you that a running total of strength is kept between battles. It isn't: the total is zeroed at the
  start of every battle.
- With steady wind, about one battle in a hundred would hang the program forever. None of the fifteen reachable
  wars does.
- Before the next battle it asks the players to wait a few seconds, and then does not wait at all.

## Sources

- The listing, `ARTILL.BAS`, read line by line ([ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md)), and
  PC-BASIC 2.0.8 running it ([NOTES.md](NOTES.md)).
- MobyGames, "Artillery (1982)": credit to Joe Lipska, publisher the Portland IBM Personal Computer Club, July
  1982. https://www.mobygames.com/game/72746/artillery/
- Wikipedia, "Artillery game": *Potshot* (1969), *War 3*, *Gunner* (1973), *Tanx* (1983), *Artillery Duel* (1982),
  *Gorillas* (1991), *Scorched Earth* (1991) and *Worms* (1995). https://en.wikipedia.org/wiki/Artillery_game
- Wikipedia, "Artillery Duel": Perkins Engineering, Astrocade 1982, Xonox ports. https://en.wikipedia.org/wiki/Artillery_Duel
- Wikipedia, "Gorillas (video game)": first distributed with MS-DOS 5, a QBasic sample, `GORILLA.BAS`.
  https://en.wikipedia.org/wiki/Gorillas_(video_game)
- Wikipedia, "Scorched Earth (video game)": Wendell Hicken, 1991, MS-DOS; inspired by *Tanx*.
  https://en.wikipedia.org/wiki/Scorched_Earth_(video_game)
