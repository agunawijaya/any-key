import { shareString } from "@/lib/kit/daily";
import { flipwireManifest } from "./manifest";

/*
 * The Daily Wiring's share text. Emoji live only here, in a plain-text card
 * pasted into other apps; the page itself never shows them.
 *
 *   Flipwire · Daily Wiring #7
 *   💡💡💡💡💡💡💡💡💡💡 in 9 presses (par 8) · ghost found 👻
 */

export function dailyShare(number: number, presses: number, par: number, ghostFound: boolean, lamps = 10): string {
  const score = `${"💡".repeat(lamps)} in ${presses} ${presses === 1 ? "press" : "presses"} (par ${par})${ghostFound ? " · ghost found 👻" : ""}`;
  return shareString({ title: flipwireManifest.title, label: "Daily Wiring", number, score });
}
