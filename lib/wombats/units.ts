/*
 * Units the problems use. Each has a dimension and a factor to the base unit
 * of that dimension, so the checker can tell that a speed was asked in a
 * speed and the walk can offer the right few units to choose from.
 */

export type Dimension =
  | "count"
  | "length"
  | "area"
  | "volume"
  | "mass"
  | "time"
  | "clock"
  | "speed"
  | "money"
  | "temperature"
  | "angle"
  | "ratio"
  | "percent"
  // High School and University: the physics a problem states and asks.
  | "acceleration"
  | "force"
  | "energy"
  | "power"
  | "pressure"
  | "current"
  | "voltage"
  | "resistance"
  | "charge"
  | "frequency"
  | "flow"
  | "density"
  | "rate"
  | "angular-speed"
  | "temperature-change"
  | "per-length"
  | "thermal-resistance"
  | "conductivity"
  | "heat-capacity"
  | "transfer-coefficient"
  | "diffusivity"
  | "heat-flux"
  | "stiffness"
  | "viscosity";

export type UnitInfo = {
  symbol: string;
  /** Singular and plural, for the story and the answer line. */
  one: string;
  many: string;
  dimension: Dimension;
  /** Multiply by this to reach the dimension's base unit. */
  toBase: number;
};

const unit = (symbol: string, one: string, many: string, dimension: Dimension, toBase = 1): UnitInfo => ({ symbol, one, many, dimension, toBase });

export const UNITS = {
  none: unit("", "", "", "count"),
  item: unit("", "", "", "count"),
  mm: unit("mm", "millimetre", "millimetres", "length", 0.001),
  cm: unit("cm", "centimetre", "centimetres", "length", 0.01),
  m: unit("m", "metre", "metres", "length"),
  km: unit("km", "kilometre", "kilometres", "length", 1000),
  in: unit("in", "inch", "inches", "length", 0.0254),
  ft: unit("ft", "foot", "feet", "length", 0.3048),
  yd: unit("yd", "yard", "yards", "length", 0.9144),
  mi: unit("mi", "mile", "miles", "length", 1609.344),
  cm2: unit("cm²", "square centimetre", "square centimetres", "area", 1e-4),
  m2: unit("m²", "square metre", "square metres", "area"),
  ft2: unit("sq ft", "square foot", "square feet", "area", 0.09290304),
  cm3: unit("cm³", "cubic centimetre", "cubic centimetres", "volume", 1e-6),
  m3: unit("m³", "cubic metre", "cubic metres", "volume"),
  ml: unit("ml", "millilitre", "millilitres", "volume", 1e-6),
  l: unit("l", "litre", "litres", "volume", 1e-3),
  floz: unit("fl oz", "fluid ounce", "fluid ounces", "volume", 2.84130625e-5),
  pt: unit("pt", "pint", "pints", "volume", 5.6826125e-4),
  g: unit("g", "gram", "grams", "mass", 1e-3),
  kg: unit("kg", "kilogram", "kilograms", "mass"),
  oz: unit("oz", "ounce", "ounces", "mass", 0.028349523125),
  lb: unit("lb", "pound", "pounds", "mass", 0.45359237),
  s: unit("s", "second", "seconds", "time"),
  min: unit("min", "minute", "minutes", "time", 60),
  h: unit("h", "hour", "hours", "time", 3600),
  day: unit("", "day", "days", "time", 86400),
  week: unit("", "week", "weeks", "time", 604800),
  /** A time of day, held as minutes after midnight. */
  clock: unit("", "o'clock", "o'clock", "clock"),
  kmh: unit("km/h", "kilometre an hour", "kilometres an hour", "speed", 1 / 3.6),
  ms: unit("m/s", "metre a second", "metres a second", "speed"),
  mms: unit("mm/s", "millimetre a second", "millimetres a second", "speed", 0.001),
  cms: unit("cm/s", "centimetre a second", "centimetres a second", "speed", 0.01),
  mph: unit("mph", "mile an hour", "miles an hour", "speed", 0.44704),
  /** Money is held in cents or pence, so sums stay whole. */
  cent: unit("¢", "cent", "cents", "money", 0.01),
  dollar: unit("$", "dollar", "dollars", "money"),
  penny: unit("p", "penny", "pence", "money", 0.01),
  pound: unit("£", "pound", "pounds", "money"),
  degC: unit("°C", "degree Celsius", "degrees Celsius", "temperature"),
  deg: unit("°", "degree", "degrees", "angle"),
  percent: unit("%", "percent", "percent", "percent"),
  ratio: unit("", "", "", "ratio"),
  year: unit("", "year", "years", "time", 31557600),
  rad: unit("rad", "radian", "radians", "angle", 180 / Math.PI),
  ms2: unit("m/s²", "metre per second squared", "metres per second squared", "acceleration"),
  N: unit("N", "newton", "newtons", "force"),
  kN: unit("kN", "kilonewton", "kilonewtons", "force", 1000),
  J: unit("J", "joule", "joules", "energy"),
  kJ: unit("kJ", "kilojoule", "kilojoules", "energy", 1000),
  MJ: unit("MJ", "megajoule", "megajoules", "energy", 1e6),
  kWh: unit("kWh", "kilowatt-hour", "kilowatt-hours", "energy", 3.6e6),
  W: unit("W", "watt", "watts", "power"),
  kW: unit("kW", "kilowatt", "kilowatts", "power", 1000),
  Pa: unit("Pa", "pascal", "pascals", "pressure"),
  kPa: unit("kPa", "kilopascal", "kilopascals", "pressure", 1000),
  A: unit("A", "amp", "amps", "current"),
  mA: unit("mA", "milliamp", "milliamps", "current", 0.001),
  V: unit("V", "volt", "volts", "voltage"),
  ohm: unit("Ω", "ohm", "ohms", "resistance"),
  kohm: unit("kΩ", "kilohm", "kilohms", "resistance", 1000),
  C: unit("C", "coulomb", "coulombs", "charge"),
  Hz: unit("Hz", "hertz", "hertz", "frequency"),
  kHz: unit("kHz", "kilohertz", "kilohertz", "frequency", 1000),
  MHz: unit("MHz", "megahertz", "megahertz", "frequency", 1e6),
  m3s: unit("m³/s", "cubic metre a second", "cubic metres a second", "flow"),
  ls: unit("l/s", "litre a second", "litres a second", "flow", 1e-3),
  lmin: unit("l/min", "litre a minute", "litres a minute", "flow", 1e-3 / 60),
  kgm3: unit("kg/m³", "kilogram per cubic metre", "kilograms per cubic metre", "density"),
  /** A rate of change per unit time: a decay constant, a growth rate. */
  pers: unit("per s", "per second", "per second", "rate"),
  permin: unit("per min", "per minute", "per minute", "rate", 1 / 60),
  /** Turning: radians a second and turns a minute, offered only when the answer is in them. */
  rads: unit("rad/s", "radian per second", "radians per second", "angular-speed"),
  rpm: unit("rev/min", "turn a minute", "turns a minute", "angular-speed", (2 * Math.PI) / 60),
  perh: unit("per h", "per hour", "per hour", "rate", 1 / 3600),
  peryear: unit("per year", "per year", "per year", "rate", 1 / 31557600),
  /** A difference of temperature: kelvin and degrees Celsius are the same size. */
  K: unit("K", "kelvin", "kelvin", "temperature-change"),
  perm: unit("per m", "per metre", "per metre", "per-length"),
  /** A layer's thermal resistance per square metre, thickness ÷ conductivity. */
  m2KW: unit("m²·K/W", "square metre kelvin per watt", "square metre kelvins per watt", "thermal-resistance"),
  WmK: unit("W/(m·K)", "watt per metre kelvin", "watts per metre kelvin", "conductivity"),
  JkgK: unit("J/(kg·K)", "joule per kilogram kelvin", "joules per kilogram kelvin", "heat-capacity"),
  Wm2K: unit("W/(m²·K)", "watt per square metre kelvin", "watts per square metre kelvin", "transfer-coefficient"),
  /** Diffusivity and kinematic viscosity share a unit: square metres a second. */
  m2s: unit("m²/s", "square metre a second", "square metres a second", "diffusivity"),
  Wm2: unit("W/m²", "watt per square metre", "watts per square metre", "heat-flux"),
  Nm: unit("N/m", "newton per metre", "newtons per metre", "stiffness"),
  /** Dynamic viscosity: how thick a liquid is. */
  Pas: unit("Pa·s", "pascal second", "pascal seconds", "viscosity"),
} satisfies Record<string, UnitInfo>;

export type UnitId = keyof typeof UNITS;

export const unitInfo = (id: UnitId): UnitInfo => UNITS[id];

export const dimensionOf = (id: UnitId): Dimension => UNITS[id].dimension;

/** Dimensions whose answer is asked in one named unit, with no neighbours to choose from. */
const FIXED_DIMENSIONS = new Set<Dimension>(["thermal-resistance", "rate", "temperature-change", "per-length", "conductivity", "heat-capacity", "transfer-coefficient", "diffusivity", "heat-flux", "stiffness", "density", "acceleration", "viscosity"]);

/** Units offered only to an answer asked in them. */
const NICHE = new Set<UnitId>(["rad", "mms", "cms"]);

/** The units the answer line offers for a dimension: the right one and its neighbours. */
export function unitChoices(id: UnitId, system: "metric" | "imperial" = "metric"): UnitId[] {
  const dimension = dimensionOf(id);
  if (dimension === "count" || dimension === "ratio" || dimension === "clock") return [id];
  // Physics answers are asked in their own unit (the question names it); offering kelvin beside °C would only confuse.
  if (FIXED_DIMENSIONS.has(dimension)) return [id];
  const imperial = new Set<UnitId>(["in", "ft", "yd", "mi", "ft2", "floz", "pt", "oz", "lb", "mph"]);
  const same = (Object.keys(UNITS) as UnitId[]).filter((u) => dimensionOf(u) === dimension);
  // Radians and the slow speeds are offered only when the answer is in them: a Middle School angle stays in degrees.
  const fitting = same.filter((u) => u === id || (imperial.has(u) === (system === "imperial") && !NICHE.has(u)));
  return fitting.length > 1 ? fitting : same;
}

/** A value in one unit expressed in another of the same dimension. */
export function convert(value: number, from: UnitId, to: UnitId): number {
  if (dimensionOf(from) !== dimensionOf(to)) throw new Error(`Cannot convert ${from} to ${to}`);
  return (value * UNITS[from].toBase) / UNITS[to].toBase;
}

/** "3 metres", "1 metre", "45 min" in the answer line uses the symbol when there is one. */
export function withUnit(text: string, id: UnitId, value: number): string {
  const info = UNITS[id];
  if (id === "dollar") return `$${text}`;
  if (id === "pound") return `£${text}`;
  if (!info.symbol && !info.one) return text;
  if (info.symbol) return info.symbol.startsWith("°") || info.symbol === "%" || info.symbol === "¢" || info.symbol === "p" ? `${text}${info.symbol}` : `${text} ${info.symbol}`;
  return `${text} ${value === 1 ? info.one : info.many}`;
}
