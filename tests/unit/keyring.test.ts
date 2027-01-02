import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GameManifest } from "@/lib/kit/manifest";
import { bunchBox, CAPS_PER_RING, FRONT, ringPlaces, SINGLE_BOX } from "@/components/keyring/ring-layout";
import { RingMotion, spreadFor } from "@/components/keyring/ring-physics";

async function fresh() {
  vi.resetModules();
  const keyring = await import("@/lib/kit/keyring");
  const achievements = await import("@/lib/kit/achievements");
  return { ...keyring, ...achievements };
}

beforeEach(() => localStorage.clear());

const game = (id: string, tiers: GameManifest["achievements"][number]["tier"][]): GameManifest =>
  ({ id, achievements: tiers.map((tier, i) => ({ id: `a${i}`, title: `A${i}`, hint: "", tier })) }) as unknown as GameManifest;

describe("achievements", () => {
  it("unlocks once, announces once, and returns only what was new", async () => {
    const { unlock, unlockedIds, UNLOCK_EVENT } = await fresh();
    const heard: string[] = [];
    window.addEventListener(UNLOCK_EVENT, (e) => heard.push((e as CustomEvent).detail.id));
    expect(unlock("23mtch", ["first-light", "flawless", "first-light"])).toEqual(["first-light", "flawless"]);
    expect(unlock("23mtch", "first-light")).toEqual([]);
    expect(unlock("23mtch", ["flawless", "summit"])).toEqual(["summit"]);
    expect(heard).toEqual(["first-light", "flawless", "summit"]);
    expect(unlockedIds("23mtch").sort()).toEqual(["first-light", "flawless", "summit"]);
  });

  it("keeps the same id apart in different games", async () => {
    const { unlock, isUnlocked } = await fresh();
    unlock("23mtch", "time-traveller");
    expect(isUnlocked("23mtch", "time-traveller")).toBe(true);
    expect(isUnlocked("lander", "time-traveller")).toBe(false);
  });
});

describe("XP and levels", () => {
  it("prices each level at 40·n XP", async () => {
    const { xpForLevel, levelOf } = await fresh();
    expect([1, 2, 3, 4, 5].map(xpForLevel)).toEqual([0, 40, 120, 240, 400]);
    expect(levelOf(0)).toMatchObject({ level: 1, title: "Home Row", into: 0, span: 40 });
    expect(levelOf(39).level).toBe(1);
    expect(levelOf(40)).toMatchObject({ level: 2, title: "Space Bar", into: 0, span: 80 });
    expect(levelOf(130)).toMatchObject({ level: 3, into: 10, span: 120 });
  });

  it("keeps the last title past the end of the list", async () => {
    const { levelOf, xpForLevel, LEVEL_TITLES } = await fresh();
    expect(levelOf(xpForLevel(20)).title).toBe(LEVEL_TITLES[LEVEL_TITLES.length - 1]);
  });

  it("counts 10, 30 and 80 XP by tier and 5 per finished daily", async () => {
    const { xpOf } = await fresh();
    const games = [game("x", ["common", "rare", "legendary"]), game("y", ["common"])];
    const data = {
      unlocked: { x: { a0: 1, a1: 1, a2: 1 }, y: { a0: 1 }, gone: { a0: 1 } },
      dailies: { "2026-10-06": ["x", "y"], "2026-10-07": ["x"] },
      levelSeen: 1,
      hintsDismissed: [],
    };
    expect(xpOf(data, games)).toBe(10 + 30 + 80 + 10 + 3 * 5);
  });
});

describe("streak", () => {
  const wednesday = new Date(2026, 9, 7, 10);

  it("counts back from today when today is played", async () => {
    const { streakOf } = await fresh();
    const s = streakOf({ "2026-10-07": ["x"], "2026-10-06": ["y"], "2026-10-05": ["x"], "2026-10-03": ["x"] }, wednesday);
    expect(s.current).toBe(3);
  });

  it("stays alive through today until it is over", async () => {
    const { streakOf } = await fresh();
    expect(streakOf({ "2026-10-06": ["x"], "2026-10-05": ["x"] }, wednesday).current).toBe(2);
    expect(streakOf({ "2026-10-05": ["x"] }, wednesday).current).toBe(0);
  });

  it("lays the week out Monday to Sunday", async () => {
    const { streakOf } = await fresh();
    const { week } = streakOf({ "2026-10-05": ["x"], "2026-10-07": ["x"] }, wednesday);
    expect(week.map((d) => d.key)).toEqual(["2026-10-05", "2026-10-06", "2026-10-07", "2026-10-08", "2026-10-09", "2026-10-10", "2026-10-11"]);
    expect(week.map((d) => d.played)).toEqual([true, false, true, false, false, false, false]);
    expect(week.findIndex((d) => d.today)).toBe(2);
    expect(week.filter((d) => d.future).length).toBe(4);
  });

  it("records a daily once per game and day", async () => {
    const { completeDaily, keyringStore } = await fresh();
    expect(completeDaily("escape", wednesday)).toBe(true);
    expect(completeDaily("escape", wednesday)).toBe(false);
    expect(completeDaily("lander", wednesday)).toBe(true);
    expect(keyringStore.get().dailies["2026-10-07"]).toEqual(["escape", "lander"]);
  });
});

describe("holding announcements", () => {
  it("keeps toasts back until the game lets them out", async () => {
    const { unlock, holdAnnouncements, UNLOCK_EVENT } = await fresh();
    const heard: string[] = [];
    window.addEventListener(UNLOCK_EVENT, (e) => heard.push((e as CustomEvent).detail.id));
    const release = holdAnnouncements();
    expect(unlock("lander", "butter")).toEqual(["butter"]);
    expect(heard).toEqual([]);
    release();
    release();
    expect(heard).toEqual(["butter"]);
  });
});

describe("the ring's layout", () => {
  const RADIUS = 186;
  const CAP = 104 * 0.72;

  /** Pairs of resting caps that cover more than half of each other. */
  function heavilyOverlapping(count: number) {
    const motion = new RingMotion(count, RADIUS);
    const boxes = motion.hangers.map((h) => {
      const p = motion.pivot(h, RADIUS);
      return { x: p.x - CAP / 2, y: p.y + h.link, home: h.home };
    });
    let pairs = 0;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const across = CAP - Math.abs(boxes[i].x - boxes[j].x);
        const down = CAP - Math.abs(boxes[i].y - boxes[j].y);
        if (across > CAP / 2 && down > CAP / 2) pairs++;
      }
    }
    return { pairs, spread: Math.max(...boxes.map((b) => b.home)) - Math.min(...boxes.map((b) => b.home)) };
  }

  it("keeps the bunch for a handful of caps", () => {
    expect(spreadFor(3)).toBeCloseTo(0.474);
    expect(spreadFor(10)).toBeCloseTo(0.88);
    expect(spreadFor(20)).toBeCloseTo(1.42);
  });

  it("opens the bunch up as the count grows, up to a limit", () => {
    for (let count = 1; count < 60; count++) expect(spreadFor(count + 1)).toBeGreaterThanOrEqual(spreadFor(count));
    expect(spreadFor(40)).toBeGreaterThan(2);
    expect(spreadFor(500)).toBeLessThan(2.4);
  });

  it("does not pile forty caps on top of each other", () => {
    const { pairs, spread } = heavilyOverlapping(40);
    expect(spread).toBeGreaterThan(4);
    // Of 780 pairs, fewer than one in fifteen may hide more than half of each other.
    expect(pairs).toBeLessThan(52);
  });
});

describe("a full keyring grows more rings", () => {
  it("hangs up to thirty caps on the one ring, in the box it always had", () => {
    const [only, ...more] = ringPlaces(30);
    expect(more).toEqual([]);
    expect(only).toMatchObject({ first: 0, count: 30, cx: FRONT.cx, cy: FRONT.cy, radius: FRONT.radius, depth: 0 });
    expect(bunchBox(ringPlaces(30))).toEqual(SINGLE_BOX);
  });

  it("starts a second ring at the 31st cap and a third at the 61st", () => {
    expect(ringPlaces(31).map((r) => r.count)).toEqual([30, 1]);
    expect(ringPlaces(61).map((r) => r.count)).toEqual([30, 30, 1]);
  });

  it("fills the rings in the order the caps were earned, so a new cap never moves an old one", () => {
    const full = ringPlaces(260);
    expect(full).toHaveLength(9);
    expect(full.map((r) => r.first)).toEqual(full.map((_, i) => i * CAPS_PER_RING));
    expect(full.reduce((sum, r) => sum + r.count, 0)).toBe(260);
    for (let caps = 1; caps < 260; caps++) {
      const before = ringPlaces(caps);
      const after = ringPlaces(caps + 1);
      before.forEach((ring, i) => expect(after[i]).toMatchObject({ first: ring.first, cx: ring.cx, cy: ring.cy, radius: ring.radius }));
    }
  });

  it("keeps the first ring in front and hangs later ones behind it, smaller, right and left in turn", () => {
    const [front, ...behind] = ringPlaces(150);
    expect(front).toMatchObject({ cx: FRONT.cx, radius: FRONT.radius, depth: 0 });
    behind.forEach((ring, i) => {
      expect(ring.depth).toBe(Math.ceil((i + 1) / 2));
      expect(ring.radius).toBeLessThan(FRONT.radius);
      expect(Math.sign(ring.cx - FRONT.cx)).toBe(i % 2 === 0 ? 1 : -1);
    });
    // All of them hang from the same bar: their tops are level.
    for (const ring of behind) expect(ring.cy - ring.radius).toBeCloseTo(front.cy - front.radius);
  });

  it("widens the drawing evenly round the front ring, enough for every ring's caps", () => {
    const rings = ringPlaces(260);
    const box = bunchBox(rings);
    expect(box.x + box.width / 2).toBeCloseTo(FRONT.cx);
    for (const ring of rings) {
      expect(ring.cx - ring.radius).toBeGreaterThan(box.x);
      expect(ring.cx + ring.radius).toBeLessThan(box.x + box.width);
    }
    expect(box.y).toBeLessThan(FRONT.cy - FRONT.radius);
  });

  it("draws only the far rings' caps plainly", () => {
    expect(ringPlaces(260).filter((r) => r.plain).map((r) => r.depth)).toEqual([2, 2, 3, 3, 4, 4]);
  });
});
