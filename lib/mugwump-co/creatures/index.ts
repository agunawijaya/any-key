import type { AnyCreature, CreatureId } from "../creature";
import { hurkle } from "./hurkle";
import { mugwump } from "./mugwump";

/*
 * Every creature the hunts know, in field-guide order. A new creature is a
 * module in this folder and one line here.
 */

export const CREATURES: AnyCreature[] = [mugwump as AnyCreature, hurkle as AnyCreature];

export function creatureById(id: CreatureId): AnyCreature {
  const found = CREATURES.find((c) => c.id === id);
  if (!found) throw new Error(`No creature called ${id}`);
  return found;
}
