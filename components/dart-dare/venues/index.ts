import { lanternFestival } from "./lantern-festival/festival";
import { recRoom } from "./rec-room/recRoom";
import { spaceStation } from "./space-station/station";
import type { Venue } from "./venue";

/*
 * Every venue a player can pick, in Settings or from the pause menu. A venue
 * is a preference, never an unlock: the list is the same for everyone from
 * the first visit. 1978 mode has its own pick, the rec room unless changed.
 */

export const VENUES: readonly Venue[] = [lanternFestival, recRoom, spaceStation];

export const DEFAULT_VENUE = lanternFestival;

export const venueById = (id: string): Venue => VENUES.find((v) => v.id === id) ?? DEFAULT_VENUE;

