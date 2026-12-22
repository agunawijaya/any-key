# Prompt 13c — Bop Box: a dancing character on the AI Remix robot's laptop screen

> Run in Claude Code from `E:\Projects\BASIC Programs\Porting\web`. Own folder: `components/bopbox/**`, its tests,
> `docs/music/**`. Can run in parallel with prompts in other game folders. Recommended: Claude Opus 5.5, effort
> medium. Estimated cost: $5–10. No owner checkpoint: finish, verify, report.

## What the owner asked

In **Live** with the **AI Remix** style (`components/bopbox/live/shows/robotLab.ts`), the robot types on a laptop
on the desk, and the **laptop's own screen is still blank**. Keep everything 13b added (the six-step panel) exactly
as it is. Put something alive on the laptop screen:

- **An original little character dancing to the music**: a music note with eyes (our own design, not any company's
  logo or mascot), bouncing on the kick, spinning or squashing on the snare, swaying with the bass, coloured to the
  current remix's genre. Two or three moves that change with the music's energy; it rests when the music stops.
- **Draw order**: the laptop screen and the dancer are drawn **before** the robot's arms and hands. The hands and
  forearms are always in front of the screen and its contents; nothing on the screen ever covers a hand. Check it on
  every frame with 13a's figure checker (add a draw-order rule for screen-versus-hands if it has none).
- The screen glows a little on the robot's hands and face in the dark appearance; in the light one, a clean bright
  screen. The dancer stays inside the screen, clipped to it, at a size readable in the Live view.
- Reduced motion: the dancer sways gently instead of bouncing.

## Proof and efficiency

One still of the robot lab light and one dark, from the real Live screen, put in `docs/music/NOTES.md`. The 13a
checker still at zero. Bop Box's own tests only; no full suite unless shared code changed. Record the token cost.
No commits, no pushes.
