import { Fraunces, Patrick_Hand } from "next/font/google";

/** The story's type: a soft old-style serif that reads like a picture book's. */
export const storyFont = Fraunces({ subsets: ["latin", "latin-ext"], axes: ["SOFT", "WONK", "opsz"], style: ["normal", "italic"], variable: "--wb-story" });

/** Labels, notes in the margin and the diagram's figures: a neat hand. */
export const handFont = Patrick_Hand({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--wb-hand" });

export const FONT_CLASSES = `${storyFont.variable} ${handFont.variable}`;
