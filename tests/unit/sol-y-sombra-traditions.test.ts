import { describe, expect, it } from "vitest";
import { afterEvent, goalMet, newCareer, openTier, reputationOf, type Outcome } from "@/lib/sol-y-sombra/career";
import { Contest } from "@/lib/sol-y-sombra/contest";
import { Course } from "@/lib/sol-y-sombra/course";
import { dailyFor, dailyLine, dailyShare } from "@/lib/sol-y-sombra/daily";
import { PLAZA } from "@/lib/sol-y-sombra/plaza";
import { Raset } from "@/lib/sol-y-sombra/rig/camargue";
import { Ring } from "@/lib/sol-y-sombra/rig/ring";
import { eventById, SEASON, TIER_REPUTATION } from "@/lib/sol-y-sombra/season";

/*
 * The Course Camarguaise and the Recortes, the Career and the Daily: the
 * engines roll what their cards show, the season's bookkeeping adds up, and
 * the rig's new moments keep to the barrier rule.
 */

describe("Sol y Sombra's Course Camarguaise", () => {
  it("takes the attributes in order, the rosette first, and pays each one's prize", () => {
    const c = new Course("order", { bull: { name: "Test", quality: 3, tells: ["tires-early", "fixes-on-cape"] }, tourneur: 1 });
    const kinds: string[] = [];
    while (c.phase === "raset") {
      const r = c.raset("called");
      if (r.outcome !== "missed" && r.prize > 0) kinds.push(r.target);
    }
    const order = ["cocarde", "gland", "gland", "ficelle", "ficelle"];
    expect(kinds).toEqual(order.slice(0, kinds.length));
    expect(c.points).toBe(c.history.reduce((sum, r) => sum + r.prize, 0));
  });

  it("raises every prize still on the horns after a raset that takes nothing", () => {
    for (let i = 0; i < 40; i++) {
      const c = new Course(`sponsors/${i}`);
      const before = c.attributes.map((a) => a.prize);
      const r = c.raset("long");
      if (r.prize > 0) continue;
      expect(c.attributes.map((a) => a.prize)).toEqual(before.map((p) => p + 2));
      return;
    }
    throw new Error("no missed raset in 40 tries");
  });

  it("rolls the snatch and the catch at the odds the cards show", () => {
    const n = 6000;
    let snatched = 0;
    let caught = 0;
    let shownSnatch = 0;
    let shownCaught = 0;
    for (let i = 0; i < n; i++) {
      const c = new Course(`odds/${i}`, { bull: { name: "Test", quality: 2, tells: ["hooks-left", "keeps-strength"], extra: "barrier-hunter" }, tourneur: 3 });
      const odds = c.rasetOdds("tight");
      shownSnatch += odds.snatch;
      shownCaught += odds.caught;
      const r = c.raset("tight");
      if (r.prize > 0) snatched++;
      if (r.outcome === "caught") caught++;
    }
    expect(Math.abs(snatched / n - shownSnatch / n)).toBeLessThan(0.025);
    expect(Math.abs(caught / n - shownCaught / n)).toBeLessThan(0.02);
  });

  it("is caught only when the bull follows him to the boards, and the bull goes over them once a course at most", () => {
    for (let i = 0; i < 300; i++) {
      const c = new Course(`boards/${i}`, { bull: { name: "Test", quality: 1, tells: ["keeps-strength", "hooks-right"], extra: "barrier-hunter" } });
      while (c.phase === "raset") c.raset("tight");
      for (const r of c.history) {
        if (r.outcome === "caught") expect(r.coup && !r.leap).toBe(true);
        if (r.leap) expect(r.coup).toBe(true);
      }
      expect(c.history.filter((r) => r.leap).length).toBeLessThanOrEqual(1);
    }
  });
});

describe("Sol y Sombra's Recortes", () => {
  it("scores clean moves out of ten, close ones higher, a caught one nothing, and a repeat less", () => {
    const c = new Contest("jury", { bull: { name: "Test", quality: 3, tells: ["tires-early", "fixes-on-cape"] }, moves: 5 });
    const fresh = c.moveScore("leap");
    expect(fresh.close).toBeGreaterThan(fresh.clean);
    const r = c.makeMove("leap");
    if (r.outcome === "caught") expect(r.score).toBe(0);
    else expect(r.score).toBeLessThanOrEqual(10);
    expect(c.moveScore("leap").clean).toBeLessThan(fresh.clean);
  });

  it("makes every vault after the first riskier", () => {
    const c = new Contest("vaults", { bull: { name: "Test", quality: 3, tells: ["tires-early", "fixes-on-cape"] }, moves: 5 });
    const first = c.moveOdds("vault").caught;
    c.makeMove("vault");
    if (c.phase === "move" && c.catches === 0) expect(c.moveOdds("vault").caught).toBeGreaterThan(first * 1.2);
  });

  it("ends after its charges, or after a second catch", () => {
    for (let i = 0; i < 100; i++) {
      const c = new Contest(`end/${i}`, { moves: 4 });
      while (c.phase === "move") c.makeMove("vault");
      expect(c.ending === "done" ? c.moves === 4 : c.catches === 2).toBe(true);
    }
  });
});

describe("Sol y Sombra's Career", () => {
  const outcome = (o: Partial<Outcome>): Outcome => ({ tradition: "course-camarguaise", tier: 2, total: 16, hurt: false, measure: 40, attributes: 3, ...o });

  it("meets goals of every kind as they are written", () => {
    const course = eventById("patron-course")!;
    expect(goalMet(course.goals["course-camarguaise"]!, outcome({ attributes: 3 }), [])).toBe(true);
    expect(goalMet(course.goals["course-camarguaise"]!, outcome({ attributes: 2 }), [])).toBe(false);
    const corrida = eventById("provincial-corrida")!;
    expect(goalMet(corrida.goals.corrida!, outcome({ tradition: "corrida", tier: 2, hurt: true }), [])).toBe(false);
    const final = eventById("recortes-final")!;
    const goal = final.goals.recortes!;
    expect(goalMet(goal, outcome({ tradition: "recortes", measure: 40, clean: ["leap", "leap"] }), [])).toBe(false);
    expect(goalMet(goal, outcome({ tradition: "recortes", measure: 40, clean: ["leap", "vault"] }), [])).toBe(true);
    const contest = eventById("recortes-contest")!;
    expect(goalMet(contest.goals.recortes!, outcome({ tradition: "recortes", measure: 31 }), [{ result: 30 }, { result: 29.5 }])).toBe(true);
    expect(goalMet(contest.goals.recortes!, outcome({ tradition: "recortes", measure: 31 }), [{ result: 32 }, { result: 29.5 }])).toBe(false);
  });

  it("counts each event's best reputation once, opens the tiers, brings better crews and keeps a poster", () => {
    let career = newCareer();
    expect(openTier(career)).toBe(1);
    for (const event of SEASON.filter((e) => e.tier === 1)) {
      const tradition = event.traditions[0];
      const done = afterEvent(career, event, outcome({ tradition, attributes: 5, measure: 60, tier: 3, clean: ["leap", "vault"] }), "classic", [], "2026-12-20");
      career = done.career;
    }
    expect(reputationOf(career)).toBeGreaterThanOrEqual(TIER_REPUTATION[2]);
    expect(openTier(career)).toBeGreaterThanOrEqual(2);
    expect(Object.keys(career.posters)).toHaveLength(4);
    // Playing an event again with a worse result changes nothing.
    const again = afterEvent(career, SEASON[0], outcome({ tradition: "recortes", measure: 1, tier: 0, clean: [] }), "arena", [], "2026-12-21");
    expect(reputationOf(again.career)).toBe(reputationOf(career));
    expect(again.report.met).toBe(false);
    // Better crews came with the name, and the chosen crew is the best that will now work with you.
    expect(career.crew.tourneur).not.toBe("tou-titou");
  });
});

describe("Sol y Sombra's Daily", () => {
  it("turns the tradition day by day, the same for everyone, and shares one line", () => {
    const days = [0, 1, 2, 3].map((d) => dailyFor(new Date(2026, 11, 20 + d)));
    expect(days.map((d) => d.number)).toEqual([1, 2, 3, 4]);
    expect(days.map((d) => d.tradition)).toEqual(["course-camarguaise", "recortes", "corrida", "course-camarguaise"]);
    expect(dailyFor(new Date(2026, 11, 21, 23, 0)).bull).toEqual(days[1].bull);
    const line = dailyLine({ tradition: "recortes", tier: 2, total: 23, hurt: false, measure: 41, clean: ["vault", "leap", "vault"] }, { vaults: 2, leaps: 1 });
    expect(line).toBe("Recortes · 2 vaults · crowd 92 · a standing ovation");
    expect(dailyShare(5, line)).toBe("Sol y Sombra · Daily #5\nRecortes · 2 vaults · crowd 92 · a standing ovation");
  });
});

describe("Sol y Sombra's rig in the new traditions", () => {
  it("a raset after jogging out to the line is run upright, and the vault clears the cap", () => {
    const ring = new Ring({ seed: "test/raset", tradition: "course-camarguaise", crew: true, opening: "paseo", program: [{ kind: "paseo" }, { kind: "bull-enters" }, { kind: "raset" }, { kind: "wait", seconds: 2 }], loop: false, cloth: false });
    let raset: Raset | null = null;
    let lowest = Infinity;
    for (let t = 0; t < 60 * 240; t++) {
      ring.step();
      if (ring.matador.act instanceof Raset) raset = ring.matador.act;
      if (raset && ring.matador.act === raset && ring.time > raset.run.start + 0.4 && ring.time < raset.vault.start) lowest = Math.min(lowest, ring.skeleton.pelvis.y);
      if (raset && ring.time > raset.vault.land + 1) break;
    }
    expect(raset).not.toBeNull();
    expect(lowest).toBeGreaterThan(0.55);
  }, 30_000);

  it("the bull's leap goes over the cap, along the passage and back in through the door, and nothing slides", () => {
    const ring = new Ring({ seed: "test/leap", tradition: "course-camarguaise", crew: true, program: [{ kind: "wait", seconds: 0.8 }, { kind: "raset", leap: true }, { kind: "wait", seconds: 3 }], loop: false, cloth: false });
    let lowest = Infinity;
    let leapt = false;
    let end = Infinity;
    for (let t = 0; t < 80 * 240 && ring.time < end; t++) {
      ring.step();
      const leap = ring.leaping;
      if (!leap) continue;
      leapt = true;
      end = leap.until + 1;
      if (ring.time < leap.foreOver - 1 || ring.time > leap.hindOver + 0.8) continue;
      const p = ring.bullPose;
      const parts = [p.withers, p.belly, p.brisket, p.tailhead, p.muzzle, ...Object.values(p.legs).flatMap((l) => [l.hoof, l.knee, l.fetlock])];
      for (const q of parts) if (Math.abs(Math.hypot(q.x, q.z) - PLAZA.ring) < 0.12) lowest = Math.min(lowest, q.y - PLAZA.barrierHeight);
    }
    expect(leapt).toBe(true);
    expect(lowest).toBeGreaterThan(0);
    expect(Math.hypot(ring.bull.front.x, ring.bull.front.z)).toBeLessThan(PLAZA.ring - 2);
    expect(ring.slidTicks).toBe(0);
  }, 30_000);
});
