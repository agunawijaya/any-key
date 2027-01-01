# Backlog — Any Key

Work the owner wants done later. Each item is a brief for the architect to turn into a prompt when
the owner says "go". Nothing here is scheduled yet.

| ID | Game | Item | Size | Status |
|---|---|---|---|---|
| BL-001 | Bop Box (`music`) | A performer for every genre | M | done 2026-10-10 (a fifth view, Live: performers for all twelve styles, every instrument with its player; Lo-fi is the rooftop at dusk the owner picked) |
| BL-002 | Outta Here (`escape`) | A chaser with your own tricks: bomb and push | M | done 2026-10-10 (the Copycat, Hard only; keycap Copy That) |
| BL-003 | The Hall | Screens-in-planets on the orbit view | S–M | dropped 2026-12-26 (the owner had the Orbit view removed) |
| BL-004 | Don't Crater (`lander`) | A two-colour, 50:50 flag pattern | XS | done 2027-01-02 (Halves and Sides) |
| BL-005 | Don't Crater (`lander`) | An unlimited-fuel mode | XS | done 2026-10-10 (Free Flight; refills counted, stars and records kept, per the owner) |
| BL-006 | Outta Here (`escape`) | A pickup bomb that breaks every block, including stone | S | done 2026-10-10 (the Mega bomb, Normal and Hard; keycap Not Set in Stone) |

---

## BL-001 — Bop Box: a performer for every genre

### Why
Bop Box has 12 modes (`Orchestra`, `Pop`, `Jazz`, `House`, `Dangdut`, `Koplo`, `Lo-fi`, `Hip-hop`,
`Solo`, `PC Speaker '81`, `AI Remix`, `Original Score`), but the owner has watched it with the music
running and nothing on screen to look at. He wants every mode to show **someone actually performing**,
matched to how that genre is really played.

### What it is
A performer layer above (or replacing) today's falling-notes view, switched by the active mode:

| Mode(s) | Performer |
|---|---|
| `Solo` | One musician playing the instrument the player picked for that track |
| `Orchestra`, `Pop`, `Jazz`, `Original Score` | An ensemble: one figure per instrument voice in the arrangement (strings bowing, horns lifting, a drummer, a keyboardist), each animated to the part it is actually playing |
| `Dangdut` | A small *dangdut* combo: keyboard/organ, suling or seruling, gendang drummer, with the gendang player's hands doing the characteristic patterns |
| `House`, `Koplo` | A DJ at the decks/mixer, hands on the crossfader and a jog wheel, head bobbing on the beat |
| `Hip-hop` | A break-dancer, moves keyed to the beat (toprock into a freeze on a strong downbeat) |
| `PC Speaker '81` | The IBM PC 5150 itself, drawn as the machine: the single-channel PC speaker "playing" the tune, screen and keyboard lights pulsing with it (the engine already models this speaker in `lib/music/engine.ts`) |
| `AI Remix` | A robot in front of a laptop, typing/gesturing, screen glow reacting to the remix |
| `Lo-fi` | **Open — owner deferred this one to the architect.** Proposed default: a quiet room at night, rain on the window, a character at a desk with headphones and a cassette deck or turntable, swaying gently; a short written option (lamp light, cat optional, steam from a cup) should go to the owner as a one-line pick, not be decided silently |

All figures are drawn with code (SVG/Canvas), per the project's zero-raster rule — no photographic or
AI-generated stills. Instrument and hand movement should follow the actual notes/beat coming out of
`lib/music/engine.ts`, not a generic loop, so the performer visibly "plays" what is heard.

### Hard constraints
- Zero raster: every performer is drawn in code, no external art or 3D models.
- Must track the real engine output (note-on/off, beat), not a canned animation, so sound and motion
  stay in sync.
- Only `games/music/` (Bop Box); shared files (PROGRESS, catalog) touched only at the end.
- Owner checkpoint on the Lo-fi concept before it is built, and a hero-frame checkpoint showing one
  performer from each remaining mode before the rest are filled in.

### Size and risk
**Size M.** Twelve modes is a lot of surface, but most share a small set of performer "rigs"
(ensemble musician, DJ, dancer, machine, robot) reused with different instruments/props. Main risk is
scope creep (12 fully bespoke rigs instead of ~5 reusable ones) and the Solo/ensemble instrument set
not matching what `lib/music/engine.ts` can actually report per voice.

**Recommendation:** Claude Opus 5.5, effort `xhigh`, run as its own prompt after a short owner
decision on the Lo-fi look. Rough estimate: **≈ $35–70** (list-price equivalent; not billed per
token on a Claude Max plan).

---

## BL-002 — Outta Here: a chaser with your own tricks

### Why
Outta Here already gives the player wood blocks to push and glass to bomb (see the `chain-reaction`
and `pop` achievements). The owner wants at least one of the three chasers to play by the **same**
rules the player has: it can push wood out of its way, and it can drop a bomb to break glass or clear
a path — not just home in on the player.

### What it is
A new chaser behaviour (or a variant of an existing chaser, gated to a harder difficulty/mode so Run
and Chill stay approachable) that:
- pushes a wood block the same way the player does, when its path is blocked and a push is possible;
- can place a bomb against glass (or near the player) on a cooldown, matching the player's bomb rules
  (chain-reaction radius, fuse timing);
- is still fair to read: a clear tell before it bombs or pushes, so it doesn't feel like it cheats.

Likely fits as a fourth chaser or a stronger variant of an existing one, unlocked on Normal/Hard or a
specific Screen, never on 1980 mode (which should stay a faithful recreation of the original).

### Hard constraints
- Reuses the player's own push/bomb rules exactly — no separate, more powerful "enemy bomb."
- 1980 mode is untouched (historical accuracy).
- Keyboard-complete, reduced-motion safe, no change to existing achievements' meaning (a new one may
  be added for beating this chaser, following the existing tier scheme).
- Only `games/outta-here/` (`escape`); catalog/PROGRESS touched only at the end.

### Size and risk
**Size M.** The push/bomb logic already exists for the player and should be reusable for AI, but
teaching a chaser to use it well (when to push vs. go around, when a bomb is worth the fuse delay)
is a real decision-making problem, not just porting code.

**Recommendation:** Claude Opus 5.5, effort `xhigh` for the chaser's decision logic and fairness
tuning; could hand polish/tests to a cheaper model afterward. Rough estimate: **≈ $25–50**.

---

## BL-003 — The Hall: screens-in-planets on the orbit view

### Why
The orbit view of the Hall (`hall-orbit`) was flagged in the architect's own visual review as the
weakest screen: a player looking at it cannot tell what any of the games actually look like. The
owner's fix: put a monitor or TV on each planet that shows that game's own look.

### What it is
Each planet in the orbit view gets a small screen (CRT monitor, flat panel, or whatever fits that
planet's design) displaying a short, code-drawn loop of that game's real art — not a photo or video,
a tiny live render or a pre-baked SVG/canvas loop built from the same drawing code the game itself
uses (e.g. Don't Crater's lander against its terrain, Outta Here's asterisk and chasers, Bop Box's new
performer). This should read clearly at planet scale (small), so it may need a simplified "icon-sized"
version of each game's key visual rather than the full scene.

### Hard constraints
- Zero raster: the screen content is drawn/animated with code, reusing each game's own visual
  building blocks where practical, not a screenshot or recorded clip.
- Must not hurt orbit-view performance with five (growing) animated screens running at once; cheap
  enough to run continuously, or paused when off-screen/unfocused.
- Works in both light and dark Hall themes.

### Size and risk
**Size S–M.** Conceptually simple, but needs a small "preview renderer" per game that's cheap enough
to run five-at-once in the Hall, which is new infrastructure, not just a visual tweak. Risk grows with
each future game added to the Hall (every new game needs its own preview).

**Recommendation:** Claude Opus 5.5, effort `high`–`xhigh` for the shared preview-screen component and
the first two previews (to set the pattern); remaining games' previews can follow at `high` or handed
to a cheaper model. Rough estimate: **≈ $20–45**.

---

## BL-004 — Don't Crater: a two-colour, 50:50 flag pattern

**Status: done 2027-01-02 (Halves and Sides).** Both orientations shipped as `halves` and `sides`; the emblem ink is chosen to read on both colours it straddles.

### Why
The flag designer (`lib/lander/flags.ts`) already offers `solid`, `stripes` (3 colours, horizontal
thirds), `bars` (3 colours, vertical thirds), `diagonal`, `cross`, `chevron`, `dots` and `canton`. The
owner wants a simple **two-colour flag split exactly in half**, matching real-world bicolour flags
(e.g. a top/bottom or left/right 50:50 split), which none of the current patterns do.

### What it is
A new `FlagPattern` value — e.g. `"halves"` — that fills the flag with two of the three chosen colours
(ignoring the third, or using it for the emblem's outline/contrast as other patterns already do),
split 50:50. Simplest fit with the existing code: a horizontal split (top half / bottom half), drawn
the same way `stripes`/`bars` already are in `pattern()`; a vertical (left/right) variant can be a
second option if the owner wants both orientations rather than one.

### Hard constraints
- Follows the existing `FlagDesign`/`pattern()` shape in `lib/lander/flags.ts` exactly — same 90×60
  canvas, same three-colour tuple, same `readableOn`-based emblem contrast handling.
- No change to other patterns, shapes, or the random-flag generator beyond adding the new pattern to
  its pick list.

### Size and risk
**Size XS.** A few lines in `flags.ts` (one new case in `pattern()`, one new entry in
`FLAG_PATTERNS`) plus updating any flag-preview tests/snapshots. Lowest-risk item in this backlog.

**Recommendation:** Can ride along with any other Don't Crater prompt, or run alone at Claude Sonnet
5.5, effort `high`. Rough estimate: **≈ $2–6**.

---

## BL-005 — Don't Crater: an unlimited-fuel mode

### Why
Fuel is scarce everywhere in Don't Crater today (Live, Ten-Second, Missions, Daily Drop, 1979 mode),
and the `hoverslam` achievement even scores how much of it is left on landing. The owner wants a mode
where fuel never runs out, to just fly and land without that pressure.

### What it is
A fuel toggle (or a new preset) most naturally attached to **Free Flight**, since that's already the
no-pressure, explore-the-terrain mode: with it on, the throttle still burns fuel visibly (so the HUD
and sound stay honest) but the tank never empties. Suggested shape:
- A "Fuel: Unlimited / Limited" switch on the Free Flight setup screen (and/or in general settings),
  defaulting to Limited so nothing changes for players who don't touch it.
- Unlimited fuel is **excluded from scoring and achievements** that depend on fuel (`hoverslam`, and
  any leaderboard/best-run tracking) — it's a practice/sandbox setting, not an easier way to earn them.
- Missions, Daily Drop and 1979 mode keep real fuel limits always; the toggle does not reach them, to
  keep missions meaningful and the Daily Drop fair across players.

### Hard constraints
- Never available in Missions, Daily Drop, or 1979 mode (historical accuracy and fair daily
  competition).
- A run flown with unlimited fuel must not count toward `hoverslam` or any fuel-based record.
- Only `games/dont-crater/` (`lander`); catalog/PROGRESS touched only at the end.

### Size and risk
**Size XS.** The fuel-burn calculation already exists; this mostly means a settings flag that skips
the "tank empty" check and HUD warning, plus making sure scoring code reads that flag. Low risk — the
only care needed is keeping it out of Missions/Daily/1979 and out of fuel-based achievements.

**Recommendation:** Can ride along with any other Don't Crater prompt, or run alone at Claude Sonnet
5.5, effort `high`. Rough estimate: **≈ $2–6**.

---

## BL-006 — Outta Here: a pickup bomb that breaks every block, including stone

### Why
Today's bombs only ever clear glass — wood must be pushed and stone can't be touched at all ("stone
has to be walked round"). The owner wants a special bomb the player has to go find: pick it up at a
fixed spot on the board, and it can blow up **any** block type, stone included. Once taken, that spot
is empty, and a fresh one of these bombs appears somewhere else on the board.

### What it is
A new, rarer bomb type, separate from the player's regular bombs:
- **Fixed pickup spots**, not a falling item like `letter`/`chain3`/`rush` — a small number of marked
  tiles on the board where this bomb sits and waits, so finding one is a small navigation goal, not
  luck from the falling-block RNG.
- Walking onto the spot picks it up (adds one "mega bomb" to the player's inventory, separate from the
  normal bomb supply/cooldown).
- Placing it works like a normal bomb (same button, selected when the player is carrying one, or an
  automatic "use mega bomb first" rule) but its blast breaks **wood, glass and stone** in its radius —
  stone's special case goes away for this one bomb only.
- The instant it's picked up, the game immediately **places a new one** at another valid spot (not the
  same tile, not already occupied by a block/enemy/the player), so there is always exactly as many on
  the board as the level design calls for (likely one at a time to start).

### Hard constraints
- The player's regular bombs are unchanged: still glass-only, still the existing fuse/chain rules.
- 1980 mode is untouched (historical accuracy) — this is a Normal/Hard (or dedicated mode) feature.
- The mega bomb must always be reachable and its respawn spot always a legal, empty tile — never
  trapped behind stone it can't itself reach yet, and never on the exit or under the keys.
- A new achievement fits naturally here (e.g. breaking stone for the first time), following the
  existing tier scheme; no change to existing achievements' meaning.
- Only `games/outta-here/` (`escape`); catalog/PROGRESS touched only at the end.

### Size and risk
**Size S.** The bomb/explosion code already exists and mostly needs a new block-type check (stone
breaks too, for this bomb only) and a small "fixed pickup, respawn elsewhere" system, which is new but
not large. Main risk is level design: placing and respawning pickups so a stone-locked area is never
required before a mega bomb can reach it, and keeping it rare enough to stay a treat, not a trivializer.

**Recommendation:** Claude Opus 5.5 or Sonnet 5.5, effort `high`, as its own small prompt (or folded
into BL-002 if both are built in the same session, since both touch bomb rules). Rough estimate:
**≈ $10–25**.
