import { ageOfSail } from "./age-of-sail";
import { greatWar } from "./great-war";
import { seventies } from "./seventies";
import { toyTabletop } from "./toy-tabletop";
import type { Era } from "./types";

/** Every era a player can choose in the settings; the first is the default. */
export const ERAS: Era[] = [greatWar, ageOfSail, seventies, toyTabletop];

export const eraById = (id: string): Era => ERAS.find((era) => era.id === id) ?? ERAS[0];
