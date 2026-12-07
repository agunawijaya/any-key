import { Caveat, Cinzel, Kalam, Quicksand, Spectral, Tilt_Neon } from "next/font/google";

/** Letters cut into brass: the nameplate, the switch numbers, the counter. */
export const engravedFont = Cinzel({ subsets: ["latin"], weight: ["500", "700", "900"], variable: "--fw-engraved" });

/** The notebook's pencil. */
export const pencilFont = Caveat({ subsets: ["latin"], weight: ["500", "700"], variable: "--fw-pencil" });

/** Everything else: menus, results, settings. */
export const bookFont = Spectral({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--fw-book" });

/** Neon Tubes: letters bent from glass tube. */
export const neonFont = Tilt_Neon({ subsets: ["latin"], variable: "--fw-neon" });

/** Paper Lanterns: numbers brushed on paper. */
export const brushFont = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--fw-brush" });

/** Glow Sea: soft, rounded lettering. */
export const seaFont = Quicksand({ subsets: ["latin"], weight: ["500", "700"], variable: "--fw-sea" });
