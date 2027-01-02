import { describe, expect, it } from "vitest";
import { nextKeyAction, restartAction } from "@/lib/lander/keys";

describe("restartAction", () => {
  it("asks first while a started flight is still going, from R or from the pause menu", () => {
    expect(restartAction({ flown: true, ended: false })).toBe("ask");
  });

  it("restarts at once before the first move and after the end", () => {
    expect(restartAction({ flown: false, ended: false })).toBe("restart");
    expect(restartAction({ flown: true, ended: true })).toBe("restart");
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
