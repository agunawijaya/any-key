/*
 * The one rule for starting a round over: if it would throw away progress,
 * ask first. The shell owns the question; a pause-menu item marked
 * `startsOver` and a game key that calls `askToStartOver` both come here, so
 * the two can never drift apart. Kept free of React so it can be tested alone.
 */

/** The parts of a reported play screen the rule reads. */
export type StartOverScreen = {
  paused?: boolean;
  losesProgress?: boolean;
  roundName?: string;
  onPause?: () => void;
  onResume?: () => void;
};

export type StartOverQuestion = {
  title: string;
  /** Starts the round over once the player agrees. */
  run: () => void;
  /** The round was running when the key was pressed, so keeping it means resuming it rather than the pause menu. */
  resumeOnKeep: boolean;
  onResume?: () => void;
};

export const startOverTitle = (roundName = "this round") => `Start ${roundName} again?`;

/**
 * Runs `action` at once when nothing would be lost and returns null. Otherwise
 * pauses the round and returns the question for the shell to show.
 */
export function requestStartOver(screen: StartOverScreen | null, action: () => void, question?: string): StartOverQuestion | null {
  if (!screen?.losesProgress) {
    action();
    return null;
  }
  const wasRunning = !screen.paused;
  if (wasRunning) screen.onPause?.();
  return {
    title: question ?? startOverTitle(screen.roundName),
    run: action,
    resumeOnKeep: wasRunning,
    onResume: screen.onResume,
  };
}

/** A pause-menu item: one marked `startsOver` goes through the rule, any other runs as it always did. */
export function choosePauseItem(
  screen: StartOverScreen | null,
  item: { onSelect: () => void; startsOver?: true; question?: string },
): StartOverQuestion | null {
  if (item.startsOver) return requestStartOver(screen, item.onSelect, item.question);
  item.onSelect();
  return null;
}

/**
 * The player's answer; Esc and a click outside count as "keep". Keeping the
 * round leaves it as it was before the ask: running if a key asked mid-play,
 * on the pause menu if the menu asked.
 * Starting over unpauses first, so a game whose restart leaves its pause flag
 * alone doesn't open the new round paused.
 */
export function answerStartOver(question: StartOverQuestion, answer: "start-over" | "keep") {
  if (answer === "keep") {
    if (question.resumeOnKeep) question.onResume?.();
    return;
  }
  if (question.resumeOnKeep) question.onResume?.();
  question.run();
}
