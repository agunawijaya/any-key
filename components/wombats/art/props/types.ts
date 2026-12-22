import type { ReactNode } from "react";
import type { PropKind } from "@/lib/wombats/types";

/**
 * One prop's drawing: SVG content in a 300 × 200 box, standing on y = 190,
 * centred on x = 150. `label` is a short hand-lettered note the story gives
 * ("5 m", "$4.20", "1 : 25,000"), placed where it reads naturally.
 */
export type PropArt = (props: { label?: string }) => ReactNode;

export type PropArtMap = Partial<Record<PropKind, PropArt>>;
