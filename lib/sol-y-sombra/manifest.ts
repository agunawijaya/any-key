import type { GameManifest } from "@/lib/kit/manifest";

/** Daily #1 is the day the Daily came to Sol y Sombra. */
export const DAILY_EPOCH = "2026-12-20";

export const solYSombraManifest: GameManifest = {
  id: "sol-y-sombra",
  title: "Sol y Sombra",
  status: "playable",
  route: "/sol-y-sombra",
  kind: "Cape and courage",
  category: "action",
  players: "1",
  sessionMinutes: [3, 15],
  tagline: "One cape. One charge. Hold still.",
  blurb:
    "Stand in the ring with a red cape, a raseteur's hook or nothing but your nerve, and half a tonne of bull coming at you. Three traditions, a season and a Daily: read the crowd, and earn your place on the poster.",
  inspiredBy: {
    originalTitle: "Bull",
    file: "BULLFGHT.BAS",
    publisher: "Creative Computing",
    year: 1978,
  },
  daily: { epoch: DAILY_EPOCH },
  palette: ["#c8202e", "#2e4a7d", "#e8a93a"],
  accent: "#c8202e",
  // Two horns over the sweep of a cape.
  emblem:
    "M2.5 6.5c1.4 2.6 3.9 4 6.6 3.9L12 12.2l2.9-1.8c2.7.1 5.2-1.3 6.6-3.9-.3 3.6-2.9 6-6.3 6.5L12 15.3 8.8 13C5.4 12.5 2.8 10.1 2.5 6.5zM3.5 19.6c3.3-.3 6.2-1.8 8.5-4.2 2.3 2.4 5.2 3.9 8.5 4.2-2.6 1.3-5.5 1.9-8.5 1.9s-5.9-.6-8.5-1.9z",
  stats: [
    { value: "3", label: "traditions" },
    { value: "15", label: "events in a season" },
    { value: "1", label: "Daily a day" },
  ],
  modes: ["Classic", "Arena", "Career", "Daily", "1970s mode"],
  moonsName: "traditions",
  moons: ["Corrida", "Course Camarguaise", "Recortes"],
  trivia: [
    "The 1978 program promised that good assistants improve your chances. Its arithmetic did the opposite: a superb crew made a fair bull's first veronica five times more likely to gore you than an awful one.",
    "It asked whether you'd kill over the horns or in the chest, then treated both answers exactly alike: the test that would have told them apart reads a variable nothing ever sets.",
    "Its crowd rolled the dice three times, once for each step of the award, which pulled every afternoon towards the middle.",
    "A matador who didn't survive the goring still received the crowd's award: in 1,863 simulated fatal gorings, every one.",
    "Your helpers' ratings were drawn from the bull's: the most dangerous bulls usually came with the best crews.",
    "With no random seed, every run on a freshly loaded computer dealt exactly the same afternoon.",
  ],
  achievements: [
    { id: "first-paseo", title: "First Paseo", hint: "See an afternoon through to the crowd's verdict", tier: "common" },
    { id: "seven-passes", title: "Seven Passes", hint: "Make seven passes before the moment of truth", tier: "common" },
    { id: "close-call", title: "Close Call", hint: "Let the horns brush the suit and come through it", tier: "common" },
    { id: "back-on-your-feet", title: "Back on Your Feet", hint: "Get up after a goring and carry on", tier: "rare" },
    { id: "all-veronicas", title: "All Veronicas", hint: "Five passes or more, every one a veronica, and a finish", tier: "rare" },
    { id: "lap-of-honour", title: "Lap of Honour", hint: "Have the crowd call you round the ring", tier: "rare" },
    { id: "on-their-shoulders", title: "On Their Shoulders", hint: "Leave through the great gate, carried", tier: "legendary" },
    { id: "the-inversion", title: "The Inversion", hint: "Something the 1978 instructions got backwards", tier: "rare", secret: true },
    { id: "first-cocarde", title: "First Cocarde", hint: "Take the rosette from between a Camargue bull's horns", tier: "common" },
    { id: "over-the-barrier", title: "Over the Barrier", hint: "Take the rosette and clear the boards with the bull driving in behind you", tier: "rare" },
    { id: "coup-de-barriere", title: "Coup de Barrière", hint: "A bull that follows you into the boards three times in one course", tier: "common" },
    { id: "home-to-the-band", title: "Home to the Band", hint: "A bull that keeps its rosette and drives into the boards goes home honoured", tier: "rare" },
    { id: "hand-breadth", title: "A Hand's Breadth", hint: "A quiebro so close the horns brush your shirt", tier: "common" },
    { id: "full-vault", title: "Full Vault", hint: "Dive the whole length of a charging bull and land it", tier: "rare" },
    { id: "three-traditions", title: "Three Traditions", hint: "See an afternoon through in the Corrida, the Course Camarguaise and the Recortes", tier: "common" },
    { id: "poster-wall", title: "Poster Wall", hint: "Ten posters on your season's wall", tier: "rare" },
    { id: "season-champion", title: "Season Champion", hint: "Meet the goal of the season's great afternoon", tier: "legendary" },
    { id: "daily-aficionado", title: "Daily Aficionado", hint: "Play seven Dailies", tier: "rare" },
    { id: "bull-over-the-boards", title: "Over the Boards", hint: "Something a great Camargue bull does, once in a long while", tier: "rare", secret: true },
  ],
};
