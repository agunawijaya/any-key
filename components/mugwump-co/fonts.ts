import { Caveat, IM_Fell_English, IM_Fell_English_SC } from "next/font/google";

/** Field notes in the margins and on the map: a quick, legible hand. */
export const handFont = Caveat({ subsets: ["latin", "latin-ext"], weight: ["400", "600"], variable: "--mc-hand" });

/** The printed parts of the field guide: plate titles and creature names. */
export const plateFont = IM_Fell_English({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--mc-plate" });

/** Small capitals for running heads. */
export const capsFont = IM_Fell_English_SC({ subsets: ["latin"], weight: "400", variable: "--mc-caps" });

/** The families as canvas wants them, with fallbacks for the first frame. */
export const FIELD_FONTS = {
  hand: `${handFont.style.fontFamily}, "Segoe Print", cursive`,
  plate: `${plateFont.style.fontFamily}, Georgia, serif`,
  caps: `${capsFont.style.fontFamily}, Georgia, serif`,
};

export type FieldFonts = typeof FIELD_FONTS;
