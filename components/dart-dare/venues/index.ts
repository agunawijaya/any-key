import { lanternFestival } from "./lantern-festival/festival";
import type { Venue } from "./venue";

/*
 * Every venue a player can pick in Settings. A venue is a preference, never
 * an unlock: the list is the same for everyone from the first visit. Prompt
 * 04b adds the 1978 rec room and the space station here.
 */

export const VENUES: readonly Venue[] = [lanternFestival];

export const DEFAULT_VENUE = lanternFestival;

export const venueById = (id: string): Venue => VENUES.find((v) => v.id === id) ?? DEFAULT_VENUE;

/** Where 1978 mode sits: the rec room once it exists, the festival until then. */
export const VENUE_1978 = (): Venue => venueById("rec-room");
