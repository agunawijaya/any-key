# Prompt 13a — Bop Box: remove the listings, widen the styles panel, review every Live performer

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Own folder: `lib/music/**`, `components/bopbox/**`,
> their tests, `docs/music/**`. Can run in parallel with prompts in other game folders. Recommended: Claude Opus 5.5,
> effort xhigh for §3 (the drawing), Sonnet subagents for §1 and §2. Estimated cost: $40–70.
> No owner checkpoint: finish, verify, report.

The owner tested Bop Box after prompt 13 and asked for three things.

## 1. Remove "The listings" completely

Prompt 13 §4 added a way to run the three BASIC listings (`wmtell.bas`, `magdalen.bas`, `menuet.bas`) as they ran:
entries in the left panel that open a screen imitating the original program. **The owner did not ask for this and
does not want it.** Remove it entirely:
- the left-panel entries, `components/bopbox/views/ListingScreen.tsx`, every reference in `BopBox.tsx` and
  `BopBox.module.css`;
- `lib/music/listings/` (`play.ts`, `programs.ts`, `run.ts`) and every import of it, including in `songs.ts`,
  `arrange/types.ts`, `manifest.ts`, `badges.ts`; any keycap or stat that only existed for the listings;
- their tests, Playwright steps and screenshots; the "listings" parts of `docs/music/*` (ORIGINAL-ARCHITECTURE keeps
  one short paragraph saying where the three tunes came from and who wrote the programs; nothing about running them).

**Keep** the three tunes themselves (William Tell, Minuet in G, Musette in D) in every style and both lengths, their
Original Score, and their credits. Check that nothing else used the `PLAY` interpreter before deleting it.

## 2. The styles panel on the right is too narrow

When a tune with many instruments plays (try the Orchestra and Original Score styles on William Tell and on Symphony
No. 40, and the band styles), a horizontal scrollbar appears in the right-hand panel. Find what overflows (the panel is
a fixed 300 px column in `BopBox.module.css`, `grid-template-columns: 250px minmax(0, 1fr) 300px`; something inside it
grows with the instrument count), and fix it at the cause:
- give the styles panel the width its content needs at common desktop sizes (1280, 1440, 1920 wide), taking it from
  the centre column rather than letting anything scroll sideways;
- whatever lists the instruments must wrap or stack, never scroll horizontally; long names truncate with a tooltip;
- no horizontal scrollbar anywhere in Bop Box at 1280×720 and up, with any tune and any style. Add one Playwright
  check for that (scrollWidth equals clientWidth on the page and on each panel) on the worst case you found.

## 3. A full review of the Live view's drawing

The owner found many drawing errors in **Live**: layers in the wrong order (the upper body drawn in front of the lower
body, so the body doesn't join up), hands drawn in front of the instrument where they should hold it (a bassist's hand
floating over the bass), and joints bending in ways a body can't. He wants **every** performer in **every** show
reviewed and fixed, not a sample.

**Scope:** every show in `components/bopbox/live/shows/` (band, concert, cypher, dangdut, djBooth, jazz, keroncong,
musicRoom, pc5150, pianoCam, pop, recital, reggae, robotLab, rooftop) and every performer and instrument in them,
including the breakdance moves, the orchestra sections, and the harpsichordist added in prompt 13.

**First, rules in code, so the fixes hold for every frame and not only the frames someone looked at:**
- **Joint limits**, in the shared figure code: elbows and knees bend one way only, within human ranges (about 0–150°);
  shoulders, hips, wrists, neck and spine inside believable ranges; feet don't sink into the floor. Solve poses with
  these limits (clamp in the IK or the pose blend), don't just clip the drawing.
- **One body.** The torso, pelvis, neck and head always meet: no gap, no torso drawn over the hips at the seam. Find
  why the upper body draws in front of the lower body and fix it in the draw order, not per show.
- **Draw order by depth**, per figure and per instrument: far limb, then body, then near limb; an instrument sits
  between the player's arms where it is held. Typical rules to get right: a bass or guitar is in front of the body;
  the fretting hand's fingers come over the neck from behind it (thumb behind), the plucking or strumming hand comes
  over the strings in front; a violinist's chin is on the violin, the bow arm in front; a pianist's hands are on the
  keys, never floating above or behind the keyboard; a drummer's sticks meet the heads; a horn's mouthpiece is at the
  lips with the fingers on the valves; a seated player's thighs go under the instrument. Write each instrument's hold
  as data (contact points and which parts go in front), so the order follows from it.
- **Contacts.** Hands land on the instrument where it is played (fret, string, key, valve, stick), within a few
  pixels, on every note; the plucking hand doesn't pass through the body of the instrument.
- **A checker** (`check:music` or a unit test) that runs every show through a whole tune and reports any frame with a
  joint outside its limit, a torso–pelvis gap, a hand off its contact, or a draw-order rule broken. It must pass
  at the end with zero violations.

**Then look, efficiently:** for each show, one contact sheet of 6 frames across a tune (a still image composed of
the 6 frames), light and dark, in the real Live screen. That is 30 images for 15 shows, taken once at the start and
once at the end; no series in between, no video. Review each sheet yourself (Opus) against the rules above and fix
what the checker can't see (proportions, silhouettes, a pose that's legal but ugly). Put the before/after sheets
side by side in `docs/music/NOTES.md` with a table: show, problems found, what changed.

## 4. Efficiency (the owner's standing rules)

- §1 and §2 to Sonnet or Haiku subagents; §3's rules and checker to Sonnet; the drawing review and the pose fixes to
  Opus.
- At most 8 worker threads, one heavy job (build, Playwright) at a time.
- While working, run only Bop Box's own tests; run the full `npm run check` once at the end.
- Record the token cost of §1, §2 and §3 in NOTES.md.

## 5. Report

What was removed in §1 (files and lines); what overflowed in §2 and the fix; for §3, the checker's violation count
before and after per show, the main causes found (with the shared fixes that solved many at once), and the paths of
the before/after contact sheets. No commits, no pushes.
