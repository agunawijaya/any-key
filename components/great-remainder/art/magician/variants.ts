/*
 * The three magicians offered to the owner. Each is one costume and one
 * face on the same rig; the owner picks one and the other two go.
 */

export type MagicianVariant = {
  id: "vesper" | "orlando" | "marigold";
  /** What the owner sees in the lineup. */
  label: string;
  skin: string;
  skinShade: string;
  blush: string;
  hair: string;
  hairLight: string;
  hairStyle: "bob" | "silver" | "quiff";
  facialHair: "none" | "handlebar";
  eyes: string;
  lashes: boolean;
  /** Lines at the eyes and brow, for age. */
  creases: boolean;
  shoulder: number;
  coat: string;
  coatShade: string;
  coatLight: string;
  facing: string;
  waistcoat: string;
  waistcoatShade: string;
  trousers: string;
  trouserStripe: string | null;
  braid: string | null;
  tie: string;
  lining: string;
  cape: { outer: string; outerShade: string; lining: string; liningShade: string } | null;
  hat: { crown: string; band: string; tilt: number } | null;
  flower: string;
};

export const VARIANTS: MagicianVariant[] = [
  {
    id: "vesper",
    label: "Madame Vesper",
    skin: "#a8694a",
    skinShade: "#7c4a33",
    blush: "#c9554e",
    hair: "#1c1416",
    hairLight: "#4a3a52",
    hairStyle: "bob",
    facialHair: "none",
    eyes: "#3a2416",
    lashes: true,
    creases: false,
    shoulder: 58,
    coat: "#c0282f",
    coatShade: "#7f161f",
    coatLight: "#e0484a",
    facing: "#1d1411",
    waistcoat: "#f1d9a0",
    waistcoatShade: "#c9a96a",
    trousers: "#1d1411",
    trouserStripe: "#e6aa3c",
    braid: "#e6aa3c",
    tie: "#1d1411",
    lining: "#1f6670",
    cape: null,
    hat: { crown: "#1d1411", band: "#c0282f", tilt: -9 },
    flower: "#f3e6c8",
  },
  {
    id: "orlando",
    label: "The Old Professor",
    skin: "#efc39d",
    skinShade: "#c9906a",
    blush: "#de7a6a",
    hair: "#e9e4dc",
    hairLight: "#ffffff",
    hairStyle: "silver",
    facialHair: "handlebar",
    eyes: "#2b4a6a",
    lashes: false,
    creases: true,
    shoulder: 66,
    coat: "#1d1411",
    coatShade: "#0b0708",
    coatLight: "#3a2e38",
    facing: "#2e2530",
    waistcoat: "#d9472b",
    waistcoatShade: "#9a2a18",
    trousers: "#1d1411",
    trouserStripe: null,
    braid: null,
    tie: "#f3e6c8",
    lining: "#d9472b",
    cape: { outer: "#1e2a5a", outerShade: "#121a3c", lining: "#d9472b", liningShade: "#9a2a18" },
    hat: { crown: "#1d1411", band: "#1e2a5a", tilt: 4 },
    flower: "#d9472b",
  },
  {
    id: "marigold",
    label: "Kit Marigold",
    skin: "#d9a274",
    skinShade: "#b07650",
    blush: "#d9705c",
    hair: "#17131a",
    hairLight: "#3b4a6b",
    hairStyle: "quiff",
    facialHair: "none",
    eyes: "#2a1a10",
    lashes: false,
    creases: false,
    shoulder: 60,
    coat: "#1f6f55",
    coatShade: "#114231",
    coatLight: "#2f9572",
    facing: "#0f2e24",
    waistcoat: "#f2a33a",
    waistcoatShade: "#c27620",
    trousers: "#2a1e3a",
    trouserStripe: "#1f6f55",
    braid: null,
    tie: "#7a2a6a",
    lining: "#f2a33a",
    cape: null,
    hat: null,
    flower: "#f2a33a",
  },
];

export const variantById = (id: string | null | undefined) => VARIANTS.find((v) => v.id === id) ?? VARIANTS[0];
