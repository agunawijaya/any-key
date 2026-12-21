# Hold the Hill: how to play

Two field guns face each other across a hill: Blue on the left, Red on the right. You lay your gun by an angle and a
speed, read the wind, and fire. Land a shell on the other gun and the battle is yours. But every time a shell
leaves a barrel a man walks out of each camp, so the longer you take, the thinner both companies get.

The game menu offers four ways to play, with Records and Settings beneath them:

| Way to play | What it is |
|---|---|
| **Classic** | The 1982 duel against a computer commander or a friend; one battle, or the best of three or five |
| **The Long War** | Nine battles in three seasons against the computer; the men you lose stay lost |
| **Daily Hill** | One battle a day, the same hill, wind and enemy for everyone |
| **1982 mode** | The original program's own screen, with typed numbers, two players at one keyboard and every quirk |

## Controls

On the play screen of Classic, the Long War and the Daily Hill, when it is your gun's turn:

| Key | Mouse, touch or pad | What it does |
|---|---|---|
| `↑` `↓` | Gamepad: stick or D-pad up and down | Raise or lower the barrel by a degree. With `Shift`, five degrees |
| `←` `→` | Gamepad: stick or D-pad left and right | Take a unit of speed off or put one on. With `Shift`, ten |
| `0`–`9` | The two number fields | Type the angle and the speed. The angle field is selected for you at the start of every turn; `Tab` moves to the speed |
| `Enter` or `Space` | **Fire**; gamepad `A` | Fire. (`Space` types a space, harmlessly, while a number field is selected; `Enter` always fires) |
| | Drag back from anywhere on the hill, then let go | The slingshot: see below |
| | Gamepad shoulder buttons | Make the pad's steps five times bigger |
| `Esc` | The pause button | Pause; `Esc` again goes back to the battle |

The angle runs from 1 to 179 degrees, measured up from the ground towards the other gun; 90 is straight up, and
anything over it fires over your own shoulder. The speed runs from 1 to 999. A zero in either is refused: **Fire**
stays disabled until both numbers are something. Every battle starts the dials at 45 degrees and speed 120; after
that each gun remembers what it last fired in that battle. Arrow and pad steps repeat while the key is held.

While you dial, the barrel on the hill follows the angle you have set.

**The slingshot.** Press anywhere on the hill and pull away from the direction you want to fire, as you would draw
back a catapult, then let go. A band stretches from where you pressed to where the pointer is, with a dotted line
beyond it showing where the shell will start out. The direction of the pull lays the barrel, the length of the pull
sets the speed, and letting go fires. A very short pull (under about fourteen pixels) is ignored, so you can change
your mind by letting go near where you started.

In a game against a friend at one keyboard, the panel names the gun whose turn it is ("Blue gun", "Red gun") and the
two of you take turns with the same controls. Against the computer the panel says the commander is laying the
gun, and the keys do nothing until it has fired.

## What a battle is

1. Both companies start at 101 men. Before the first shot a man deserts from each, so the first gun is laid with
   100 men on each side. (Before every shot after that, one more leaves from each camp.)
2. The gun whose turn it is fires. The shell flies, the ground or a gun stops it, and the landing is judged.
3. If the battle goes on, the wind may change (varying wind only), the turn passes, and a man walks out of each camp.

The camps are drawn with every man: you can count them. The ones who desert slip out of the back of the camp and
away over the hill. The ones a near miss kills fall where they stood.

## Reading the wind

The wind is on the bar at the top of the screen, between the two companies: a figure in miles an hour, and an
arrow showing which way it blows. It is also drawn on the hill, in case you are looking at the guns: each camp has a
windsock and a flag, the clouds drift with it, and the smoke over the craters leans downwind.

The wind pushes the shell in two ways. It drifts the shell sideways all the time, and it also keeps nudging its
speed, so the longer a shell is in the air, the more the wind carries it, and by more than in proportion. A high
lob suffers far more than a flat shot. A wind that blows against you needs more speed; one that blows with you needs
less.

With a **steady** wind, the figure on the bar is the wind for the whole battle. With a **varying** wind the figure is
the wind for the shot about to be fired, and it changes before every shot, by a little or a lot depending on the
level you chose. The base wind it wanders around is the same for the whole battle.

## What a landing means

The hill is 320 columns across. A shell flies until it reaches the ground, and what happens next depends on where.

| Where it lands | What happens |
|---|---|
| **Within one column of the other gun** | A hit. The battle is over and you win. The gun goes up in a burst and every man left in that company counts as a casualty |
| **Within eight columns of the other gun** | A **near miss**. It digs a crater, and kills men: the number is the company's strength divided by twice the distance in columns, rounded down. For a company of 100: 50 at one column, 25 at two, 16 at three, 12 at four, 10 at five, 8 at six, 7 at seven, 6 at eight |
| **A near miss that leaves under 10 men** | Counts as destroyed, just like a hit. The company is broken, the battle is over and you win |
| **Anywhere else on the hill** | A **crater**. The ground drops in a bowl seven columns wide, up to four units deep at the middle, and it stays dug for the rest of the battle. Repeated shots can lower a hill, or dig a gun a pit |
| **No crater** | Within six columns of either edge of the field, or on very low ground (below a height of 9), a shell digs nothing |
| **Off either edge of the field** | The shell is lost. Nothing happens to anyone except that the turn passes |
| **Within one column of your own gun** | You have shelled yourself. Your company is destroyed and the other side wins. A shell lands there only if it is in the air more than half a second, so a steep lob that falls back is the danger |

A shell that touches the ground in its first half second is ignored, and flies on. That is what lets a very flat shot
start from a gun on a lip.

## The misfire

When a company is down to **five men or fewer**, its gun cannot be laid. Whatever you typed is thrown away: the
shell goes up with no speed, falls back on the gun that fired it, and the company is destroyed. The other side
wins. You can only get there if a battle drags on, or if a near miss has weakened a company without breaking it
(it must survive with ten or more, then lose five more men to desertion).

## Modes

### Classic

The 1982 duel. Choose:

- **Opponent.** One of three computer commanders, or a friend at the same keyboard. They read only what a player
  can see: the ground as it is drawn, the wind figure and arrow, and where their own shells fell. None of them knows
  your plan.
  - *Cautious* lays its gun steep, lobs high and creeps in on you, correcting by only part of each miss.
  - *Aggressive* lays its gun flat and fast, over-corrects, remembers only its last two shells, and now and then fires on a whim.
  - *Methodical* brackets: it remembers four shells and halves the gap between the last one short and the last one
    long. It is the strongest.
  Each commander has small habits of its own (how much it trusts its wind rule, how steady its hand is) that change
  from one game to the next.
- **Battles.** One battle, or the best of three or five. The side that wins enough battles (1 of 1, 2 of 3, 3 of 5)
  takes the series.
- **Wind.** Steady, or varying, with a level from 1 to 20 for how far it wanders from shot to shot (the slider starts
  at 5). In Classic the wind can never come out at nothing: a varying wind that would is drawn again, and a steady one is made 1 mph to the right.

Blue (the left gun) is you, or the first player. A coin toss decides who fires first in the first battle. After that,
**the side that lost opens the next battle**, with one exception: after a near miss that broke a company, the winner
opens. Your choices are remembered for next time.

### The Long War

Nine battles in three seasons, against the computer. You are Blue; you fire first in the first battle. The war keeps a
ledger between battles and is saved in your browser, so it can be taken up again from the menu (**The Long War:
continue**), or abandoned.

| Season | Battles | The commander | The weather |
|---|---|---|---|
| Spring | 1–3 | Cautious | Light winds that wander between shots (level 6, base wind at 60%) |
| Summer | 4–6 | Methodical | A steady breeze for the whole battle (base wind at 40%) |
| Autumn | 7–9 | Aggressive | Strong winds, changing every shot (level 14, full base wind) |

The rules that make it a war:

- **Strength is carried.** The men left in your company at the end of a battle, after desertion and near misses,
  are the men you bring to the next. The same holds for the computer.
- **The winner keeps everyone and gains five volunteers.** (A company never goes above 101.)
- **A direct hit costs the loser dearly.** If a gun is destroyed (by a hit, by its own shell, or by a misfire), its
  crew of four are lost, and a quarter of the men who are left. So 80 men become 76, and then 57.
- **A company broken by a near miss keeps the survivors it has.** There are fewer than ten of them.
- **Reinforcements** of 25 come to both companies at the start of each new season (that is, before battles 4 and 7),
  up to the limit of 101.
- **The 12-man floor.** If a company would take the field with fewer than twelve men, it cannot fight, the war ends,
  and that side has lost it. If both are under twelve, the smaller company loses; on a tie, you do. Since a near
  miss that breaks a company leaves it under ten, a near miss in the middle of a season can end the whole war on
  the spot. At the end of a season the 25 reinforcements save the loser.
- **Who opens the next battle** is decided by the same rule as in Classic.
- **Winning.** If no company breaks, after the ninth battle the war goes to the side that won most battles. If
  those are level, the side with the fewest casualties wins; if those are level too, the war is a draw.

The ledger shows battles won, how many of each side's men fell and how many left, and shots fired. Leaving a battle
half-fought takes the war back to before that battle.

### Daily Hill

One battle a day. The date on your own clock decides the field, the wind and the opponent, so everyone with the same
date plays the same battle. You hold the left gun and fire first.

- The commander goes round Cautious, Methodical, Aggressive, day by day.
- The wind alternates by day: a varying wind at level 8 one day, a steady wind the next.
- You can fight today's hill again, but **only the first result of the day counts**, and only that one can be shared.
- The share text is a title and number, "Won in 5 shots · 63 men left" (or "Lost after"), and a row of marks, one for
  each of your shots: short of their gun, long of it, a near miss, or the hit.

### 1982 mode

The program as it ran, on its own screen: four colours in 320 by 200, a cyan hill, white guns, and the status rows
across the top. There is no computer commander: it is two players at one keyboard, the left gun and the right.

It asks its questions on the screen first, each answered with `Enter`:

1. **The screen**: type 0 for a black screen or 1 for blue.
2. **Whether the wind changes between shots**: Y or N.
3. If you said Y, **how much it changes**: a number from 1 to 20.

An answer it does not accept is simply ignored and asked for again. Then the bugle sounds and the first battle starts.
The right gun always fires first in the first battle. (The program picks its first side by a formula that gives the
same answer every time.)

To fire, type **the angle, a comma and the speed**, such as `45,120`, and press `Enter`. Backspace works; decimals
are accepted; at most eleven characters. A zero, or something that is not a number, in either place is refused
without a word and you are asked again. The shell crosses the screen step by step, leaving a dotted track.

When a battle ends, the screen shows the casualties for the left and the right, and asks **ANOTHER?** Type N to stop;
anything else starts another battle on a new hill, with the same wind setting, and the side that lost opens it (or
the winner, after a near-miss kill). Strengths and totals start again from nothing each time.

**The dead calm.** With a *steady* wind, about one battle in a hundred draws a wind that rounds to nothing. The
original program then rerolled the wind in a loop that could not change anything, and froze for ever. So does this
screen: it shows a note that it is waiting for a wind that cannot come, and accepts no more typing. The only way out
is the pause menu. Only 1982 mode does this; every other mode redraws the wind or sets it to 1 mph to the right.

The 1982 mode uses the original's rules exactly, the degree-constant slip included (see
[CHANGES-FROM-ORIGINAL.md](CHANGES-FROM-ORIGINAL.md)). The wording, the dot-matrix lettering and the bugles are ours.

## Settings

| Setting | Choices | What it does |
|---|---|---|
| **Camera** | By the mode (default), Follow the shot, Whole field | *By the mode* watches the whole field in Classic and follows the shell in the Long War and the Daily Hill. *Follow* frames the gun that is aiming, rides along with the shell over the top and holds on the burst, then comes back to the next gun. *Whole field* keeps everything in view. With reduced motion on, the camera cuts instead of gliding, and shows the whole field while a shell flies |
| **Arc guide** | On (default), Off | Shows the arc of your last shot, faintly, in the sky while you lay the next one. Off: remember it yourself, as in 1982 |
| **1982 screen** | Black background, Blue background | The screen's background colour. The 1982 mode's first question can change it |

Settings and records are kept in this browser only. **Forget this game** clears them, keycaps included. Light and dark
follow the Hall's appearance and switch live: the day is a golden hour, the night has a moon and burning craters.

## Keycaps

Twelve keycaps for the Keyring, two of them secret.

| Keycap | How |
|---|---|
| **One Shell** (rare) | Win a battle with your first shot |
| **Close Enough** (common) | Break the other company with a near miss |
| **Full Camp** (rare) | Win with 80 or more men still in your camp |
| **Into the Wind** (common) | Win a battle, by a hit or a near miss, in a wind of 30 mph or more |
| **Over the Top** (common) | Hit the other gun with a shell that climbed out of the top of the sky |
| **Three Commanders** (rare) | Beat the cautious, the aggressive and the methodical commander |
| **The Long War Won** (rare) | Win The Long War |
| **Unbroken** (legendary) | Win The Long War without losing a battle |
| **King of the Hill** (rare) | Win seven Daily Hills |
| **Monochrome Not Required** (common) | Finish a battle on the 1982 screen |
| Two secret keycaps | One for a shell that comes home to the wrong gun. One for a company that stayed on the hill too long |

In a game with a friend at one keyboard, the battle counts for both of you.

## Tips

- **Find the range with the first shell, then correct.** Your first shot is a guess. Look at where it came down
  and move the speed, not the angle: one angle for the whole battle is how a patient player brackets.
- **Use the arc guide.** Your last arc stays in the sky; to go further, add speed, and compare.
- **Mind the hill.** A flat shot that hits the near slope digs a crater there and stops. A higher angle clears it. And a
  crater is permanent: you can dig the hill down, or dig a pit in front of your gun.
- **Near misses are worth having.** Just short of their gun costs them men, and under ten means you have won.
  At a distance of one column from their gun, half the company goes.
- **Lobs are at the wind's mercy.** In a strong wind, a flatter shot is more reliable than a high one.
- **Time is on nobody's side.** Both companies lose a man every shot, so a long battle ends in misfires. The company
  with fewer men reaches five first.
- **Don't lob at your own feet.** A steep shell at low speed can fall back on your own gun.
- **Against the methodical commander, do not dawdle.** It brackets, so a few shots usually find you.
- **The swapped degree constant is built in.** You do not have to correct for it; it is the same for both guns.
