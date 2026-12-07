import type { ReactNode } from "react";
import type { ActId, ActProgress, ActSpec } from "@/lib/great-remainder/acts";
import type { Settings } from "@/lib/great-remainder/progress";
import type { MagicianVariant } from "../art/magician/variants";

/*
 * What every act's screens receive. An act registers three components (its
 * Show, its Reveal and its Apprentice track) in `registry.ts`; the act player
 * draws the tabs and hands each part this context.
 */

export type ActPart = "show" | "reveal" | "apprentice";

export type ActContext = {
  act: ActSpec;
  progress: ActProgress;
  settings: Settings;
  dark: boolean;
  magician: MagicianVariant;
  /** False behind the Story tab: stop drawing frames. */
  running: boolean;
  /** The tabs, for the part to put at the top of its playbill. */
  header: ReactNode;
  /** Move to another part of the act. */
  go: (part: ActPart) => void;
  /** The Show reached its reveal: the act's Apprentice track opens. */
  showSeen: () => void;
  /** The Reveal was watched to its end. */
  revealSeen: () => void;
  /** Record a lesson passed. */
  lessonPassed: (lesson: string) => void;
  /** Record a performance; returns true if the act became mastered. */
  performed: (outcome: { correct: boolean; hinted: boolean }) => boolean;
  /** An act may award its own keycaps (Caught You). */
  award: (id: string) => void;
  /** Something the Show learned that its Reveal can use: the player's own number. */
  shared: { number?: number; remainders?: number[]; liar?: number | null };
  share: (memo: ActContext["shared"]) => void;
};

export type ActScreens = Record<ActPart, (props: { ctx: ActContext }) => ReactNode>;

export type ActRegistry = Partial<Record<ActId, ActScreens>>;
