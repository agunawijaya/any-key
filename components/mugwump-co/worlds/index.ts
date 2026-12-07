import { fieldGuideWorld } from "./fieldGuide/FieldGuideView";
import type { World, WorldId } from "./world";

/*
 * Every world, in the order Settings lists them. A new world is a folder
 * here with a `World` export and one line in this list.
 */

export const WORLDS: World[] = [
  fieldGuideWorld,
  { id: "dusk-pond", name: "Dusk Pond", blurb: "Coming soon.", ambience: "marsh", create: null },
  { id: "glow-forest", name: "Glow Forest", blurb: "Coming soon.", ambience: "marsh", create: null },
];

/** The chosen world, or the Field Guide if that one isn't ready. */
export function worldById(id: WorldId): World {
  const found = WORLDS.find((w) => w.id === id);
  return found?.create ? found : fieldGuideWorld;
}
