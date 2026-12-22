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
  | "percent";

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
} satisfies Record<string, UnitInfo>;

export type UnitId = keyof typeof UNITS;

export const unitInfo = (id: UnitId): UnitInfo => UNITS[id];

export const dimensionOf = (id: UnitId): Dimension => UNITS[id].dimension;

/** The units the answer line offers for a dimension: the right one and its neighbours. */
export function unitChoices(id: UnitId, system: "metric" | "imperial" = "metric"): UnitId[] {
  const dimension = dimensionOf(id);
  if (dimension === "count" || dimension === "ratio" || dimension === "clock") return [id];
  const imperial = new Set<UnitId>(["in", "ft", "yd", "mi", "ft2", "floz", "pt", "oz", "lb", "mph"]);
  const same = (Object.keys(UNITS) as UnitId[]).filter((u) => dimensionOf(u) === dimension);
  const fitting = same.filter((u) => u === id || imperial.has(u) === (system === "imperial"));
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
