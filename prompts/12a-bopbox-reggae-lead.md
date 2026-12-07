# Prompt 12a — Bop Box: reggae gets a real lead (horns, not a flute), rasta colours and locs

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`, after the work from 12-bopbox-encore.md is
> committed. One session, no subagents, no owner checkpoint (send the screenshots with the report).
> Recommended: Opus 5.5, effort high, because the locs and the tam are drawing work that has to look good.
> Dev server port 3210 (Playwright 3211).
>
> This replaces an earlier draft of 12a that proposed a melodica. That draft never ran; ignore it if you saw it.

## 0. Read first

1. `CLAUDE.md` (hard rules; §3 zero raster and §7 humanized code apply here), `AGENTS.md`.
2. In full, before changing anything:
   - `lib/music/arrange/styles.ts`: `reggae()`, plus `jazz()` and `orchestra()` for how horn tracks are
     already written.
   - `lib/music/perform/cast.ts`: how a track becomes a performer (`BY_PROGRAM`, `byName`, the plural rule
     that seats a section).
   - `components/bopbox/live/shows/reggae.ts` and `band.ts`: the `slot()` rows and the riser.
   - `components/bopbox/live/figure.ts` (`HairStyle`, `Look.pattern`, and how hair and patterns are drawn)
     and `looks.ts` (`Wardrobe`, `castLook`). These two files are shared by every show: add to them, never
     change how an existing style or pattern looks.

## 1. Why

Prompt 12 named reggae's rhythm section (skank, organ bubble, bass, one drop) but never said who carries the
tune. The builder filled the gap with `PATCH.flute`, and the stage draws that track as a side-blown flute player,
which reads as a suling soloist. A flute is not a reggae lead. The architect's prompt left the hole; this fixes it.

In reggae the tune goes to the singer, and when there is no singer, a horn section plays it: trumpet and tenor
sax in unison an octave apart, with a trombone joining for the harmony. That is the sound to build.

## 2. The arrangement (`reggae()` only)

1. Replace the flute melody track with a **trumpet** lead: `s.track("trumpet", "melody", PATCH.trumpet, …)`.
   Keep it slightly short and punchy (articulation around 0.8), not legato.
2. Add a **tenor sax** on the same line one octave down (`PATCH.tenorSax`, role `"counter"`, `s.lead(…,
   { octave: -1 })`), a little softer than the trumpet so the two blend into one horn sound.
3. Add a **trombone** (`PATCH.trombone`, role `"counter"`) playing `s.harmony(…)` under the tune, from the
   second pass on (or on every pass if the song has only one). If it muddies the bass at 76 bpm, keep it above
   about MIDI 50.
4. Name the tracks in the singular ("trumpet", "tenor sax", "trombone"). `cast()` seats two players for plural
   names like "horns", and this band has one player per horn.
5. Touch nothing else: the organ bubble, skank, bass and one-drop patterns stay exactly as they are.
6. No new `PATCH` entries. Trumpet, tenor sax and trombone already exist and already map to performers in
   `cast.ts`.

## 3. The stage (`reggae.ts`)

1. Front row: the three horns side by side (trumpet in the middle, sax and trombone either side).
2. Back row, on the riser: organ, skank guitar, bass, drums. The organ moves back because the horns now lead.
3. Update the file's header comment, the `slot()` doc comment and the `caption` so they name the horns, not the
   flute. Example caption: "The reggae band: the horns carry the tune, the organ bubbles and the skank and bass
   hold the one drop. Tap a player to mute them."
4. Check the fit at 1280×720 and 1920×1080. If seven players crowd the yard, widen the posts and string lights
   to match the band; don't drop a player.

## 3b. Rasta colours and locs (owner's request)

The owner wants the reggae stage to read as reggae at first glance: much more **red, gold and green**, and
**every player wearing locs (dreadlocks)**. Use these three colours, tuned per theme so they stay rich in the
day and glow without going neon at night: red about `#c8102e`, gold about `#f6c700`, green about `#009b3a`.

**The players**
1. Add a new `HairStyle`, `"locs"`: a full head of rope-like locks, each lock a tapered capsule with a slight
   seeded curve, hanging past the shoulders. They sway a beat behind the head (lag the head's nod and tilt, and
   respect reduced motion by holding them still). Keep the drawing in `figure.ts` beside the other hair styles,
   drawn behind the far shoulder and in front of the near one the way `long` hair already is, if it is.
2. Add a rasta tam as a head option over locs: a slouchy knitted hat in red, gold and green bands with a black
   band at the brim, the locs tucked into it and a few hanging out the back. Make it a new `HairStyle`
   (`"tam"`), not a new `Look` field, so the wardrobe can mix the two.
3. In the reggae `BAND` wardrobe: `hair: ["locs", "locs", "tam"]` (every player has locs; about a third wear the
   tam). Leave skins on the shared seeded draw; don't add a `skins` override.
4. Clothes: tops and bottoms drawn mostly from red, gold, green and black, with off-white kept as a rest for the
   eye. Add one new `Look.pattern`, `"rasta"`: three horizontal bands (red, gold, green) across the chest of a tee,
   tank or vest, drawn the same way `"stripes"` is. Give it to about half the band (a wardrobe chance, e.g.
   `patternChance`, added to `Wardrobe` and read in `castLook`; default 0 so no other show changes).
5. Add a few small touches where the figure code already supports them: a red-gold-green wristband or the strap
   of the guitar and bass. If a touch needs new drawing code, keep it under a few lines or skip it.

**The yard**
1. String lights: red, gold and green only (drop the pink and orange in `LIGHTS`), still flickering softly at night.
2. A red-gold-green flag or striped banner hung between the posts behind the band, moving gently in the breeze
   (still under reduced motion). Plain bands of colour, no symbols, no text, no lion or other emblem.
3. Paint the riser front in the three colours as bands, and the bass and guitar amps' grille cloth or the drum
   wrap in one of them, so colour runs through the back line too.
4. Keep the golden-hour sky (light) and the dusk sky (dark): the colours belong on the band and the yard, not the
   sky. Check the players still read clearly against the backdrop in both themes; the band comes first.
5. Everything stays drawn in code (CLAUDE.md §3). Light and dark are designed separately, not one inverted.

The new hair styles and the `"rasta"` pattern are only used by the reggae show this wave. Don't add them to any
other show's wardrobe.

## 4. Leave alone

- `keroncong()` and `keroncong.ts`. The flute is a real member of an orkes keroncong, next to the violin, so it
  stays.
- Every other style.

## 5. Tests and docs

1. Add a unit test: the reggae arrangement has no track whose cast role is `"flute"` or `"suling"`, and its
   melody track's cast role is `"trumpet"`. Run it against at least three songs with different meters.
2. Add a unit test that every look cast from the reggae wardrobe has `hairStyle` `"locs"` or `"tam"`, and that
   `castLook` with a wardrobe that has no `patternChance` never returns `pattern: "rasta"` (other shows unchanged).
3. `npm run check` must pass in full.
4. Run the Bop Box Playwright screenshot config for the reggae Live view, light and dark, at both sizes. Also
   take one close-up of a player's head (locs and tam) so the hair can be judged, and re-shoot two other shows
   (band and dangdut) to show they did not change.
5. Update the Bop Box docs wherever they list the reggae line-up and look (look under `docs/` for the Bop Box folder;
   ARCHITECTURE and CHANGES-FROM-ORIGINAL are the likely places). Change only those lines.

## 6. When you finish

Report: the final track list for `reggae()` (name, patch, role, octave), the front and back rows on stage,
the new hair styles and pattern, the check results, and the screenshot paths (including the head close-up). No commits; the owner commits.
