# Flipwire: how to play

Light every lamp on the panel. Each lever flips its own lamp, and also another lamp it is secretly wired to. Press
levers, watch what changes, and work out the wiring.

## Controls

| Key | Mouse or touch | What it does |
|---|---|---|
| `1` to `9`, `0` | Click a lever | Press that lever (on a row of ten, `0` is the tenth) |
| Arrows, then `Enter` | | Move between levers on any board and press the chosen one |
| `M`, then two levers | Drag from one lever to another | Pencil a guessed wire ("I think 3 lights 7"); `G` picks the ghost as the far end |
| `Z` | Undo | Take back the last press (Classic and Light Boards, if undo is on in Settings) |
| `R` | Reset | Put the lamps back as they started |
| `N` | New board | A new Classic board (asks first if this one isn't lit) |
| `I` | Hint | Light Boards: point at one press of a shortest solution |
| `J` | Notebook | Show or hide the notebook |

## The rules

**A press.** Pressing a lever flips its own lamp (dark to lit, lit to dark) and every lamp it is wired to. On the
switchboard, a proven wire runs from the lever, across the glass, up to the lamp it flips. Wires are one-way:
lever 3 lighting lamp 7 says nothing about what lever 7 does.

**The ghost.** Some levers are wired to a lamp that isn't on the panel. When you press one, only its own lamp seems to
change, and at the far end of the panel a hidden bulb flickers: you have caught the ghost switch. It has no lever,
and its lamp doesn't need to be lit.

**The echo.** Press the same lever twice in a row and it uses a second, different wiring, drawn in green. The second
press flips its own lamp back and one other lamp. You never need the echo to win, but it can save presses.

**Reset.** `R` puts the lamps back to the start. In Classic Wiring and the Daily your presses still count, as they
did in 1978; on Light Boards the count starts again.

**Undo.** On Light Boards an undo gives the press back. In Classic Wiring it puts the lamps back but the press still
counts: you have seen what that lever does.

**How to think about it.** Every lever is a switch for a fixed set of lamps, and pressing it twice cancels out. So
the order of presses (apart from the echo) doesn't matter: only which levers you press, once each. A good plan is
to press each new lever once while it can help (a dark lamp), note what it does, and as soon as you know enough,
light the rest by choosing the levers whose pairs add up to exactly the dark lamps. Mathematicians call this
arithmetic "modulo 2" or "GF(2)": 1 + 1 = 0.

## Modes

| Mode | What | For |
|---|---|---|
| Classic Wiring | Ten levers, hidden wiring, one ghost, the echo, a new board each time. Beat the 1978 standard of twelve presses | Everyone |
| Hidden Circuits | Thirty hidden-wiring boards in six chapters; each chapter hides a new idea, and its title is the only clue | Deduction, step by step |
| Light Boards | Twelve boards with visible wiring (rows, rings, grids, honeycombs), each with a par | Planning, not guessing |
| Daily Wiring | One hidden board a day, the same for everyone; no undo; share your result | A daily habit |
| 1970s mode | The 1978 program on a terminal: type a number, read the line of X's and O's | Curious minds |

**Hidden Circuits.** Chapter one is open from the start; each later chapter opens when you light the last board of
the one before. All the boards of an open chapter can be played in any order. Your notebook stays with each board:
wires you have proven stay drawn behind the glass and your pencilled hunches stay on it, so a second visit starts
where you left off. Each chapter has a **Circuit Diagram** page that draws, like an engineer's sheet, every wire you
have traced on its lit boards. Some boards wire neighbours to each other in plain sight, drawn as plain brass
strapping; the copper wires are the ones you have to find.

In 1970s mode, `0` puts the X's back (keeping your count), `11` starts a new puzzle, and the program's own odd
rules are all there.

## Settings

| Setting | What it changes |
|---|---|
| Style | How the board looks: Brass Switchboard, Neon Tubes, Paper Lanterns or Glow Sea. Only the drawing changes; boards, pars and dailies are the same in every style. You can also change it mid-game from the pause menu (Board style) |
| Notebook | Draw nothing (pencil every wire yourself), draw proven wires, or also ring the levers you haven't tried |
| Undo | Allow `Z` in Classic Wiring and Light Boards |
| Motion | Reduced motion: no sparks or flicker, simple fades. Applies to the whole collection |
| Sound | On or off for the whole collection |

## Scoring

- **Classic Wiring:** your presses against the 1978 standard of twelve, and against the fewest possible (par).
- **Hidden Circuits:** gold at par, silver within two of par, bronze for any solve; and how many of the board's
  hidden wires you have traced.
- **Light Boards:** gold at par, silver within two of par, bronze for any solve. A hint costs the gold.
- **Daily Wiring:** your presses against par, and whether you caught the ghost.

## Achievements

| Keycap | How |
|---|---|
| First Light | Light every lamp on any board |
| Under Twelve | Light a Classic board in twelve presses or fewer |
| Ghost Hunter | Catch the ghost switch |
| Double Back | Finish a board with an echo you had already seen |
| Perfect Circuit | Light a Classic board in its fewest possible presses |
| Par Excellence | Light a Light Board in par |
| Full Grid | Light every Light Board |
| Daily Electrician | Finish seven Daily Wirings |
| Paired Up, Ghost Mapper, Echo Location, Round Trip, Web Weaver | Light every board of Hidden Circuits' chapters one to five |
| Live Wire | Light every board of the last chapter |
| All Gold | Gold on all thirty Hidden Circuits boards |
| Diagram Collector | Trace every hidden wire of every Hidden Circuits board |
| One secret keycap | Hidden in 1970s mode |

## Tips

- A dark lamp is a free experiment: pressing its lever can only help that lamp.
- A press that lights only its own lamp is the ghost's lever. Remember it: it is the one way to flip a single lamp.
- Two levers wired to the same lamp cancel there, and together flip just their own two lamps.
- A lever pressed twice in a row flips its two partners (the main one and the echo one) and leaves its own lamp as it was.
