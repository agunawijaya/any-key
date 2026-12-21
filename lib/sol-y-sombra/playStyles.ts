/*
 * Play styles decide how the player acts, not what the rules are: Classic
 * picks a card each time the bull comes and watches it play out; Arena is
 * real time, the risk set by the player's own timing. A free afternoon, a
 * Career event and the Daily are all played in the style the settings
 * name, and each style keeps its own records.
 *
 * A style hands the engine a choice and, in the Arena, a timing quality;
 * the engine's odds take it as a multiplier (1 in Classic), so the same
 * rules serve both.
 */

export type PlayStyleId = "classic" | "arena";

export type PlayStyle = {
  id: PlayStyleId;
  name: string;
  line: string;
  /** How a run of the bull is met: a card, or the player's own timing in real time. */
  input: "cards" | "timing";
};

export const PLAY_STYLES: Record<PlayStyleId, PlayStyle> = {
  classic: { id: "classic", name: "Classic", line: "Choose each pass, raset or dodge from the cards and watch it unfold.", input: "cards" },
  arena: { id: "arena", name: "Arena", line: "Do it yourself: your timing and nerve decide each run of the bull.", input: "timing" },
};

export const PLAY_STYLE_LIST: PlayStyleId[] = ["classic", "arena"];
