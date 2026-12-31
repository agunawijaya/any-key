import { dartDareManifest } from "./dart-dare/manifest";
import { fiveTanksManifest } from "./five-tanks/manifest";
import { flipwireManifest } from "./flipwire/manifest";
import { greatRemainderManifest } from "./great-remainder/manifest";
import { holdTheHillManifest } from "./hold-the-hill/manifest";
import type { GameManifest } from "./kit/manifest";
import { landerManifest } from "./lander/manifest";
import { longMemoryManifest } from "./long-memory/manifest";
import { mugwumpCoManifest } from "./mugwump-co/manifest";
import { musicManifest } from "./music/manifest";
import { outtaManifest } from "./outta/manifest";
import { overShortManifest } from "./over-short/manifest";
import { paneAndSimpleManifest } from "./pane-and-simple/manifest";
import { solYSombraManifest } from "./sol-y-sombra/manifest";
import { sticklerManifest } from "./stickler/manifest";
import { tenTurnsManifest } from "./ten-turns/manifest";
import { twoHumpsManifest } from "./two-humps/manifest";
import { wombatsManifest } from "./wombats/manifest";

/** Every game in the Hall, in the order the Hall shows them. */
export const games: GameManifest[] = [musicManifest, sticklerManifest, landerManifest, outtaManifest, twoHumpsManifest, longMemoryManifest, overShortManifest, tenTurnsManifest, solYSombraManifest, dartDareManifest, flipwireManifest, greatRemainderManifest, mugwumpCoManifest, holdTheHillManifest, wombatsManifest, fiveTanksManifest, paneAndSimpleManifest];

export const playableGames = games.filter((game) => game.status === "playable");

export const gameById = (id: string) => games.find((game) => game.id === id);

export const oldestYear = Math.min(...games.map((game) => game.inspiredBy.year));
