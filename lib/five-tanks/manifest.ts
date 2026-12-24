import type { GameManifest } from "@/lib/kit/manifest";

/* Five Tanks' contract with the Hall. */
export const fiveTanksManifest: GameManifest = {
  id: "five-tanks",
  title: "Five Tanks",
  status: "playable",
  route: "/five-tanks",
  kind: "Tank duel",
  category: "action",
  players: "1–2",
  sessionMinutes: [2, 15],
  tagline: "Five tanks a side, one keyboard, no mercy.",
  blurb:
    "Two tank commanders share a keyboard and a battlefield the size of a tabletop. Drive, swing round, fire down the line, and bank a shell off the brick when the straight shot is covered. Five tanks a side; the last one rolling wins.",
  inspiredBy: { originalTitle: "Tank", file: "2077-A.BAS", author: "Danny Y. and Julian M.", publisher: "International PC Owners", year: 1983, circa: true },
  palette: ["#5f7a2e", "#b4532a", "#e9d8ad"],
  daily: { epoch: "2026-12-25" },
  accent: "#7c8f2c",
  // A tank seen from above: tracks, hull, turret, and the barrel pointing right.
  emblem:
    "M2 5h13v2.6H2zM2 16.4h13V19H2zM3.2 7.6h10.6v8.8H3.2zM8.5 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM11 11.1h11v1.8H11z",
  stats: [
    { value: "5", label: "tanks a side" },
    { value: "13", label: "battlefields" },
    { value: "80", label: "columns in the original" },
  ],
  modes: ["Classic", "Arena", "Campaign", "Daily Battle", "The original"],
  moonsName: "battlefields",
  moons: ["Afternoon", "Night", "The 80-column screen"],
  trivia: [
    "The original drew both tanks as letters: Θ for the left player and Φ for the right, two Greek capitals from the PC's own character set.",
    "Its two players shared one 'last direction', so only whoever had moved last could fire. The other got a three-note raspberry instead.",
    "While a shot was in the air the program did nothing else. Keys pressed meanwhile waited in the keyboard's buffer and ran the moment it landed.",
    "A hit tank lost one of its five but stayed exactly where it was, so the winner could often fire again straight away.",
    "It came on a disk from International PC Owners, a Pittsburgh user group for owners of the first IBM PC, and was written by members of a Toronto user group.",
  ],
  achievements: [
    { id: "flawless-five", title: "Flawless Five", hint: "Win a battle without losing a tank", tier: "rare" },
    { id: "bank-shot", title: "Bank Shot", hint: "Destroy a tank with a shell that glanced off something first", tier: "common" },
    { id: "last-one-standing", title: "Last One Standing", hint: "Win with your fifth and last tank", tier: "common" },
    { id: "stop-the-world", title: "Stop the World", hint: "Finish a battle in the original mode, where everything waits for the shot", tier: "common" },
    { id: "three-commanders", title: "Three Commanders", hint: "Beat the cautious, the aggressive and the cunning commander", tier: "rare" },
    { id: "veteran-down", title: "Veteran Down", hint: "Beat a veteran commander", tier: "rare" },
    { id: "campaign-won", title: "Twelve Fields", hint: "Win every battle of the Campaign", tier: "rare" },
    { id: "campaign-stars", title: "Thirty-Six Stars", hint: "Take three stars on every Campaign field", tier: "legendary" },
    { id: "daily-seven", title: "Seven Dailies", hint: "Win seven Daily Battles", tier: "rare" },
    { id: "brick-by-brick", title: "Brick by Brick", hint: "Break twenty bricks in one battle", tier: "common", secret: true },
    { id: "own-goal", title: "Return to Sender", hint: "Be hit by your own shell coming back off a wall", tier: "common", secret: true },
    { id: "shell-to-shell", title: "Shell to Shell", hint: "Stop a shell with a shell", tier: "rare", secret: true },
  ],
};
