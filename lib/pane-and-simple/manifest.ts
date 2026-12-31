import type { GameManifest } from "@/lib/kit/manifest";

/* Pane & Simple's contract with the Hall. */
export const paneAndSimpleManifest: GameManifest = {
  id: "pane-and-simple",
  title: "Pane & Simple",
  status: "playable",
  route: "/pane-and-simple",
  kind: "Marble and glass",
  category: "action",
  players: "1–2",
  sessionMinutes: [1, 15],
  tagline: "The marble never stops. You have two keys.",
  blurb:
    "A marble rolls for ever over a stone table. Stand a pane of stained glass in its way, leaning one way or the other, and glance it into the flower before the petals close. Every pane stays where you put it, throws its colours across the table, and rings when it is struck.",
  inspiredBy: { originalTitle: "Pong-Pong", file: "PONGPONG.BAS", author: "Ed Davis", publisher: "IBM PC", year: 1982 },
  palette: ["#c9302c", "#1c55d8", "#ffc53d"],
  daily: { epoch: "2026-12-31" },
  accent: "#b3247a",
  // An arched pane with a marble glancing off it.
  emblem: "M4 21V9.5a4.5 4.5 0 0 1 9 0V21H4zM6 11h5v-1.5a2.5 2.5 0 0 0-5 0V11zM6 13v6h5v-6H6zM18.5 9.5a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6z",
  stats: [
    { value: "2", label: "keys" },
    { value: "40", label: "puzzles" },
    { value: "18", label: "stained windows" },
  ],
  modes: ["Classic", "Endless", "Puzzles", "Duel", "Daily Window"],
  moonsName: "chapters",
  moons: ["Clear Glass", "The Long Way Round", "Stained", "The Rose Window"],
  trivia: [
    "The original was written on New Year's Day 1982. Its author signed off with an apology: a late evening's work, improvements welcome.",
    "Its paddles were simply the slash and backslash characters, and the keys that placed them were those same two keys, at either end of the bottom row.",
    "The ball found out what it had hit by reading the character on the screen in front of it. The screen was the game's memory.",
    "You chose the seconds for each target yourself, from one to sixty, with five marked as outstanding. Sixty never ran out: the clock's seconds only go up to 59.",
    "It promised five targets and counted wrong: the game was always over after the fourth.",
    "Its clock was the computer's own clock: every new target set the time of day back to midnight.",
  ],
  achievements: [
    { id: "first-bloom", title: "First Bloom", hint: "Light a flower", tier: "common" },
    { id: "bouquet", title: "Bouquet", hint: "Light all five flowers in Classic", tier: "common" },
    { id: "wild-bouquet", title: "Wild Bouquet", hint: "Light all five in Classic at the Wild pace", tier: "rare" },
    { id: "scenic-route", title: "Scenic Route", hint: "Light a flower worth nine times over", tier: "common" },
    { id: "glasshouse", title: "Glasshouse", hint: "Light twenty-five flowers in one Endless game", tier: "rare" },
    { id: "blue-and-yellow", title: "Blue and Yellow", hint: "Light a flower with a mixed colour", tier: "common" },
    { id: "clear-glass", title: "Clear Glass", hint: "Solve every puzzle in the first chapter", tier: "common" },
    { id: "first-roll", title: "First Roll", hint: "Solve ten puzzles on the first roll", tier: "rare" },
    { id: "cathedral", title: "Cathedral", hint: "Solve all forty puzzles", tier: "legendary" },
    { id: "sharp-glazier", title: "Sharp Glazier", hint: "Win a Duel against the Sharp rival", tier: "rare" },
    { id: "daily-seven", title: "Seven Windows", hint: "Solve seven Daily Windows", tier: "rare" },
    { id: "breakages", title: "All Breakages Must Be Paid For", hint: "Break ten panes in one game", tier: "common", secret: true },
    { id: "old-friends", title: "Old Friends", hint: "Strike the same pane six times in one game of Classic", tier: "common", secret: true },
  ],
};
