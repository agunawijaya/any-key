import { duskPondWorld } from "./duskPond/DuskPondView";
import { fieldGuideWorld } from "./fieldGuide/FieldGuideView";
import { glowForestWorld } from "./glowForest/GlowForestView";
import type { World, WorldId } from "./world";

/*
 * Every world, in the order Settings lists them. A new world is a folder
 * here with a `World` export and one line in this list.
 */

export const WORLDS: World[] = [fieldGuideWorld, duskPondWorld, glowForestWorld];

/** The chosen world, or the Field Guide if that one isn't ready. */
export function worldById(id: WorldId): World {
  const found = WORLDS.find((w) => w.id === id);
  return found?.create ? found : fieldGuideWorld;
}
