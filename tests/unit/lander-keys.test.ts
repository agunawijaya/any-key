import { describe, expect, it } from "vitest";
import { nextKeyAction, restartKeyAction } from "@/lib/lander/keys";

describe("restartKeyAction", () => {
  it("asks first while a started flight is still going", () => {
    expect(restartKeyAction({ flown: true, ended: false, menuOpen: false })).toBe("ask");
  });

  it("restarts at once before the first move, after the end, and from the pause menu", () => {
    expect(restartKeyAction({ flown: false, ended: false, menuOpen: false })).toBe("restart");
    expect(restartKeyAction({ flown: true, ended: true, menuOpen: false })).toBe("restart");
    expect(restartKeyAction({ flown: true, ended: false, menuOpen: true })).toBe("restart");
  });
});

describe("nextKeyAction", () => {
  it("goes on only after a clear, and only if a later mission exists", () => {
    expect(nextKeyAction({ isMission: true, cleared: true, hasNext: true })).toBe("next");
    expect(nextKeyAction({ isMission: true, cleared: true, hasNext: false })).toBe("none");
  });

  it("retries the same mission after a miss, never opening the next one", () => {
    expect(nextKeyAction({ isMission: true, cleared: false, hasNext: true })).toBe("retry");
  });

  it("does nothing on a flight that is not a mission", () => {
    expect(nextKeyAction({ isMission: false, cleared: true, hasNext: true })).toBe("none");
  });
});
