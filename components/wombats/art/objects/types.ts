import type { ReactNode } from "react";

/**
 * One object's drawing: SVG content in a 100 × 100 box, standing on y = 94,
 * facing right where it has a front. `label` is only used by the gift box.
 */
export type ObjectArt = (props: { label?: string }) => ReactNode;

export type ObjectArtMap = Record<string, ObjectArt>;
