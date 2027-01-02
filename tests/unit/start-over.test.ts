import { describe, expect, it, vi } from "vitest";
import { answerStartOver, choosePauseItem, requestStartOver, startOverTitle, type StartOverScreen } from "@/lib/kit/start-over";

/* The shell's start-over rule, driven the way GameShell drives it: a pause item or a game key asks, the player answers. */

function round(state: { paused: boolean; losesProgress: boolean; roundName?: string }) {
  const screen: StartOverScreen & { paused: boolean } = {
    ...state,
    onPause: vi.fn(() => (screen.paused = true)),
    onResume: vi.fn(() => (screen.paused = false)),
  };
  return screen;
}

describe("a pause item that starts over", () => {
  it("runs at once when nothing would be lost", () => {
    const screen = round({ paused: true, losesProgress: false });
    const restart = vi.fn();
    expect(choosePauseItem(screen, { onSelect: restart, startsOver: true })).toBeNull();
    expect(restart).toHaveBeenCalledOnce();
  });

  it("asks first mid-round, in the round's own words", () => {
    const screen = round({ paused: true, losesProgress: true, roundName: "this match" });
    const restart = vi.fn();
    const question = choosePauseItem(screen, { onSelect: restart, startsOver: true });
    expect(question?.title).toBe("Start this match again?");
    expect(restart).not.toHaveBeenCalled();
  });

  it("uses the item's own question when it has one", () => {
    const screen = round({ paused: true, losesProgress: true });
    expect(choosePauseItem(screen, { onSelect: () => {}, startsOver: true, question: "Start a new series?" })?.title).toBe("Start a new series?");
  });

  it("starts over on confirm", () => {
    const screen = round({ paused: true, losesProgress: true });
    const restart = vi.fn();
    answerStartOver(choosePauseItem(screen, { onSelect: restart, startsOver: true })!, "start-over");
    expect(restart).toHaveBeenCalledOnce();
  });

  it("goes back to the pause menu on keep playing (and on Esc or a click outside, which answer the same)", () => {
    const screen = round({ paused: true, losesProgress: true });
    const restart = vi.fn();
    answerStartOver(choosePauseItem(screen, { onSelect: restart, startsOver: true })!, "keep");
    expect(restart).not.toHaveBeenCalled();
    expect(screen.onResume).not.toHaveBeenCalled();
    expect(screen.paused).toBe(true);
  });

  it("leaves an item without the flag alone, progress or not", () => {
    const screen = round({ paused: true, losesProgress: true });
    const other = vi.fn();
    expect(choosePauseItem(screen, { onSelect: other })).toBeNull();
    expect(other).toHaveBeenCalledOnce();
  });

  it("falls back to a plain round name", () => {
    expect(startOverTitle()).toBe("Start this round again?");
  });
});

describe("a game key that starts over", () => {
  it("runs at once when nothing would be lost, without pausing", () => {
    const screen = round({ paused: false, losesProgress: false });
    const restart = vi.fn();
    expect(requestStartOver(screen, restart)).toBeNull();
    expect(restart).toHaveBeenCalledOnce();
    expect(screen.onPause).not.toHaveBeenCalled();
  });

  it("runs at once with no round on screen", () => {
    const restart = vi.fn();
    expect(requestStartOver(null, restart)).toBeNull();
    expect(restart).toHaveBeenCalledOnce();
  });

  it("pauses the round and asks mid-round", () => {
    const screen = round({ paused: false, losesProgress: true });
    const restart = vi.fn();
    const question = requestStartOver(screen, restart);
    expect(question).not.toBeNull();
    expect(screen.paused).toBe(true);
    expect(restart).not.toHaveBeenCalled();
  });

  it("resumes the round on keep playing", () => {
    const screen = round({ paused: false, losesProgress: true });
    const restart = vi.fn();
    answerStartOver(requestStartOver(screen, restart)!, "keep");
    expect(screen.paused).toBe(false);
    expect(restart).not.toHaveBeenCalled();
  });

  it("unpauses, then starts over, on confirm", () => {
    const screen = round({ paused: false, losesProgress: true });
    const order: string[] = [];
    screen.onResume = () => order.push("resume");
    answerStartOver(requestStartOver(screen, () => order.push("restart"))!, "start-over");
    expect(order).toEqual(["resume", "restart"]);
  });

  it("pressed on the pause menu, behaves exactly like the item", () => {
    const screen = round({ paused: true, losesProgress: true });
    const restart = vi.fn();
    const question = requestStartOver(screen, restart)!;
    expect(screen.onPause).not.toHaveBeenCalled();
    answerStartOver(question, "keep");
    expect(screen.paused).toBe(true);
    expect(screen.onResume).not.toHaveBeenCalled();
  });
});
