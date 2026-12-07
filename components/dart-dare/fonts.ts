import { Fredoka, Leckerli_One } from "next/font/google";

/** The booth sign's hand-painted script. */
export const signFont = Leckerli_One({ subsets: ["latin"], weight: "400", variable: "--dd-sign" });

/** Rounded numerals for the board's painted numbers and the meter's labels. */
export const roundFont = Fredoka({ subsets: ["latin"], weight: ["500", "600"], variable: "--dd-round" });

/** The font families as canvas can use them, once the page has the variables. */
export const FONT_STACKS = {
  sign: `${signFont.style.fontFamily}, "Brush Script MT", cursive`,
  round: `${roundFont.style.fontFamily}, system-ui, sans-serif`,
};

/** Wait for both faces before the first frame, so nothing is lettered in a fallback. */
export const fontsReady = () =>
  Promise.all([signFont, roundFont].map((f) => document.fonts.load(`40px ${f.style.fontFamily}`))).then(() => undefined);
