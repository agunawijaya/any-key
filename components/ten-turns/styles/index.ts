import type { StyleFactory, StyleId } from "./style";
import { GLADIATOR_THEME } from "./gladiator/theme";
import { GraphPaperStyle } from "./graph/GraphPaperStyle";
import { LAB_THEME } from "./lab/theme";
import { StorybookStyle } from "./storybook/StorybookStyle";

/*
 * Every style the player can choose in Settings. The three marked coming
 * arrive with prompt 10c; until then they show in the list, greyed out.
 */

export type StyleEntry = { id: StyleId; name: string; blurb: string; create: StyleFactory | null };

export const STYLES: StyleEntry[] = [
  { id: "storybook", name: "Spooky Storybook", blurb: "A picture book come alive: a meadow, a moonlit pit, a very fluffy menace.", create: (ctx, fonts) => new StorybookStyle(ctx, fonts) },
  { id: "arena", name: "Gladiator Arena", blurb: "A stone arena, a roaring crowd, and an undefeated champion in a tiny crested helmet.", create: (ctx, fonts) => new StorybookStyle(ctx, fonts, GLADIATOR_THEME) },
  { id: "graph-paper", name: "1970s Graph Paper", blurb: "The pit as a pen plotter draws it, angles and all, on graph paper or a green screen.", create: (ctx) => new GraphPaperStyle(ctx) },
  { id: "lab", name: "Sci-Fi Lab", blurb: "A test chamber, scientists behind the glass, and an escaped specimen with glowing markings.", create: (ctx, fonts) => new StorybookStyle(ctx, fonts, LAB_THEME) },
];

/** The chosen style if it is ready, otherwise the Storybook. */
export function styleEntry(id: StyleId): StyleEntry & { create: StyleFactory } {
  const entry = STYLES.find((s) => s.id === id && s.create) ?? STYLES[0];
  return entry as StyleEntry & { create: StyleFactory };
}
