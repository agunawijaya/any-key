/*
 * The Field Guide's two pages. The morning page is bright rag paper with
 * sepia ink and clear watercolour; the night page is the same marsh on deep
 * indigo paper, the ink faintly luminous and the reeds lit from within.
 * Neither is the other inverted: the night page has its own pigments.
 */

export type FieldPalette = {
  night: boolean;
  paper: string;
  paperShade: string;
  /** Specks and fibres in the paper. */
  grain: string;
  ink: string;
  inkSoft: string;
  /** A halo drawn under the ink, at night only. */
  inkGlow: string | null;
  pencil: string;
  water: string;
  waterDeep: string;
  meadow: string;
  meadowDry: string;
  moss: string;
  reed: string;
  bark: string;
  leaf: string;
  stone: string;
  flower: string[];
  /** One ink per mugwump, so its rings and its notes match. */
  rings: [string, string, string, string];
  firefly: string;
  /** The colour a page fades to when the weathervane rules part of it out. */
  erased: string;
  notes: string;
  accent: string;
};

export const MORNING: FieldPalette = {
  night: false,
  paper: "#f3ead6",
  paperShade: "#dcc9a3",
  grain: "#8c7350",
  ink: "#33291f",
  inkSoft: "#6b5a47",
  inkGlow: null,
  pencil: "#8f8677",
  water: "#5f9cc6",
  waterDeep: "#2f6d9e",
  meadow: "#97bd68",
  meadowDry: "#d4b66e",
  moss: "#6e9548",
  reed: "#a58f4f",
  bark: "#7d5a3c",
  leaf: "#5c8d43",
  stone: "#9c968b",
  flower: ["#d9623f", "#e7b631", "#9a6bc4", "#f0f0f0"],
  rings: ["#c8432a", "#2a62a8", "#8a3fa0", "#b07a12"],
  firefly: "#f2b51e",
  erased: "#f6efe0",
  notes: "#3b3127",
  accent: "#2f7d6b",
};

export const NIGHT: FieldPalette = {
  night: true,
  paper: "#141a3a",
  paperShade: "#0a0e24",
  grain: "#5d6aa8",
  ink: "#b9dcff",
  inkSoft: "#7f9ccc",
  inkGlow: "#5aa8ff",
  pencil: "#4b5891",
  water: "#1d4f86",
  waterDeep: "#0d2b58",
  meadow: "#1f5a52",
  meadowDry: "#33416e",
  moss: "#2d7a5c",
  reed: "#62f0c0",
  bark: "#3b3f6e",
  leaf: "#246b5a",
  stone: "#4a5385",
  flower: ["#ff8f73", "#ffe27a", "#c8a2ff", "#bdf6ff"],
  rings: ["#ff8b6e", "#7ec8ff", "#d9a4ff", "#ffd66b"],
  firefly: "#eaff7a",
  erased: "#0d1230",
  notes: "#cfe3ff",
  accent: "#6fe3c4",
};

export const paletteFor = (night: boolean) => (night ? NIGHT : MORNING);
