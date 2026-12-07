import { Caveat, Fraunces, IM_Fell_English, IM_Fell_English_SC, Quicksand, Tilt_Neon } from "next/font/google";

/** Field notes in the margins and on the map: a quick, legible hand. */
export const handFont = Caveat({ subsets: ["latin", "latin-ext"], weight: ["400", "600"], variable: "--mc-hand" });

/** The printed parts of the field guide: plate titles and creature names. */
export const plateFont = IM_Fell_English({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--mc-plate" });

/** Small capitals for running heads. */
export const capsFont = IM_Fell_English_SC({ subsets: ["latin"], weight: "400", variable: "--mc-caps" });

/** The Dusk Pond's titles: a soft, warm book face. */
export const pondFont = Fraunces({ subsets: ["latin"], axes: ["SOFT", "opsz"], style: ["normal", "italic"], variable: "--mc-pond" });

/** The Glow Forest's titles: letters bent from glass tubes. */
export const neonFont = Tilt_Neon({ subsets: ["latin"], variable: "--mc-neon" });

/** Labels and numbers in both newer worlds: round and easy to read small. */
export const roundFont = Quicksand({ subsets: ["latin"], weight: ["500", "700"], variable: "--mc-round" });

/** The families as canvas wants them, with fallbacks for the first frame. */
export const FIELD_FONTS = {
  hand: `${handFont.style.fontFamily}, "Segoe Print", cursive`,
  plate: `${plateFont.style.fontFamily}, Georgia, serif`,
  caps: `${capsFont.style.fontFamily}, Georgia, serif`,
};

export type FieldFonts = typeof FIELD_FONTS;

/** The newer worlds' families: one for titles, one for everything else. */
export type WorldFonts = { title: string; body: string };

export const POND_FONTS: WorldFonts = {
  title: `${pondFont.style.fontFamily}, Georgia, serif`,
  body: `${roundFont.style.fontFamily}, "Segoe UI", sans-serif`,
};

export const FOREST_FONTS: WorldFonts = {
  title: `${neonFont.style.fontFamily}, "Segoe UI", sans-serif`,
  body: `${roundFont.style.fontFamily}, "Segoe UI", sans-serif`,
};

/** Asks the browser for a world's fonts; resolves when they can be drawn (or have failed). */
export function loadWorldFonts(fonts: WorldFonts): Promise<unknown> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  const families = [fonts.title, fonts.body].map((f) => f.split(",")[0]);
  return Promise.all(families.flatMap((f) => [document.fonts.load(`500 40px ${f}`), document.fonts.load(`700 40px ${f}`), document.fonts.load(`italic 400 40px ${f}`)])).catch(() => undefined);
}
