import { Alfa_Slab_One, Courier_Prime, IM_Fell_English, Rye } from "next/font/google";

/** The poster's headline: Victorian wood type with spurs and a carved inline, for the title. */
export const headlineFont = Rye({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--gr-headline" });

/** Numbers, banners and stamps: a heavy slab that reads from the back row. */
export const bannerFont = Alfa_Slab_One({ subsets: ["latin", "latin-ext"], weight: "400", variable: "--gr-banner" });

/** Small print and the magician's patter: an old book face, roman and italic. */
export const printFont = IM_Fell_English({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--gr-print",
});

/** A typewriter's face, for the 1978 Undo Machine's printout and its lightning of letters. */
export const typeFont = Courier_Prime({ subsets: ["latin"], weight: ["400", "700"], variable: "--gr-type" });

export const FONT_CLASSES = `${headlineFont.variable} ${bannerFont.variable} ${printFont.variable} ${typeFont.variable}`;

export const FONT_STACKS = {
  headline: "var(--gr-headline), Georgia, serif",
  banner: "var(--gr-banner), Georgia, serif",
  print: "var(--gr-print), Georgia, serif",
  type: "var(--gr-type), 'Courier New', monospace",
};
