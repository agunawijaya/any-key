# Prompt 12 — Bop Box: Encore (polish pass, song + two genres + breakdance upgrade)

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Own folder: touch only `lib/music/**`,
> `components/bopbox/**`, their tests, and `docs/music/**`. Do not touch other games. Dev server port 3210
> (Playwright 3211) unless another session is already running — then pick 3220 and say so in your first message.
> Recommended split: see §9 "Who does what." No new game, no Hall/manifest changes, no new `prompts/README.md`
> row beyond the one already added for this file.

This is a **polish prompt**, not a new-game prompt: Bop Box is shipped (BL-001 is already done — a performer
for all twelve styles). This wave only adds one song, two genres, and a better breakdance show. Don't rebuild
anything that already works.

## 0. Read first

1. `CLAUDE.md` (all 11 hard rules — §3 zero-raster and §7 humanized code matter most this wave), `AGENTS.md`,
   `.claude/skills/retro-reborn-builder/SKILL.md`.
2. `docs/music/ARCHITECTURE.md` (or the closest doc under `docs/music/` if that exact name doesn't exist — check
   `docs/` for the real path and read whatever covers the arrangement/performer split before changing either).
3. Source you will extend, read in full before writing anything:
   - `lib/music/songs.ts` — the `SongSource[]` shape and the file's own rule: public-domain melodies only,
     transcribed fresh, never copied from the 1981 program.
   - `lib/music/arrange/index.ts` — `StyleId`, `STYLES`, the `arrange()` dispatch map.
   - `lib/music/arrange/styles.ts`, especially `dangdut()` and `koplo()` — closest templates for the two new
     genres.
   - `lib/music/arrange/patches.ts` — the `PATCH` table and `DRUM` map. Reuse what's there before adding
     anything: `PATCH.churchOrgan`/`organ`, `PATCH.muteGuitar`, `PATCH.fingerBass`, `PATCH.cleanGuitar` cover
     reggae; `PATCH.mandolin` (fast-picked, bright) and `PATCH.celliPizz` (plucked, low) cover keroncong's
     cuk/cak and plucked-cello-as-bass roles. Only add a new `PATCH` entry if nothing already there fits —
     say so in your first message if you do.
   - `lib/music/arrange/studio.ts` — the `Studio` helper methods (`track`, `lead`, `comp`, `bass`, `pad`,
     `drums`, `walkingBass`, `sidechain`, `roll`, `arp`, `harmony`) you'll compose the two new genres from.
   - `lib/music/perform/plans.ts` — `BarInfo`, `barMap()`, and specifically `DanceMove` / `DanceStep` /
     `dancePlan()`, the sequencer deciding which breakdance move plays on which bar.
   - `components/bopbox/live/shows/cypher.ts` — the current hip-hop performer show: `keyFor()`, `PALETTES`,
     the `Cypher` scene, the `Figure` limb-draw order, the boombox prop.
   - One sibling show file in full (e.g. `band.ts` or `jazz.ts`) to confirm the `Scene`/`Figure`/`Painter`
     conventions before touching `cypher.ts`.
4. Reference, read-only, never copied: none for this wave — no original BASIC source applies to Bop Box's new
   content, since songs/genres/dance are all original additions, not ports.
5. This whole prompt; §9 ("Who does what") governs how you divide the work, overriding your own default
   instinct to do everything serially yourself.

## 1. What already exists (don't rebuild this)

- 12 styles, each with a `Studio`-based arranger in `styles.ts` and a matching performer "show" in
  `components/bopbox/live/shows/`.
- A Solo mode with 18 playable instruments (`SOLO_INSTRUMENTS`).
- 11 songs, lettered A–K, all public-domain, each with `melody`/`chords` in the project's own text notation.
- A working hip-hop breakdance show (`cypher.ts`) with four moves: `toprock`, `drop`, `sixstep`/`kick`,
  `freeze`. This wave extends it; it does not replace it.

## 2. New song — "Sirih Kuning"

- Add one `SongSource` to `lib/music/songs.ts`, next letter after `K` (so **`L`**), `id: "sirihKuning"`.
- It's a traditional Betawi (Jakarta) folk song with no individually credited composer in available sourcing —
  treat it the same way the project already treats its other 11 tunes: `composer` names the tradition, not a
  person (e.g. `"Betawi folk song, traditional"`), matching the house style already used for similarly
  anonymous-origin pieces.
- Transcribe the melody fresh, by ear, into the project's own note-notation, the same way the other ten tunes
  were transcribed — never paste or adapt a transcription from an external lead sheet, lyric site, or sequencer
  file verbatim; write it the way `songs.ts`'s own header rule already requires. Keep it short (one or two
  verses), matching the length of the other 1981-era excerpts in the file, not a full-length arrangement.
- Pick `meter`, `bpm`, `tonic`/`mode`, and `character` to fit a light, bright folk tune (likely `4/4` or a
  compound meter, major or a pentatonic-flavored major — use your own ear and the existing `songs.ts` patterns
  as a guide). Pick an unused `color` from the existing palette's spirit.
- Add it to whichever song-select UI lists the 11 existing songs by id/letter (search for where `SOURCES`/
  `songs` is enumerated outside `songs.ts` — likely a menu or picker component) — don't leave it orphaned.

## 3. Two new genres — Reggae and Keroncong

Add both the same way `dangdut`/`koplo` exist today: one arranger function in `lib/music/arrange/styles.ts`,
one `STYLES` entry + `StyleId` member + dispatch-map line in `lib/music/arrange/index.ts`, one performer show
file in `components/bopbox/live/shows/`, and a `STYLES` keyboard `key` that isn't already taken.

**Reggae**
- Arrangement: off-beat "skank" chord stabs on 2 and 4 (`PATCH.muteGuitar` or `cleanGuitar`), a prominent,
  melodic bassline that often rests on the downbeat (`PATCH.fingerBass`), an organ "bubble" comping pattern
  (`PATCH.organ` or `churchOrgan`), and a one-drop drum pattern (kick and snare together on beat 3, hi-hat
  steady) — write this as a new drum-pattern string alongside the existing "four"-meter patterns.
- Performer: a small relaxed band — one guitarist doing the skank motion (short upward strum, body dips on the
  off-beat), a bassist who sways rather than bounces, an organist with a loose wrist "bubble" motion. Backdrop:
  warm, loose, late-afternoon — your call on exact palette, kept in code (zero raster, per CLAUDE.md §3).

**Keroncong**
- Arrangement: a fast-picked arpeggiated figure on `PATCH.mandolin` standing in for cuk/cak, a plucked bass
  line on `PATCH.celliPizz` standing in for the cello-as-bass role, a soft `PATCH.flute` or `PATCH.violin` line
  doubling or answering the melody, gentle guitar or ukulele-style comping underneath.
- Performer: a small seated combo, relaxed, night-time feel — a plucking hand motion for the mandolin/cuk
  player distinct from the strum motion used elsewhere, a calmer, more upright posture for the seated
  cellist-bassist.

Both genres apply to **every** song, like the other ten styles — don't special-case which songs can use them.

## 4. Breakdance upgrade — the headline item

The current show (`cypher.ts` + `dancePlan()` in `plans.ts`) has four moves and reads as flat. The brief is:
**moves that look amazing, powerful, and applause-worthy** — not a literal copy of any other game or
character's choreography (Krafton's PUBG emotes are copyrighted and off-limits to reproduce; don't attempt to
reconstruct them). Build original power-moves instead, drawing on real, unowned breakdance technique names and
silhouettes as inspiration for the *shape* of the motion, not any specific media.

Add these `DanceMove` values to `plans.ts` (extend the union, extend `DanceStep`, extend `dancePlan()`'s
placement logic so each move lands on a musically sensible moment — a `drop`, a `build` peak, a `phraseEnd`,
etc., the same way `freeze` currently snaps to a `phraseEnd`):

- `"windmill"` — a continuous floor spin, legs scissoring/split while the torso rotates through the back and
  shoulders; reserve for a sustained high-energy passage (a `build` or a long `inPhrase` run), since it needs
  several bars to read well, not a single beat.
- `"headspin"` — drop to a tucked spin on the head/crown with legs folded or extended for momentum; best on a
  `drop` or a strong downbeat hit, held for a bar or two.
- `"flare"` — legs sweep in a wide circle around a supported upper body (hands/forearms), torso staying low;
  good for a `build`.
- `"airflare"` — the airborne version, body fully leaving the ground mid-rotation before landing back into
  support; reserve for the single most climactic moment in a song (once per track at most, on the biggest
  `drop`), since overusing it kills the impact.
- `"babyFreeze"` — a frozen, off-balance-looking pose propped on one arm and the head, legs hooked; good as a
  surprise punctuation on a `phraseEnd`, similar in role to the existing `freeze` but visually distinct.
- `"suicideDrop"` — a controlled fall from standing into a flat back-slap landing, played for comic/dramatic
  punctuation right after a `fill`, immediately followed by a quick pop back up into the next move.

For each new move, add the matching `keyFor()` pose case in `cypher.ts`: silhouette-level body positions (limb
angles, torso tilt, head position) blended frame-to-frame the same way `keyAt()` already blends existing moves
over 0.35 beat — don't just swap a static pose in and out. Keep the existing `Figure` limb-draw order and the
`Painter` primitives (`capsule`, `ellipse`, `roundRect`, `poly`); this is still zero-raster, code-drawn motion.

Add one or two generic "crowd-pleaser" flourishes too (a confident strut, a mic-drop-style stop, a crowd-hype
arm-pump) to use between power-moves so the set doesn't feel like six isolated tricks — these fill the toprock/
transition role the current four-move set already uses `toprock` for.

Playtest by eye: render a few bars of each new move via the existing screenshot/Playwright harness for Bop Box
and look at the actual silhouette sequence before calling a move done. A move that looks right in your head but
reads as a blob of overlapping limbs on screen is not done.

## 5. Engineering and tests

- `npm run check:music` must stay green; extend it if it validates song/style enumeration and would miss the
  new song or genres.
- Unit-test `dancePlan()`'s new placement rules the same way existing move placement is tested (if a test file
  exists for it; if not, add one) — assert each new move only appears on the bar-type it's meant for (e.g.
  `airflare` never appears twice in one song, `headspin` never lands outside a `drop`).
- Extend whatever Playwright/screenshot config already covers Bop Box (`playwright.bopbox.config.ts`) to shoot
  the two new genres' performer views and a frame of each new dance move, light and dark, so a human (or the
  next session) can eyeball them without starting the dev server by hand.
- Re-run the full `npm run check` before reporting done.

## 6. Documentation

Update `docs/<bopbox-id>/CHANGES-FROM-ORIGINAL.md` (or the nearest existing doc covering what's changed since
the last wave — check the real folder name under `docs/`) with: the new song, the two new genres, and the
breakdance move list, each with one line on what it is. Don't create new doc files unless none of the required
ABOUT/HOW-TO-PLAY/ARCHITECTURE/NOTES docs already mention Bop Box's style/song lists — if they do, edit in
place rather than duplicating.

## 7. Content rules (non-negotiable)

- **Public domain only.** "Sirih Kuning"'s melody is transcribed fresh from your own knowledge of the tune, in
  the project's notation — never copied from a lyric site, tab site, or MIDI/MusicXML file. If you can't
  confidently transcribe it from memory, say so in your first message instead of guessing badly.
- **No PUBG reproduction.** The new dance moves are original breakdance-technique silhouettes, not a
  reconstruction of any specific game's character animations.
- **Zero raster** (CLAUDE.md §3): every new visual — instruments, performers, dance poses, backdrops — stays
  SVG/Canvas code, no images.
- **Humanized code** (CLAUDE.md §7): name things for what they are (`skankStrum`, `cukPluck`, `headspinKey`,
  not `pattern3`/`move5`); comment only where the *why* isn't obvious from the code.

## 8. When you finish

Report: the song added (id, letter), the two genres added (with their `STYLES` keyboard keys), the six+ new
dance moves and which bar-types each is placed on, which `check:*` scripts you ran and their result, and the
screenshot paths for review. Flag anything you skipped (e.g. if `patches.ts` needed a genuinely new `PATCH`
entry) and why.

## 9. Who does what — model/tool split

The owner asked for this wave to run efficiently by splitting work across models/tools rather than one session
doing everything serially. Use Claude Code's own subagent mechanism (the `Agent` tool, picking a `model`) for
the Claude-side split; for the two non-Claude tools, only use them if they're actually installed and reachable
in this environment — fall back to doing that slice yourself (as Sonnet, the orchestrating session) rather than
blocking on a tool that isn't there, and say so in your first message if you fall back.

| Subtask | Assign to | Why |
|---|---|---|
| "Sirih Kuning" melody transcription + `SongSource` entry, song-picker UI update | Claude Haiku (subagent) | Mechanical data entry against a well-documented shape; cheap and fast is the right trade-off. |
| Reggae + Keroncong arranger functions, `STYLES`/`index.ts` wiring, patch reuse check | Claude Sonnet (orchestrating session, or a Sonnet subagent) | Needs the full `Studio`/`arrange()` context read in §0; mid-complexity glue code. |
| Reggae + Keroncong performer "show" files (band blocking, instrument-hold poses) | Claude Sonnet (subagent) | Visual code, but following an existing `Scene`/`Figure` template closely — not the hardest creative lift this wave. |
| Breakdance move design: silhouettes, `keyFor()` poses, blend behavior for windmill/headspin/flare/airflare/babyFreeze/suicideDrop | **Claude Opus 5.5** (subagent, explicitly) | The one piece the owner wants maximum creative/motion-design capability on — "gerakan yang mengagumkan, hebat, mengundang tepuk tangan." Don't delegate this one down to a cheaper model even if it's slower. |
| `dancePlan()` placement-rule tests | Claude Haiku or Sonnet (subagent) | Mechanical test-writing against rules Opus just defined. |
| If the OpenCode CLI with a DeepSeek model is available in this environment: a second-opinion lint/typecheck pass over the new files, or a redundant review of the Opus-designed pose math for obvious geometry bugs (limb lengths, angle ranges) | OpenCode + DeepSeek (external CLI), if present; otherwise Sonnet | Cheap, independent second pass; skip cleanly if the tool isn't installed. |
| If a fast external model CLI (e.g. Gemini Flash, "Agy Flash") is available: a last sweep of UI copy strings you wrote (song title, genre names shown in menus) for typos/tone | that tool, if present; otherwise Sonnet | Low-stakes proofreading pass; skip cleanly if unavailable. |

Run the independent subtasks (song entry, reggae/keroncong arranging, breakdance design) in parallel subagents
where they don't touch the same file; serialize only the two that do (`index.ts`'s dispatch map gets one entry
each from the reggae and keroncong work — merge those by hand rather than racing two writers on one file).
Do the final `npm run check` and documentation pass yourself (Sonnet, orchestrating), after every subagent
reports back, so one session is responsible for the integrated result.

## 10. Parallel-session rules

Own folder only (`lib/music/**`, `components/bopbox/**`, their tests, `docs/music/**` or the real Bop Box docs
path). If another prompt's session is running against a different game, don't touch its files or stop its
process. No root-level e2e/screenshot runs — use the Bop Box–scoped Playwright config only. No commits, no
pushes (CLAUDE.md §11) — the owner commits.
