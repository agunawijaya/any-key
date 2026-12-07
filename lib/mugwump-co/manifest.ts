import type { GameManifest } from "@/lib/kit/manifest";

export const mugwumpCoManifest: GameManifest = {
  id: "mugwump-co",
  title: "Mugwump & Co.",
  status: "playable",
  route: "/mugwump-co",
  kind: "Deduction hunt",
  category: "puzzle",
  players: "1",
  sessionMinutes: [2, 10],
  tagline: "Something's hiding. Several somethings.",
  blurb:
    "Toss a pebble and read the ripples, follow the weathervane, draw a ring of lantern light. Track down shy creatures from the earliest days of computer games, then fill a naturalist's journal with every one you find.",
  inspiredBy: { originalTitle: "Mugwump", file: "MUGWUMP.BAS", author: "Bob Albrecht", publisher: "People's Computer Company / Creative Computing", year: 1973 },
  palette: ["#2f7d6b", "#1d2a4f", "#f1e4c6"],
  accent: "#2f7d6b",
  // Two round ears and a head peeking over a ripple.
  emblem:
    "M6.2 3.4c1.6-.4 3 1 3.5 3.1.8-.2 1.5-.3 2.3-.3s1.5.1 2.3.3c.5-2.1 1.9-3.5 3.5-3.1 1.8.5 2.1 3.1.8 5.4 1 1.1 1.6 2.4 1.7 3.8H3.7c.1-1.4.7-2.7 1.7-3.8-1.3-2.3-1-4.9.8-5.4zM9.5 10.2a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zm5 0a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2zM2 15.2h20v1.6H2zm3 3.4h14v1.5H5z",
  stats: [
    { value: "3", label: "senses" },
    { value: "10×10", label: "classic grid" },
    { value: "4", label: "mugwumps" },
  ],
  modes: ["Mugwump Hunt", "Hurkle Hunt", "Shy variant", "Big Marsh", "Field Journal"],
  moonsName: "creatures",
  moons: ["Mugwump", "Hurkle", "Snark (coming)", "Two newcomers (coming)"],
  trivia: [
    "Mugwump grew out of Hide and Seek, written by Bud Valenti's students at Project SOLO in Pittsburgh; Bob Albrecht of People's Computer Company turned it into Mugwump in 1973.",
    "The 1973 Mugwump cut its distances short instead of rounding: a mugwump 4.47 away was reported as 4.4.",
    "The four mugwumps were hidden independently, so two could share a hole and be found with a single guess.",
    "With the hurkle's compass clues, four guesses always suffice on a 10 by 10 grid: the original's five tries leave one to spare.",
    "Gregory Yob wrote Hunt the Wumpus in 1973 because he was tired of hide-and-seek games on grids like Hurkle and Mugwump.",
  ],
  achievements: [
    { id: "first-ripple", title: "First Ripple", hint: "Toss your first pebble", tier: "common" },
    { id: "full-pond", title: "Full Pond", hint: "Find all four mugwumps in one hunt", tier: "common" },
    { id: "two-in-one-hole", title: "Two in One Hole", hint: "Find two mugwumps with a single pebble", tier: "rare" },
    { id: "six-pebbles", title: "Six Pebbles", hint: "Find all four mugwumps on the classic grid with six pebbles or fewer", tier: "rare" },
    { id: "weather-eye", title: "Weather Eye", hint: "Find the hurkle", tier: "common" },
    { id: "hurkle-in-four", title: "Hurkle in Four", hint: "Find the hurkle on the classic grid within four tries", tier: "rare" },
    { id: "big-marsh", title: "Big Marsh", hint: "Win a hunt on the 20 by 20 grid", tier: "rare" },
    { id: "shy-but-found", title: "Shy but Found", hint: "Win a hunt with shy creatures", tier: "rare" },
    { id: "field-notes", title: "Field Notes", hint: "Complete a creature's sketch in the Field Journal", tier: "legendary" },
    { id: "first-plop", title: "Beginner's Plop", hint: "Lucky from the very start", tier: "rare", secret: true },
  ],
};
