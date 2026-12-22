import type { AnswerForm } from "./types";

/*
 * Numbers as the book prints them and as a player types them: thousands
 * separators, money with two places, times of day, simple fractions, and the
 * arithmetic of the worked solution ("12 × 4 ÷ 3"), which the checker
 * evaluates itself rather than trusting the step's own value.
 */

/** Rounds away float dust: 0.1 + 0.2 prints as 0.3. */
export const clean = (n: number, places = 9) => Number(n.toFixed(places));

/** "1,200", "3.5", "−4": a proper minus sign for negatives. */
export function shown(n: number, places?: number): string {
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

/** A step's arithmetic as a reader sees it: powers raised ("5²"), the rest as written. */
export function prettyWork(work: string): string {
  return work.replace(/\^2(?!\d)/g, "²").replace(/\^3(?!\d)/g, "³");
}

/**
 * Evaluates the arithmetic of a worked step: numbers (with thousands
 * separators), + − × ÷ * / ^, √( ), brackets, a percent sign meaning "out of
 * a hundred". A tiny recursive-descent parser; no eval.
 */
export function evaluate(work: string): number {
  const source = work.replace(/²/g, "^2").replace(/³/g, "^3").replace(/,(?=\d{3})/g, "").replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
  let at = 0;
  const peek = () => source[at];
  const fail = (): never => {
    throw new Error(`Cannot read "${work}" at ${at}`);
  };

  const sum = (): number => {
    let value = product();
    while (peek() === "+" || peek() === "-") value = source[at++] === "+" ? value + product() : value - product();
    return value;
  };
  const product = (): number => {
    let value = power();
    while (peek() === "*" || peek() === "/") value = source[at++] === "*" ? value * power() : value / power();
    return value;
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
    }
    return value;
  };
  const atom = (): number => {
    if (peek() === "(") {
      at++;
      const inner = sum();
      if (source[at++] !== ")") fail();
      return inner;
    }
    if (peek() === "√") {
      at++;
      return Math.sqrt(atom());
    }
    // A time of day, "9:30 am", counts as minutes after midnight, so timetable sums can be written as clocks.
    const time = source.slice(at).match(/^(\d{1,2}):(\d{2})(am|pm)/);
    if (time) {
      at += time[0].length;
      return (Number(time[1]) % 12) * 60 + Number(time[2]) + (time[3] === "pm" ? 720 : 0);
    }
    const match = source.slice(at).match(/^(\d+\.?\d*|\.\d+)/);
    if (!match) return fail();
    at += match[0].length;
    return Number(match[0]);
  };

  const value = sum();
  if (at !== source.length) fail();
  return value;
}
