import type { GameManifest } from "@/lib/kit/manifest";
import { RIDDLE_EPOCH } from "./riddle";

export const greatRemainderManifest: GameManifest = {
  id: "great-remainder",
  title: "The Great Remainder",
  status: "playable",
  route: "/great-remainder",
  kind: "Magic show",
  category: "puzzle",
  players: "1",
  sessionMinutes: [2, 15],
  tagline: "Think of a number. Any number.",
  blurb: "A stage magician reads your mind with a trick more than fifteen hundred years old, then teaches you the secret. Seven tricks, a mind duel against the magician, and a riddle every day.",
  inspiredBy: { originalTitle: "Nicoma", file: "NICOMA.BAS", publisher: "Creative Computing", year: 1978 },
  palette: ["#7d3c98", "#1f1633", "#e8c06a"],
  accent: "#7d3c98",
  // A top hat, and a gear rolling out from under its brim.
  emblem:
    "M4.5 3.5c0-.6.4-1 1-1h7c.6 0 1 .4 1 1V13h2c.6 0 1 .4 1 1v.5c0 .6-.4 1-1 1H3c-.6 0-1-.4-1-1V14c0-.6.4-1 1-1h1.5zM23.11 16.62L23.11 18.58L21.76 18.69L21.31 19.77L22.19 20.8L20.8 22.19L19.77 21.31L18.69 21.76L18.58 23.11L16.62 23.11L16.51 21.76L15.43 21.31L14.4 22.19L13.01 20.8L13.89 19.77L13.44 18.69L12.09 18.58L12.09 16.62L13.44 16.51L13.89 15.43L13.01 14.4L14.4 13.01L15.43 13.89L16.51 13.44L16.62 12.09L18.58 12.09L18.69 13.44L19.77 13.89L20.8 13.01L22.19 14.4L21.31 15.43L21.76 16.51zM19.5 17.6a1.9 1.9 0 1 0 -3.8 0a1.9 1.9 0 1 0 3.8 0z",
  stats: [
    { value: "7", label: "tricks" },
    { value: "105", label: "numbers" },
    { value: "1", label: "lie allowed" },
  ],
  modes: ["The Show", "Mind Duel", "Daily Riddle", "1978 mode"],
  moonsName: "tricks",
  moons: ["Boomerang", "Mind Cards (coming)", "The Undo Machine (coming)", "21 Cards (coming)", "Always 1089 (coming)", "Doomsday (coming)", "The Liar's Gear"],
  trivia: [
    "The 1978 program announced that it was thinking, then counted to 1,500 doing nothing at all. The answer had been ready the moment you typed your last remainder.",
    "The trick is older than the program says. The oldest known version is in the Chinese Sunzi Suanjing, from about the 3rd to 5th century: count in threes, fives and sevens, leaving 2, 3 and 2. The answer is 23.",
    "70, 21 and 15 are the magic weights: 70 leaves 1 when divided by 3 and nothing when divided by 5 or 7, and the other two work the same way for 5 and for 7.",
    "Type remainders of 0, 5 and 0 into the 1978 program and it says your number was 105, a number its own trick can never give.",
    "Give the 1978 program a negative remainder and it will cheerfully announce a negative number.",
  ],
  daily: { epoch: RIDDLE_EPOCH },
  achievements: [
    { id: "mind-read", title: "Mind Read", hint: "Let the magician read your mind for the first time", tier: "common" },
    { id: "behind-the-curtain", title: "Behind the Curtain", hint: "Watch the curtain open on how a trick works", tier: "common" },
    { id: "gearhead", title: "Gearhead", hint: "Perform Boomerang three times without a hint", tier: "rare" },
    { id: "caught-you", title: "Caught You", hint: "Catch a lie in the audience yourself", tier: "common" },
    { id: "honest-liar", title: "The Honest Liar", hint: "Name the liar and the true number three times without a hint", tier: "rare" },
    { id: "duelist", title: "Duelist", hint: "Beat the magician at a Grand Master Mind Duel", tier: "legendary" },
    { id: "riddler", title: "Riddler", hint: "Solve seven Daily Riddles", tier: "rare" },
    { id: "seance-1978", title: "1978 Seance", hint: "Something about a number below zero in 1978 mode", tier: "common", secret: true },
  ],
};
