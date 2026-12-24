import type { GameManifest } from "@/lib/kit/manifest";

/* Wombats & Other Problems: its contract with the Hall. */
export const wombatsManifest: GameManifest = {
  id: "wombats",
  title: "Wombats & Other Problems",
  status: "playable",
  route: "/wombats",
  kind: "Storybook of word problems",
  category: "puzzle",
  players: "1",
  sessionMinutes: [5, 20],
  tagline: "You bring the names. It writes the sums.",
  blurb:
    "A storybook that writes maths problems with you. Give it a name, a friend and a few things, and it paints a little story around them and asks the question, from counting wombats to calculus and water in a pipe. Stuck? It walks you through, one step at a time.",
  inspiredBy: { originalTitle: "Wombats", file: "WOMBAT.BAS", author: "Michail Potts", publisher: "Creative Computing", year: 1981 },
  palette: ["#3e6a5c", "#f1e6cd", "#d2493a"],
  daily: { epoch: "2026-12-22" },
  accent: "#3e6a5c",
  // An open book with a wombat peeking over its pages.
  emblem:
    "M2 8.5c3.2-1.6 6.6-1.4 9.4.8v12.2c-2.8-2.2-6.2-2.4-9.4-.8zM12.6 9.3c2.8-2.2 6.2-2.4 9.4-.8v12.2c-3.2-1.6-6.6-1.4-9.4.8zM8.5 7.6c0-2.6 1.6-4.5 3.5-4.5s3.5 1.9 3.5 4.5c-1.1-.6-2.3-.9-3.5-.9s-2.4.3-3.5.9zM8.9 4.4l-.7-1.9 2 .6zM15.1 4.4l.7-1.9-2 .6z",
  stats: [
    { value: "1981", label: "first printed" },
    { value: "443", label: "the largest number" },
    { value: "100", label: "things to count" },
  ],
  modes: ["Story Time", "Practice", "Daily Story", "Sticker Album", "1981 mode"],
  moonsName: "story worlds",
  moons: ["The Bakery", "The Space Station", "The Circus"],
  trivia: [
    "Wombats was printed in Creative Computing in October 1981: a program that wrote word problems with the player's own names and things in them.",
    "The 1981 program wouldn't take a number bigger than 443, so its biggest product, 221 × 147 = 32,487, stayed inside the 16-bit whole numbers it counted in. The real edge was two further on: 445 could have overflowed.",
    "It checked every word you typed for enough vowels, and turned down anything it decided was nonsense.",
  ],
  achievements: [
    { id: "ten-for-ten", title: "Ten for Ten", hint: "Get all ten problems of a Story Time right first time", tier: "rare" },
    { id: "no-help", title: "No Help Needed", hint: "Finish a Story Time without a hint or the guided walk", tier: "common" },
    { id: "walked", title: "One Step at a Time", hint: "Finish the guided walk on a problem", tier: "common" },
    { id: "nonsense", title: "Nonsense Detected", hint: "Have the 1981 program turn down your name", tier: "common" },
    { id: "every-world", title: "Every World", hint: "Solve a problem in each of the fifteen story worlds", tier: "rare" },
    { id: "wombat-whisperer", title: "Wombat Whisperer", hint: "Complete the Sticker Album", tier: "legendary" },
    { id: "climber", title: "Climber", hint: "Rise a level in adaptive play", tier: "rare" },
    { id: "daily-week", title: "A Week of Stories", hint: "Finish seven Daily Stories", tier: "rare" },
    { id: "well-done-1981", title: "WELL DONE", hint: "Score 90% or more in the 1981 program", tier: "common" },
    { id: "middle-school", title: "Moving Up", hint: "Finish a Story Time in Middle School", tier: "common" },
    { id: "zero-at-the-wall", title: "Zero at the Wall", hint: "Solve the pipe problem: the water at the wall doesn't move", tier: "rare" },
    { id: "under-the-curve", title: "Under the Curve", hint: "Find an area or a volume by integration, right first time", tier: "rare" },
    { id: "graduate", title: "Graduate", hint: "Finish a Story Time at University", tier: "legendary" },
    { id: "seen-it-coming", title: "Seen It Coming", hint: "Make a mistake the book can name, then get it right", tier: "common", secret: true },
    { id: "gift-wrapped", title: "Gift Wrapped", hint: "Put a thing in a story the book has never heard of", tier: "common", secret: true },
  ],
};
