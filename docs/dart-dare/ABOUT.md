# Dart Dare: about the game

**Dart Dare** is darts at a fair where every throw averages the same: 18 points. Fast, Controlled and Underarm
give you exactly the same score on average and completely different nerves. You pick one, stop a swinging
needle, and watch the dart fly. First to 200 wins, with friends on one screen or against four rivals who each
have their own idea of risk. It is the Any Key rebuild of *Bullseye*, a BASIC program from 1978.

## The game

A round is one dart each. You choose a throw, then stop the needle on an arc that swings with your arm: the
closer to the mark, the better. Fast is a blur of a needle with a narrow gold zone and a lot of nothing around it.
Controlled crawls, and almost always finds the board, and almost never the gold. Underarm wobbles at an uneven
pace, so anything can happen.

Here is the secret the 1978 program kept: all three throws average exactly 18 points. Nothing is the best throw.
So the real question is the scoreboard. Behind, with your rival on 180? Go Fast and hope. Ahead? Play it safe.
That is the dare.

Then the dart flies. The camera rides beside it in slow motion with a ribbon of light behind, the board shudders
when it lands, and a bullseye sends a ring of light out of the gold and a burst of paper confetti off the board.
Miss, and the dart clatters off the frame while the crowd goes "ooh". Win, and fireworks go up over the festival
at night, or streamers and balloons fill the sky by day, and the booth's sign glows in your colour.

## Three places to throw

The board and the chances are the same everywhere; only the place changes, and you can change it in the middle of
a game.

- **The Lantern Festival.** A booth at the fair: striped awnings, bunting and a crowd in the sun, or a thousand paper
  lanterns and a spotlight at night.
- **The 1978 Rec Room.** A basement with walnut panelling, a beamed ceiling, a lava lamp, a shag rug on the wall and
  the family's score sheets pinned all over the cork board. In the corner a home computer's green screen shows the
  game's title. By day the afternoon sun slants in from a window up by the lawn, dust turning in it; by night a desk
  lamp lights the board and the screen and the lava lamp glow. A bullseye makes the screen jolt and print a cheer in
  block letters; a miss sticks in the panelling and the record skips; a win drops a dot-matrix banner across the
  board. 1978 mode plays here unless you move it.
- **The Space Station.** An observation dome in orbit, the target strapped to a padded bulkhead in a ring of
  windows, the Earth turning below: blue and white on the day side, cities, storms and a green thread of airglow on
  the night side. Nothing has weight: the dart drifts in on a lazy curve, a miss pings off the bulkhead and floats
  away, and the win sends Pip, the crew's plush bear, tumbling past the windows.

## What's new

- **A throw meter** for each throw, tuned so a player with average timing gets exactly the 1978 chances. Sharper
  timing does better, but no throw becomes the right answer at any skill.
- **One-click or Pro two-click**: stop once, or golf-style, once for power and once for aim. **Steady hands** stops
  the needle for you with average timing, which is exactly the 1978 game.
- **Party** for two to eight on one screen with a pass-the-dart card, **Vs CPU** against Daredevil, Steady,
  Wildcard and Clutch, a **Solo Sprint** ladder of par targets with medals, and a **Daily Dare**.
- **The lost throw restored**: the 1978 program offered an underarm throw and never actually threw it.
- **1978 mode**: the original rules on a terminal, up to twenty players, with every quirk kept.
- **Three venues**, each by day and by night: the Lantern Festival, the 1978 Rec Room and the Space Station, each
  with its own sounds and its own way of celebrating.
- Everything else is in [CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md).

## The original

*Bullseye* is a 37-line program in Microsoft-style BASIC. Up to twenty players type their names, then take turns
choosing one of three throws by number. Each throw is one roll of the random number generator against four
thresholds, and the program prints the ring it landed in and the running total. After every round it checks
whether anyone has reached 200, and announces everyone who has. There is no board on the screen and no skill
involved: the only decision is which throw to make. [ORIGINAL-ARCHITECTURE.md](ORIGINAL-ARCHITECTURE.md) takes it
apart line by line.

## Who made it

The listing's header names Creative Computing of Morristown, New Jersey, and no author. Two independent game
catalogues credit David H. Ahl, and say the program was first printed in the third printing of *101 BASIC Computer
Games* (Digital Equipment Corporation, March 1975), before Creative Computing's *BASIC Computer Games* (1978),
edited by Ahl, reached a much wider audience. We have not seen the 1975 printing ourselves, so the Hall says
Creative Computing, 1978, with Ahl as the author the catalogues give.

## Where it went

*BASIC Computer Games* was among the best-selling computer books of its day, and its programs were typed in on
almost every home computer of the late 1970s. Our copy is the plain-text listing of the microcomputer edition.

## Facts and trivia

- All three throws average exactly 18 points a dart: 0.35·40 + 0.10·30 + 0.05·20 for Fast, 0.01·40 + 0.22·30 +
  0.34·20 + 0.42·10 for Controlled, and the same 18 for the underarm odds the program never used.
- The menu offers three throws but the program's branch sends throw 3 to the fast throw's odds. The underarm odds
  are in the listing on a line nothing ever jumps to.
- A fast throw can never score 10: its thresholds for 20 and for 10 are the same number.
- Typing 0 for a throw is not refused. With nowhere to branch for 0, the program falls through to the next line,
  the fast throw.
- The list of winners has room for ten. If eleven players cross 200 in the same round, the program stops with an
  error instead of congratulating them.

## Sources

- The program's own source, `bullseye.bas` (for every fact about how it plays).
- [Obsessive Gaming Chronology: "Bullseye"](https://obsessivegamingchronology.blogspot.com/2026/02/034-bullseye-never-tell-me-odds.html), for the attribution to David Ahl and *101 BASIC Computer Games*.
- [VideoGameGeek: DEC BASIC type-in version](https://videogamegeek.com/videogameversion/438450/dec-basic-type-in-version), for the March 1975 third printing.
- [BASIC Computer Games at Atari Archives](https://www.atariarchives.org/basicgames/), for the 1978 book.
