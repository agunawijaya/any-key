import type { GameManifest } from "@/lib/kit/manifest";
import { DAILY_EPOCH } from "./daily";

export const dartDareManifest: GameManifest = {
  id: "dart-dare",
  title: "Dart Dare",
  status: "playable",
  route: "/dart-dare",
  kind: "Party darts",
  category: "action",
  // Party games seat up to eight on one screen; the kit's field knows only one or two players so far.
  players: "1–2",
  sessionMinutes: [3, 10],
  tagline: "Same average. Different nerve.",
  blurb:
    "Three throws, one average, a lot of nerve. Throw at a lantern-lit festival, a 1978 rec room or a space station, with friends on one screen or against rivals who each have their own idea of risk.",
  // The listing names only Creative Computing; David H. Ahl is the author two independent catalogues give (docs/dart-dare/ABOUT.md).
  inspiredBy: { originalTitle: "Bullseye", file: "BULLSEYE.BAS", author: "David H. Ahl", publisher: "Creative Computing", year: 1978 },
  palette: ["#e0533d", "#1d2347", "#f6c35b"],
  accent: "#e0533d",
  // A dart flying into a ring: the ring at the upper right, the dart's point at its centre.
  emblem:
    "M15 2.5a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13zm0 2a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zm0 2.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM13.6 10.4l1.1 1.1-6.6 6.6.6 2.4-1.4 1.4-1.2-2.6-2.6-1.2 1.4-1.4 2.4.6z",
  stats: [
    { value: "3", label: "throws" },
    { value: "18", label: "average" },
    { value: "200", label: "to win" },
  ],
  modes: ["Party", "Vs CPU", "Solo Sprint", "Daily Dare", "1978 mode"],
  moonsName: "venues",
  moons: ["Lantern Festival", "1978 Rec Room (coming)", "Space Station (coming)"],
  trivia: [
    "In 1978 all three throws averaged exactly 18 points a dart. The choice was never about the best throw, only about how much risk you could stand.",
    "The 1978 menu offered three throws, but the program sent throw 3 to the same odds as throw 1. The underarm throw it promised was never thrown until now.",
    "A fast throw in 1978 could never score 10: its thresholds for 20 and for 10 were the same number.",
    "Typing 0 for your throw in 1978 was not refused. With nowhere to branch, the program fell through to the next line, which was the fast throw.",
    "The winners' list in 1978 had room for ten. An eleventh player crossing 200 in the same round stopped the program with an error.",
  ],
  daily: { epoch: DAILY_EPOCH },
  achievements: [
    { id: "first-200", title: "First to 200", hint: "Win a game of Dart Dare", tier: "common" },
    { id: "lost-throw", title: "The Lost Throw", hint: "Win a game with at least three underarm throws", tier: "common" },
    { id: "nerve-of-steel", title: "Nerve of Steel", hint: "Win throwing nothing but Fast", tier: "rare" },
    { id: "slow-and-steady", title: "Slow and Steady", hint: "Win throwing nothing but Controlled", tier: "rare" },
    { id: "comeback", title: "Comeback", hint: "Win after trailing by 60 points or more", tier: "rare" },
    { id: "clutch-beater", title: "Clutch Beater", hint: "Beat Clutch at its own numbers", tier: "rare" },
    { id: "three-in-gold", title: "Three in the Gold", hint: "Three bullseyes in a row", tier: "rare" },
    { id: "two-clicks", title: "Two Clicks", hint: "Win with the Pro meter, no steady hands", tier: "rare" },
    { id: "full-house", title: "Full House", hint: "Finish a party game with eight players", tier: "common" },
    { id: "ladder", title: "Top of the Ladder", hint: "Make par on every step of the Sprint ladder", tier: "legendary" },
    { id: "daily-three", title: "Regular", hint: "Throw three Daily Dares", tier: "common" },
    { id: "survivor-1978", title: "1978 Survivor", hint: "Finish a twenty-player game in 1978 mode", tier: "legendary" },
    { id: "throw-zero", title: "Throw Zero", hint: "Something the 1978 terminal should have refused", tier: "common", secret: true },
  ],
};
