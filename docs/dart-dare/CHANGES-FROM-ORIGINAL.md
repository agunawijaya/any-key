# Dart Dare: changes from the original

The soul we kept: three throws with exactly the same average and very different nerve, first to 200, and a round
that is always finished before anyone wins.

## Kept

| In the original | In Dart Dare |
|---|---|
| A target of 10, 20, 30 and 40 | The same four rings, on our own concentric fairground board |
| Three throws: fast, controlled, underarm | The same three, with the same chances for a player of average timing |
| Every throw averages 18 | Still exactly 18; every throw card says so |
| First to 200 | First to 200 |
| Winners are checked only after the round | The round is always played to the end |
| Up to twenty players | Up to twenty in 1978 mode; up to eight around one screen in Party |
| One dart per turn | One dart per turn |

## Changed

| In the original | In Dart Dare | Why |
|---|---|---|
| The dart is one random number | You stop a needle; zones sized so average timing meets the 1978 chances | A choice of nerve should come with a moment of skill, without changing the odds the program promised |
| Throw 3 used the fast odds | Underarm has its own odds, as the program wrote them on line 220 | The author meant three throws; we finally throw the third |
| Everyone over 200 is announced, unranked | The highest score over 200 wins; equal scores share | A game for a table of friends needs one winner, or an honest tie |
| Text only | A first-person booth with a flying dart, a follow camera and a venue around it | The whole point of the collection |
| No randomize: the same game every run | Each game has its own seed; the Daily is the same for everyone | Variety, and a fair daily |

## Added

- The throw meter, in one-click and Pro two-click forms, and Steady hands, which stops it for you with average timing.
- Party mode with names, colours, a pass-the-dart card and a standings rail.
- Four rivals with faces and lines, each a different attitude to risk; Clutch plays by the numbers.
- The Solo Sprint ladder with par targets and medals; the Daily Dare with a share line.
- Thirteen keycaps through the Keyring.
- The Lantern Festival by day and night, signature moments for a throw, a bullseye, a miss and a win, and
  synthesised sound.
- Two more venues, the 1978 Rec Room and the Space Station, each with its own light, sounds and celebrations,
  changeable mid-game from the pause menu. They change only the picture: the same seeded game plays out dart for
  dart the same in all three.
- 1978 mode's booth stands in the rec room, beside a home computer of the kind the program was typed into.

## Left out

- The original's title screen and messages: every line of copy is new.
- The crash on the eleventh winner and the twenty-first name, outside 1978 mode.

## Faithful modes

**1978 mode** plays the program's rules turn for turn: typed player count and names (a comma ends a name, as
`INPUT` did), throws 1 to 3, 0 or a blank throwing fast, a fraction rounded by the branch, throw 3 using the fast
odds, the fast throw never scoring 10, winners found only after the round and announced together. Where the
original crashes, the terminal shows the error: the twenty-first name stops the program; more than ten winners
shows a "subscript out of range" glitch and then, unlike 1978, names them all. No players gives empty rounds until
Ctrl+C. Its dice never shuffle, so the same answers give the same game, as in 1978.

Where it has to guess: the exact numbers `RND` produced (we use our own fixed stream, so the games differ from a
real 1978 run while behaving the same way), and the dialect details that differ between BASICs (how `ON` treats a
fraction, whether a `FOR` loop runs once with no players). The terminal follows BASIC-80 for both.
