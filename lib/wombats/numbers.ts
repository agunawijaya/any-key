import type { AnswerForm } from "./types";

/*
 * Numbers as the book prints them and as a player types them: thousands
 * separators, money with two places, times of day, simple fractions, and the
 * arithmetic of the worked solution ("12 × 4 ÷ 3"), which the checker
 * evaluates itself rather than trusting the step's own value.
 */

/** Rounds away float dust: 0.1 + 0.2 prints as 0.3. */
export const clean = (n: number, places = 9) => Number(n.toFixed(places));

const SUPERSCRIPT: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

/** An exponent in superscript: "-6" as "⁻⁶". */
export const superscript = (text: string) => Array.from(text).map((c) => SUPERSCRIPT[c] ?? c).join("");

/**
 * A number too small or too large for plain digits, in standard form with
 * three significant figures at most: "1.5 × 10⁻⁵", "3 × 10⁸". Physics
 * constants read this way; nothing below High School is that small.
 */
function standardForm(n: number): string {
  const exponent = Math.floor(Math.log10(Math.abs(n)));
  const mantissa = Number((n / 10 ** exponent).toPrecision(3));
  return `${mantissa < 0 ? "−" : ""}${Math.abs(mantissa)} × 10${superscript(String(exponent))}`;
}

/** "1,200", "3.5", "−4": a proper minus sign for negatives; standard form below a thousandth or from a hundred million. */
export function shown(n: number, places?: number): string {
  if (places === undefined && n !== 0 && (Math.abs(n) < 1e-3 || Math.abs(n) >= 1e8)) return standardForm(n);
  const value = places === undefined ? clean(n) : Number(n.toFixed(places));
  const [whole, fraction] = Math.abs(value).toString().split(".");
  const grouped = whole.length > 4 ? whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : whole;
  return `${value < 0 ? "−" : ""}${grouped}${fraction ? `.${fraction}` : ""}`;
}

/** Cents or pence as "$4.05" or "£4.05"; whole amounts drop the ".00" only when asked. */
export function money(minor: number, currency: "dollar" | "pound", dropZeros = false): string {
  const sign = minor < 0 ? "−" : "";
  const major = Math.abs(minor) / 100;
  const text = dropZeros && Number.isInteger(major) ? shown(major) : major.toFixed(2).replace(/\B(?=(\d{3})+(?!\d)\.)/g, ",");
  return `${sign}${currency === "dollar" ? "$" : "£"}${text}`;
}

/** Small amounts read better as "45¢" or "45p". */
export function moneyWords(minor: number, currency: "dollar" | "pound"): string {
  if (Math.abs(minor) < 100) return `${minor}${currency === "dollar" ? "¢" : "p"}`;
  return money(minor, currency);
}

/** Minutes after midnight as "3:05 pm". */
export function clockTime(minutes: number): string {
  const day = ((minutes % 1440) + 1440) % 1440;
  const h24 = Math.floor(day / 60);
  const m = day % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${h24 < 12 ? "am" : "pm"}`;
}

/** A duration in minutes as "1 hour 25 minutes". */
export function duration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const parts = [h ? `${h} hour${h === 1 ? "" : "s"}` : "", m ? `${m} minute${m === 1 ? "" : "s"}` : ""].filter(Boolean);
  return parts.join(" ") || "0 minutes";
}

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** A fraction in lowest terms, "3/4"; whole numbers stay whole. */
export function fraction(numerator: number, denominator: number): string {
  const g = gcd(numerator, denominator) || 1;
  const n = numerator / g;
  const d = denominator / g;
  return d === 1 ? String(n) : `${n}/${d}`;
}

/** An answer value as the book shows it in a given form. */
export function formatAnswer(value: number, form: AnswerForm, currency: "dollar" | "pound" = "dollar"): string {
  switch (form) {
    case "money":
      return money(value, currency);
    case "clock":
      return clockTime(value);
    case "fraction":
      return asFraction(value) ?? shown(value);
    default:
      return shown(value);
  }
}

/** The nearest simple fraction (denominator up to 100) that equals the value, or null. */
export function asFraction(value: number): string | null {
  for (let d = 1; d <= 100; d++) {
    const n = Math.round(value * d);
    if (Math.abs(n / d - value) < 1e-9) return fraction(n, d);
  }
  return null;
}

/** A fraction written as a mixed number where it passes a whole: 27/8 → "3 3/8". Null when no simple fraction fits. */
export function asMixed(value: number): string | null {
  const plain = asFraction(Math.abs(value));
  if (!plain) return null;
  const sign = value < 0 ? "−" : "";
  const [n, d] = plain.split("/").map(Number);
  if (!d || n < d) return sign + plain;
  const whole = Math.floor(n / d);
  return `${sign}${whole}${n % d ? ` ${n % d}/${d}` : ""}`;
}

/** A value as a fraction, improper ("27/8") or mixed ("3 3/8"), falling back to a decimal when no simple fraction fits. */
export const fractionText = (value: number, style: "improper" | "mixed") => (style === "mixed" ? asMixed(value) : asFraction(value)) ?? shown(value);

/* ---------- Reading what a player typed ---------- */

/**
 * A typed answer as a number, or null. Takes "1,200", "3.5", "-4", "−4",
 * "3/4", "1 1/2", "$4.05" (as cents when the form is money), "3:05 pm" (as
 * minutes after midnight when the form is a clock).
 */
export function readAnswer(typed: string, form: AnswerForm): number | null {
  const text = typed.trim().toLowerCase().replace(/−/g, "-").replace(/,/g, "");
  if (!text) return null;
  if (form === "clock") return readClock(text);
  if (form === "money") {
    const plain = text.replace(/[$£]/g, "").trim();
    const pennies = plain.match(/^(-?\d+)\s*[¢p]$/);
    if (pennies) return Number(pennies[1]);
    const value = Number(plain);
    return Number.isFinite(value) && plain !== "" ? Math.round(value * 100) : null;
  }
  const mixed = text.match(/^(-?\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const part = Number(mixed[2]) / Number(mixed[3]);
    return whole < 0 ? whole - part : whole + part;
  }
  const ratio = text.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/);
  if (ratio) return Number(ratio[2]) === 0 ? null : Number(ratio[1]) / Number(ratio[2]);
  const plain = text.replace(/\s+/g, "");
  // Standard form, as a calculator or a person writes it: 1.5e-5, 1.5x10^-5, 1.5×10^-5.
  const standard = plain.match(/^(-?(?:\d+\.?\d*|\.\d+))(?:e|[x×*]10\^)(-?\d+)$/);
  if (standard) return Number(standard[1]) * 10 ** Number(standard[2]);
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(plain)) return null;
  return Number(plain);
}

function readClock(text: string): number | null {
  const match = text.match(/^(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm|a\.m\.|p\.m\.)?$/);
  if (!match) return null;
  let hours = Number(match[1]);
  const minutes = Number(match[2] ?? 0);
  if (minutes > 59 || hours > 23) return null;
  const half = match[3]?.[0];
  if (half) {
    if (hours < 1 || hours > 12) return null;
    hours = (hours % 12) + (half === "p" ? 12 : 0);
  }
  return hours * 60 + minutes;
}

/* ---------- The worked solution's arithmetic ---------- */

/** A step's arithmetic as a reader sees it: whole-number powers raised ("5²", "10⁻⁶"), the rest as written. */
export function prettyWork(work: string): string {
  return work.replace(/\^([-−]?\d+)(?![\d.])/g, (_, power: string) => superscript(power.replace("−", "-")));
}

/** The functions a worked step may call. Trigonometry takes radians (write `30°` for degrees); the inverses answer in degrees, as a calculator in degree mode does. */
const FUNCTIONS: Record<string, (x: number) => number> = {
  "sin⁻¹": (x) => (Math.asin(x) * 180) / Math.PI,
  "cos⁻¹": (x) => (Math.acos(x) * 180) / Math.PI,
  "tan⁻¹": (x) => (Math.atan(x) * 180) / Math.PI,
  sinh: Math.sinh,
  cosh: Math.cosh,
  tanh: Math.tanh,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  ln: Math.log,
  log: Math.log10,
  exp: Math.exp,
  sqrt: Math.sqrt,
  abs: Math.abs,
  /** Rounding up and down, for "how many whole years": written as ceil( ) and floor( ). */
  ceil: Math.ceil,
  floor: Math.floor,
  erf,
  erfc: (x) => 1 - erf(x),
};

/**
 * The error function, for heat soaking into a solid. Abramowitz and Stegun's
 * formula 7.1.26, good to about one part in ten million, far finer than any
 * answer here is asked to.
 */
export function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const z = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * z);
  const poly = t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  return sign * (1 - poly * Math.exp(-z * z));
}

/** Longest names first, so "sinh" is not read as "sin" then "h". */
const FUNCTION_NAMES = Object.keys(FUNCTIONS).sort((a, b) => b.length - a.length);

/**
 * Evaluates the arithmetic of a worked step: numbers (with thousands
 * separators), + − × ÷ · * / ^, √( ), brackets, a percent sign meaning "out
 * of a hundred", π and e, the functions above, `°` after a number for
 * degrees, and named variables (`x`) when `vars` gives them, so a graph's
 * curve can be written in the same notation as the steps. A number written
 * straight before a name or a bracket multiplies it ("2π", "3x", "2(x + 1)").
 * A tiny recursive-descent parser; no eval.
 */
/** Superscript powers back to "^": "10⁻³" → "10^(-3)", "5²" → "5^(2)"; "sin⁻¹" stays a function name. */
function fromSuperscript(work: string): string {
  const plain: Record<string, string> = Object.fromEntries(Object.entries(SUPERSCRIPT).map(([k, v]) => [v, k]));
  return work.replace(/(?<!sin|cos|tan|sin⁻|cos⁻|tan⁻)⁻?[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (run) => `^(${Array.from(run).map((c) => plain[c]).join("")})`);
}

export function evaluate(work: string, vars: Record<string, number> = {}): number {
  const source = fromSuperscript(work).replace(/,(?=\d{3})/g, "").replace(/−/g, "-").replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
  let at = 0;
  const peek = () => source[at];
  const fail = (): never => {
    throw new Error(`Cannot read "${work}" at ${at}`);
  };
  const startsAtom = () => {
    const c = peek();
    return c !== undefined && (c === "(" || c === "√" || c === "π" || /[a-zA-Z]/.test(c));
  };

  const sum = (): number => {
    let value = product();
    while (peek() === "+" || peek() === "-") value = source[at++] === "+" ? value + product() : value - product();
    return value;
  };
  const product = (): number => {
    let value = power();
    for (;;) {
      if (peek() === "*" || peek() === "/") value = source[at++] === "*" ? value * power() : value / power();
      else if (startsAtom()) value *= power();
      else return value;
    }
  };
  const power = (): number => {
    const base = unary();
    if (peek() !== "^") return base;
    at++;
    return base ** power();
  };
  const unary = (): number => {
    if (peek() === "-") {
      at++;
      return -unary();
    }
    return postfix();
  };
  const postfix = (): number => {
    let value = atom();
    if (peek() === "%") {
      at++;
      value /= 100;
    } else if (peek() === "°") {
      at++;
      value = (value * Math.PI) / 180;
    }
    return value;
  };
  const bracketed = (): number => {
    if (source[at++] !== "(") fail();
    const inner = sum();
    if (source[at++] !== ")") fail();
    return inner;
  };
  const atom = (): number => {
    if (peek() === "(") return bracketed();
    if (peek() === "√") {
      at++;
      return Math.sqrt(atom());
    }
    if (peek() === "π") {
      at++;
      return Math.PI;
    }
    const rest = source.slice(at);
    const fn = FUNCTION_NAMES.find((name) => rest.startsWith(name) && rest[name.length] === "(");
    if (fn) {
      at += fn.length;
      return FUNCTIONS[fn](bracketed());
    }
    const name = rest.match(/^[a-zA-Z_][a-zA-Z_0-9]*/);
    if (name) {
      at += name[0].length;
      if (name[0] in vars) return vars[name[0]];
      if (name[0] === "e") return Math.E;
      return fail();
    }
    // A time of day, "9:30 am", counts as minutes after midnight, so timetable sums can be written as clocks.
    const time = rest.match(/^(\d{1,2}):(\d{2})(am|pm)/);
    if (time) {
      at += time[0].length;
      return (Number(time[1]) % 12) * 60 + Number(time[2]) + (time[3] === "pm" ? 720 : 0);
    }
    const match = rest.match(/^(\d+\.?\d*|\.\d+)/);
    if (!match) return fail();
    at += match[0].length;
    return Number(match[0]);
  };

  const value = sum();
  if (at !== source.length) fail();
  return value;
}
