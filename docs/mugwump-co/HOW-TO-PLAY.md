# Mugwump & Co.: how to play

Find where the creatures hide before your tries run out. Each creature has its own tool, and each tool gives a
different kind of clue; read the clues together and the hiding place has nowhere left to be.

## Controls

| Key | Mouse or touch | What it does |
|---|---|---|
| Arrows, then `Enter` | Click a square | Use the tool on that square |
| `3` `7` `Enter` | | Type a square's two numbers (across, then up), then use the tool there. On the 15×15 and 20×20 grids, put a comma or a space between them: `1, 2` |
| `Backspace` | | Undo a typed number |
| `[` and `]` (or `-` and `+`) | Drag the ring | Make the lantern's ring smaller or bigger |
| `Enter` | Click the lantern again, or let go of the drag | Light the lantern |
| `Tab` | Tool buttons under the notes | On a safari, pick the next tool (`Shift`+`Tab` for the one before) |
| `Space` | Click again | Skip the animation, or close the journal page after a find |
| `J` | Journal button | Open the Field Journal (`Esc` or `J` closes it) |
| `F` (hold) | Fireflies button (hold) | Call the fireflies, when they are set to come on request |

Esc pauses, and the results card takes `R` and `H`, as in every Any Key game. In a hunt or a safari the pause menu
also opens **Game settings** over the map; Back or Esc returns to the hunt where it was. While the map has the keyboard on a
safari, `Tab` picks tools; `Esc` and the pause menu are the way out.

## The rules

Squares are numbered from (0, 0) in the south-west corner: the first number goes east, the second goes north.

**The Mugwump Hunt.** Four mugwumps hide, each in a square of its own choosing, so two may share one. You have ten
pebbles. Toss one at a square: if a mugwump is there, it's found. Every other mugwump sends back a ring, in its own
colour, that stops at its distance from your pebble; the distance is written beside the ring and in the margin,
rounded to one decimal. Find all four to win.

**The Hurkle Hunt.** One hurkle hides. You have five tries. Plant the weathervane on a square: if the hurkle is there,
it's found. Otherwise the vane points the way to go: north or south, east or west, or a mix of both. The ground the
reading rules out fades away. Find the hurkle to win.

**The Snark Hunt.** One snark hides. Set the lantern down on a square and give its ring a whole number of squares.
The light tells you whether the snark is inside the ring, outside it, or right on its edge (the edge glitters).
A ring of 0 looks right under the lantern: that is how you find it. There is no limit on tries, only a par to beat.

**The Muffle Hunt.** One muffle sleeps. You have ten tries. Read the thermometer on a square: if the muffle is
there, it's found. Otherwise it says whether this square is warmer (nearer the muffle), colder (further) or just as
warm as the last place you stood. The very first reading compares with camp, the tent in the south-west corner. The
dashed line halfway between the two places splits the ground, and frost covers the side the muffle isn't on.

**The Rootle Hunt.** One rootle digs. You have five tries. Stamp on a square: if the rootle is there, it's found.
Otherwise you count how many steps of tunnel lie between you, along rows and columns only. Every square that many
steps away makes a diamond of footprints.

When the tries run out, the creatures still hiding show themselves, circled, where they were.

**Mixed Safari.** Two to five creatures, each of a different kind, on the classic grid, and a budget of actions
shared between them. Each action uses one tool on one square. A tool speaks only for its own creature; the others
stay silent. But any tool set down right on top of a creature finds it, whatever its kind (the lantern too, with any
ring). The thermometer compares with the last place you stood, whichever tool you used there. Nothing on the shared
map is shaded or faded; the notes keep each creature's clue and how many squares it could still be in.

**Daily Hunt.** One Mixed Safari of four creatures a day, the same for everyone. Only your first try of the day
counts; you can play it again for practice. Share the result as a line of tool marks.

## Modes

| Choice | What changes |
|---|---|
| Mugwump Hunt | Four mugwumps, a pebble, distances |
| Hurkle Hunt | One hurkle, a weathervane, directions |
| Snark Hunt | One snark, a lantern, inside / outside / on; no limit on tries |
| Muffle Hunt | One muffle, a thermometer, warmer / colder |
| Rootle Hunt | One rootle, footsteps, steps along the tunnels |
| Classic grid, 10×10 | Mugwump 10, hurkle 5, muffle 10, rootle 5 tries; snark par 7 |
| Wide, 15×15 | Mugwump 12, hurkle 6, muffle 12, rootle 5; snark par 8 |
| Big Marsh, 20×20 | Mugwump 14, hurkle 7, muffle 13, rootle 6; snark par 9 |
| Shy creatures | After every third try, each creature still hiding may slip into a next-door square (diagonals too). You're told when it might have happened, never whether it did |
| Mixed Safari | Stroll (2 creatures, 12 actions, par 7), Marsh walk (3, 16, par 9), Wetlands (4, 20, par 11), The whole guide (5, 24, par 13) |
| Daily Hunt | A Wetlands safari, the same for everyone that day |
| 1970s mode | The three original programs on their own terminals |

## The 1970s mode

Three terminals, one per original program, each played turn for turn with its quirks. Every line on the screens is
new; what the programs do is theirs.

- **Mugwump** types on teletype paper. Guesses are two numbers with a comma between; fractions, negatives and squares
  off the grid are all accepted and get distances, cut short to one decimal. Ten turns, then the hiding places of
  the ones not found, then four more hide at once. A freshly loaded program always hides its first four in the same
  places, as the original did.
- **Hurkle** glows on a green screen: five guesses, a direction after each, and a new hurkle at once.
- **Snark** sits on a small 64-column screen. Its one-key questions wait ten seconds; leave the first one and the
  screen clears and asks again. A point must be whole numbers, a radius a whole number of 0 or more. No limit on
  guesses, and the count includes the one that finds it.

The programs never stop by themselves. Press Esc to pause; the pause menu loads the program again or leaves.

## Settings

| Setting | What it does |
|---|---|
| World | How the hunting ground looks and sounds: the Naturalist's Field Guide (a sketchbook marsh), the Dusk Pond (a pond at golden hour, or by moonlight) or the Glow Forest (a forest floor at a misty dawn, or glowing at night). The rules, the clues and the Daily Hunt are the same in every world. Change it any time, even in the middle of a hunt: pause, then **Game settings** |
| Fireflies | Always, while you hold `F`, or never. They hover over the squares a creature could still be in, once its clues narrow it to a dozen or fewer |
| Grid | 10×10, 15×15 or 20×20 (the safaris are always 10×10) |
| Shy creatures | Stay put, or shy (never on a safari) |
| Coordinates on the map | Show or hide the numbers along the edges |
| Animation speed | Relaxed, normal or brisk |
| Motion | Follow your device, reduced (the effects fade in instead of moving) or full |
| Sound | On or off |
| Forget my data | Clears this game's records, journal and keycaps |

## Scoring

A hunt is won or lost. The records keep, for every creature, grid and variant: hunts played, hunts won, the fewest
tries in a win and the quickest win. The Snark Hunt and the safaris also earn a medal: gold at or under par, silver
within three over, bronze for finding them all. The Field Journal counts every creature you've found, and each
creature's sketch fills in as you find more: 12 mugwumps, or 5 of any other kind, complete a page.

## Achievements

| Keycap | Tier | How to earn it |
|---|---|---|
| First Ripple | Common | Toss your first pebble |
| Full Pond | Common | Find all four mugwumps in one hunt |
| Two in One Hole | Rare | Find two mugwumps with a single pebble |
| Six Pebbles | Rare | Find all four mugwumps on the classic grid with six pebbles or fewer |
| Weather Eye | Common | Find the hurkle |
| Hurkle in Four | Rare | Find the hurkle on the classic grid within four tries |
| Big Marsh | Rare | Win a hunt on the 20 by 20 grid |
| Shy but Found | Rare | Win a hunt with shy creatures |
| Field Notes | Legendary | Complete a creature's sketch in the Field Journal |
| On the Ring | Rare | Draw a lantern ring that passes right through the snark |
| Lantern in Three | Legendary | Find the snark on the classic grid within three tries |
| Warmer! | Common | Find the muffle |
| Diamond Mind | Rare | Find the rootle on the classic grid within three tries |
| Mixed Bag | Common | Find every creature in a Mixed Safari or a Daily Hunt |
| Efficient Naturalist | Legendary | Earn a gold medal in a safari of four creatures or more |
| 1970s Seeker | Rare | Find a creature on each of the three 1970s terminals |
| Secret | Rare | Lucky from the very start |
| Secret | Rare | Some marshes never change |

## Tips

1. Start a Mugwump hunt near the middle: the rings are shorter and cross more often.
2. A mugwump's possible squares are where all its rings meet. Two rings of one colour cross in at most two places.
3. For the hurkle, plant the vane in the middle of the ground that's left, every time. Each reading then halves the
   ground both ways, and four tries always suffice.
4. For the snark, draw rings that cut the ground left in two. A ring through the squares left can say "on", which
   pins it to a handful at once.
5. For the muffle, think of the dashed line before you move: it always runs halfway between where you stand and
   where you stood. Stand so it cuts what's left in two.
6. For the rootle, stamp in a corner: the diamond becomes a straight line. Two corners cross in a single square.
7. On a safari, spend each action where it rules out the most, and finish off a creature pinned to one square with
   whichever tool helps another creature at the same time.
8. When the shy ones rustle, everywhere they could be grows by a square all round. Pin them down before the next
   third try.
