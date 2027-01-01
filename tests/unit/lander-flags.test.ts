import { describe, expect, it } from "vitest";
import { contrast } from "@/lib/kit/color";
import { emblemInk, FLAG_PATTERNS, flagSvg, randomFlag, type FlagDesign } from "@/lib/lander/flags";

const design = (pattern: FlagDesign["pattern"], colors: FlagDesign["colors"] = ["#d7263d", "#3a5bff", "#ffd23d"]): FlagDesign => ({ shape: "rect", pattern, colors, emblem: "star" });

describe("halves and sides", () => {
  it("are offered in the designer", () => {
    const ids = FLAG_PATTERNS.map((p) => p.id);
    expect(ids).toContain("halves");
    expect(ids).toContain("sides");
  });

  it("split the flag exactly in half, top and bottom", () => {
    const svg = flagSvg(design("halves"));
    expect(svg).toContain('<rect width="90" height="30" fill="#d7263d"/><rect y="30" width="90" height="30" fill="#3a5bff"/>');
    expect(svg).not.toContain("#ffd23d");
  });

  it("split the flag exactly in half, left and right", () => {
    const svg = flagSvg(design("sides"));
    expect(svg).toContain('<rect width="45" height="60" fill="#d7263d"/><rect x="45" width="45" height="60" fill="#3a5bff"/>');
    expect(svg).not.toContain("#ffd23d");
  });

  it("pick an emblem ink that reads on the worse of the two colours", () => {
    for (const pattern of ["halves", "sides"] as const) {
      const colors: FlagDesign["colors"] = ["#ffffff", "#16131f", "#ffd23d"];
      const ink = emblemInk(design(pattern, colors));
      const worst = Math.min(contrast(colors[0], ink), contrast(colors[1], ink));
      const other = ink === "#ffffff" ? "#16131f" : "#ffffff";
      expect(worst).toBeGreaterThanOrEqual(Math.min(contrast(colors[0], other), contrast(colors[1], other)));
    }
    expect(emblemInk(design("halves", ["#ffffff", "#ffd23d", "#16131f"]))).toBe("#16131f");
    expect(emblemInk(design("sides", ["#16131f", "#3a5bff", "#ffffff"]))).toBe("#ffffff");
  });

  it("can come out of the random flag", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 400; i++) seen.add(randomFlag([], Math.random).pattern);
    expect(seen.has("halves")).toBe(true);
    expect(seen.has("sides")).toBe(true);
  });
});
