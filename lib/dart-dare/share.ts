import { shareString } from "@/lib/kit/daily";
import type { MatchState } from "./match";
import type { Points } from "./odds";
import { STYLE_NAMES, THROW_STYLES } from "./odds";

/*
 * The Daily Dare's share text. Emoji live only here, in the text pasted into
 * other apps; the page draws its own pictures.
 */

const GLYPHS: Record<Points, string> = {
  40: "\u{1F3AF}",
  30: "\u{1F534}",
  20: "\u{1F7E0}",
  10: "\u{1F7E1}",
  0: "\u{26AA}",
};

/** One glyph per dart, in order. */
export const dartGlyphs = (points: readonly Points[]) => points.map((p) => GLYPHS[p]).join("");

/** The human's darts in a daily: the seat that is not a rival. */
const humanSeat = (state: MatchState) => state.config.seats.findIndex((s) => s.kind === "human");

export function dailyShare(state: MatchState, number: number): string {
  const me = humanSeat(state);
  const darts = state.log.filter((e) => e.seat === me);
  const score = state.scores[me];
  const won = state.winners?.includes(me) ?? false;
  const result = won ? `${score} in ${darts.length} throws` : `${score} after ${darts.length} throws`;
  const styles = THROW_STYLES.map((s) => `${STYLE_NAMES[s]} ${darts.filter((d) => d.style === s).length}`).join(" · ");
  const rivals = state.config.seats
    .map((seat, i) => ({ seat, i }))
    .filter(({ seat }) => seat.kind === "cpu")
    .map(({ seat, i }) => {
      const gap = score - state.scores[i];
      return gap > 0 ? `beat ${seat.name} by ${gap}` : gap < 0 ? `${seat.name} by ${-gap}` : `level with ${seat.name}`;
    })
    .join(" · ");
  return [shareString({ title: "Dart Dare", label: "Daily", number }), `${dartGlyphs(darts.map((d) => d.points))}  ${result}`, `${styles} · ${rivals}`].join("\n");
}
