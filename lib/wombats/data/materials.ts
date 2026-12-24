/*
 * Material constants for the High School and University problems: a small
 * table, so every story states real numbers and a solver could look them up.
 *
 * Sources (values at about room temperature, 300 K, rounded to the figures
 * shown):
 * - Solids: Incropera, DeWitt, Bergman and Lavine, "Fundamentals of Heat and
 *   Mass Transfer", 6th edition, Table A.1 (thermophysical properties of
 *   selected metallic solids).
 * - Water: the same book, Table A.6 (saturated water); air: Table A.4.
 * - Convection coefficients: the same book, Table 1.1 (typical values).
 * - Specific and latent heats of water and ice, the speed of sound and of
 *   light, g: the values school physics data sheets print.
 *
 * A problem states the constant it uses in its story, with its unit; it never
 * relies on the player knowing it. High School stories use the rounded
 * `school` values where there is one.
 */

export type Metal = {
  id: string;
  name: string;
  /** Density, kg/m³. */
  density: number;
  /** Specific heat capacity, J/(kg·K). */
  specificHeat: number;
  /** Thermal conductivity, W/(m·K). */
  conductivity: number;
  /** Thermal diffusivity, m²/s. */
  diffusivity: number;
};

export const METALS: readonly Metal[] = [
  { id: "aluminium", name: "aluminium", density: 2702, specificHeat: 903, conductivity: 237, diffusivity: 97.1e-6 },
  { id: "copper", name: "copper", density: 8933, specificHeat: 385, conductivity: 401, diffusivity: 117e-6 },
  { id: "carbon-steel", name: "carbon steel", density: 7832, specificHeat: 434, conductivity: 63.9, diffusivity: 18.8e-6 },
  { id: "stainless-steel", name: "stainless steel", density: 7900, specificHeat: 477, conductivity: 14.9, diffusivity: 3.95e-6 },
  { id: "brass", name: "brass", density: 8530, specificHeat: 380, conductivity: 110, diffusivity: 33.9e-6 },
  { id: "iron", name: "iron", density: 7870, specificHeat: 447, conductivity: 80.2, diffusivity: 23.1e-6 },
];

export const metalById = (id: string) => METALS.find((m) => m.id === id) ?? METALS[0];

/** Specific heat capacities as school data sheets print them, J/(kg·K). */
export const SCHOOL_SPECIFIC_HEAT = {
  water: 4180,
  ice: 2100,
  aluminium: 900,
  copper: 385,
  iron: 450,
  "olive oil": 1970,
} as const;

/** Latent heats as school data sheets print them, J/kg. */
export const LATENT_HEAT = {
  /** Melting ice. */
  fusion: 334000,
  /** Boiling water. */
  vaporisation: 2260000,
} as const;

/** Water, for pipe flow: density in kg/m³ and kinematic viscosity in m²/s, by temperature in °C. */
export const WATER = [
  { temperature: 10, density: 1000, viscosity: 1.31e-6 },
  { temperature: 20, density: 998, viscosity: 1.0e-6 },
  { temperature: 30, density: 996, viscosity: 0.801e-6 },
  { temperature: 40, density: 992, viscosity: 0.658e-6 },
] as const;

/** Air at room temperature: density kg/m³, kinematic viscosity m²/s, conductivity W/(m·K). */
export const AIR = { density: 1.16, viscosity: 15.9e-6, conductivity: 0.0263 } as const;

/** Typical convection coefficients, W/(m²·K): ranges a story may draw from. */
export const CONVECTION = {
  stillAir: [5, 25],
  movingAir: [25, 250],
  movingWater: [100, 20000],
} as const;

/** Pipe flow stays laminar below this Reynolds number. */
export const LAMINAR_LIMIT = 2300;

export const GRAVITY = 9.81;

/** In air at about 20 °C, m/s. */
export const SPEED_OF_SOUND = 343;

/** In a vacuum, m/s. */
export const SPEED_OF_LIGHT = 3.0e8;
