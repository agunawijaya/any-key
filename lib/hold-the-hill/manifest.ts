import type { GameManifest } from "@/lib/kit/manifest";

/* Hold the Hill's contract with the Hall. */
export const holdTheHillManifest: GameManifest = {
  id: "hold-the-hill",
  title: "Hold the Hill",
  status: "playable",
  route: "/hold-the-hill",
  kind: "Artillery duel",
  category: "strategy",
  players: "1–2",
  sessionMinutes: [3, 20],
  tagline: "Two guns, one hill, and the men are leaving.",
  blurb:
    "Two field guns face each other across a hill, and every shot costs both companies a man. Read the wind, dig the hill away a crater at a time, and land one on the other gun before your camp walks off.",
  inspiredBy: { originalTitle: "Artillery", file: "ARTILL.BAS", author: "Joe Lipska", publisher: "Portland IBM PC Club", year: 1982 },
  palette: ["#86a13a", "#3a3150", "#f2c27a"],
  daily: { epoch: "2026-12-21" },
  accent: "#86a13a",
  // A hill with a gun on each shoulder and a shell's arc over the top.
  emblem:
    "M1 21.5c3-5.6 6.4-9.4 11-9.4s8 3.8 11 9.4zM4.6 3.4C7.4 2 9.8 1.5 12 1.5s4.6.5 7.4 1.9l-.7 1.4C16.1 3.5 14 3 12 3S7.9 3.5 5.3 4.8zM19.4 3.2a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2zM2.2 15.2h3.4v2.6H2.2zM18.4 15.2h3.4v2.6h-3.4z",
  stats: [
    { value: "1982", label: "first fired" },
    { value: "100", label: "men a side" },
    { value: "320", label: "columns of hill" },
  ],
  modes: ["Classic", "The Long War", "Daily Hill", "1982 mode"],
  moonsName: "battlefields",
  moons: ["Golden hour", "Night battle", "The 1982 screen"],
  trivia: [
    "Joe Lipska's Artillery came from the Portland IBM PC Club in July 1982: a few months before Artillery Duel, and nearly a decade before Gorillas and Scorched Earth.",
    "The 1982 program meant to multiply by pi over 180, but two digits of its constant were swapped, so every shell left a little flatter than the angle typed.",
    "A man deserts each company before every shot, so a battle that drags on is lost in the camps as well as on the hill.",
    "With no wind setting, the 1982 program could freeze before a turn: it rerolled the wind until it wasn't zero, and nothing could change it.",
    "It seeded its random numbers from the clock's seconds, in a way that left only fifteen different battles possible.",
  ],
  achievements: [
    { id: "one-shell", title: "One Shell", hint: "Win a battle with your first shot", tier: "rare" },
    { id: "close-enough", title: "Close Enough", hint: "Break the other company with a near miss", tier: "common" },
    { id: "full-camp", title: "Full Camp", hint: "Win with 80 or more men still in your camp", tier: "rare" },
    { id: "into-the-wind", title: "Into the Wind", hint: "Win a battle in a wind of 30 mph or more", tier: "common" },
    { id: "over-the-top", title: "Over the Top", hint: "Hit the other gun with a shell that left the top of the sky", tier: "common" },
    { id: "three-commanders", title: "Three Commanders", hint: "Beat the cautious, the aggressive and the methodical commander", tier: "rare" },
    { id: "war-won", title: "The Long War Won", hint: "Win The Long War", tier: "rare" },
    { id: "unbroken", title: "Unbroken", hint: "Win The Long War without losing a battle", tier: "legendary" },
    { id: "daily-hill", title: "King of the Hill", hint: "Win seven Daily Hills", tier: "rare" },
    { id: "nineteen-eighty-two", title: "Monochrome Not Required", hint: "Win a battle on the 1982 screen", tier: "common" },
    { id: "own-goal", title: "Hoisted", hint: "Bring your own shell down on your own gun", tier: "common", secret: true },
    { id: "misfire", title: "Five Men and a Gun", hint: "Fire with five men or fewer left in your company", tier: "rare", secret: true },
  ],
};
