import { expect, type Page } from "@playwright/test";
import { quietKeyring } from "./helpers";

/* Mugwump & Co.'s test helpers, shared by its end-to-end tests and the screenshots. */

export const ROUTE = "/mugwump-co";
export const SAVE_KEY = "anykey.mugwump-co.save";

/** A Keyring that has already shown this game's first-visit hint, so the bar stays tidy. */
const keyring = quietKeyring["anykey.keyring.save"];
export const quiet = {
  "anykey.keyring.save": { ...keyring, data: { ...keyring.data, hintsDismissed: [...keyring.data.hintsDismissed, "mugwump-co"] } },
};

/** Storage for a player with these settings; brisk animations unless given. */
export const withSettings = (settings: Record<string, unknown> = {}) => ({
  ...quiet,
  [SAVE_KEY]: { version: 1, data: { settings: { world: "field-guide", assist: "on", size: 10, shy: false, coordinates: true, speed: "brisk", ...settings } } },
});

export const results = (page: Page) => page.getByRole("dialog", { name: "Results" });

/** The hunting ground: clicks on it use the tool. */
export const map = (page: Page) => page.getByRole("application");

/** What the screen reader was last told. */
export const status = async (page: Page) => (await page.locator("#mc-status").textContent()) ?? "";

/** The centre of a square on screen, from the page layout the Field Guide uses (map on the left, notes on the right). */
export async function squarePoint(page: Page, x: number, y: number, size = 10) {
  const box = (await page.locator("main canvas").first().boundingBox())!;
  const side = Math.min(box.height * 0.8, (box.width / 1.69) * 0.86);
  const total = side * 1.07 + side * 0.62;
  const mapX = (box.width - total) / 2;
  const mapY = (box.height - side) / 2 + box.height * 0.012;
  const cell = side / size;
  return { x: box.x + mapX + (x + 0.5) * cell, y: box.y + mapY + (size - y - 0.5) * cell };
}

/** Starts a hunt from the game menu by mouse. */
export async function startHunt(page: Page, creature: "mugwump" | "hurkle" | "snark" | "muffle" | "rootle") {
  await page.getByRole("button", { name: /Go hunting/ }).click();
  await page.getByRole("button", { name: creature === "mugwump" ? /4 mugwumps/i : new RegExp(`1 ${creature}`, "i") }).click();
  await expect(map(page)).toBeVisible();
}

/** Waits until a find's journal page has closed (pressing Space to close it) and the map takes the tool again. */
export async function settle(page: Page) {
  for (let i = 0; i < 40; i++) {
    const phase = await map(page).getAttribute("data-phase");
    if (phase === "over") return;
    if (phase === "sketch") await page.keyboard.press("Space");
    else {
      await page.waitForTimeout(700);
      if ((await map(page).getAttribute("data-phase")) === "hunt") return;
    }
    await page.waitForTimeout(150);
  }
}

type Use = (x: number, y: number) => Promise<void>;

/** Uses the tool by clicking the square. */
export const byMouse = (page: Page): Use => async (x, y) => {
  const p = await squarePoint(page, x, y);
  await page.mouse.click(p.x, p.y);
};

/** Uses the tool by typing the square's two numbers and Enter. */
export const byKeys = (page: Page): Use => async (x, y) => {
  await page.keyboard.press(String(x));
  await page.keyboard.press(String(y));
  await page.keyboard.press("Enter");
};

/** Finds the hurkle by halving the ground each time, reading the directions the screen reader hears. */
export async function findHurkle(page: Page, tryAt: Use) {
  const lo = { x: 0, y: 0 };
  const hi = { x: 9, y: 9 };
  for (let k = 0; k < 5; k++) {
    const x = Math.floor((lo.x + hi.x) / 2);
    const y = Math.floor((lo.y + hi.y) / 2);
    const before = await status(page);
    await tryAt(x, y);
    await expect.poll(() => status(page)).not.toBe(before);
    const said = await status(page);
    if (/found!/.test(said)) return k + 1;
    if (/north/.test(said)) lo.y = y + 1;
    else if (/south/.test(said)) hi.y = y - 1;
    else lo.y = hi.y = y;
    if (/east/.test(said)) lo.x = x + 1;
    else if (/west/.test(said)) hi.x = x - 1;
    else lo.x = hi.x = x;
    await settle(page);
  }
  return 6;
}

/** Finds all four mugwumps, keeping each one's possible squares from the distances read out. */
export async function findMugwumps(page: Page, tryAt: Use) {
  const squares = Array.from({ length: 100 }, (_, i) => ({ x: i % 10, y: Math.floor(i / 10) }));
  const left = [0, 1, 2, 3].map(() => squares.slice());
  let probe = { x: 4, y: 4 };
  for (let k = 0; k < 10; k++) {
    const before = await status(page);
    await tryAt(probe.x, probe.y);
    await expect.poll(() => status(page)).not.toBe(before);
    const said = await status(page);
    for (let i = 0; i < 4; i++) {
      const distance = new RegExp(`Mugwump ${i + 1}: ([0-9.]+) away`).exec(said);
      const at = probe;
      if (distance) left[i] = left[i].filter((c) => Math.round(Math.hypot(c.x - at.x, c.y - at.y) * 10) / 10 === Number(distance[1]));
      else if (new RegExp(`Mugwump ${i + 1}: found`).test(said)) left[i] = [];
    }
    if (/All found|No tries/.test(said)) return k + 1;
    await settle(page);
    const next = left.filter((c) => c.length).sort((a, b) => a.length - b.length)[0];
    probe = next[0];
  }
  return 11;
}

/* ---------- The newcomers, found by reading the screen reader's words ---------- */

type Square = { x: number; y: number };
const SQUARES: Square[] = Array.from({ length: 100 }, (_, i) => ({ x: i % 10, y: Math.floor(i / 10) }));
const d2 = (a: Square, b: Square) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

/** The probe that leaves the fewest squares in the worst case, among `probes`, given what each would say. */
function splitBest<P>(probes: P[], left: Square[], say: (probe: P, at: Square) => string, on: (probe: P) => Square): P {
  let best = probes[0];
  let worst = Infinity;
  for (const probe of probes) {
    const groups = new Map<string, number>();
    for (const at of left) {
      const key = on(probe).x === at.x && on(probe).y === at.y ? "found" : say(probe, at);
      groups.set(key, (groups.get(key) ?? 0) + 1);
    }
    const most = Math.max(...[...groups.entries()].filter(([k]) => k !== "found").map(([, n]) => n), 0);
    if (most < worst) {
      worst = most;
      best = probe;
    }
  }
  return best;
}

/**
 * Waits for the status to change after a use. If an effect was still
 * playing, the first press only skipped it (the second-press rule), so the
 * use is made once more.
 */
async function readAfter(page: Page, before: string, again: () => Promise<void>) {
  try {
    await expect.poll(() => status(page), { timeout: 2500 }).not.toBe(before);
  } catch {
    await again();
    await expect.poll(() => status(page)).not.toBe(before);
  }
  return status(page);
}

/** Sets the lantern's ring with [ and ], reading its size off the map. */
async function setRing(page: Page, reach: number) {
  for (let k = 0; k < 20; k++) {
    const now = Number(await map(page).getAttribute("data-ring"));
    if (now === reach) return;
    await page.keyboard.press(now < reach ? "]" : "[");
  }
}

/** Finds the snark by keyboard: a square typed, a ring set, Enter. */
export async function findSnark(page: Page) {
  let left = SQUARES.slice();
  const lanterns = SQUARES.flatMap((at) => Array.from({ length: 13 }, (_, r) => ({ at, reach: r + 1 })));
  for (let k = 0; k < 20; k++) {
    const probe = left.length === 1 ? { at: left[0], reach: 0 } : splitBest(lanterns, left, (p, at) => (d2(p.at, at) < p.reach ** 2 ? "inside" : d2(p.at, at) > p.reach ** 2 ? "outside" : "on"), (p) => (p.reach === 0 ? p.at : { x: -9, y: -9 }));
    const before = await status(page);
    await page.keyboard.press(String(probe.at.x));
    await page.keyboard.press(String(probe.at.y));
    await setRing(page, probe.reach);
    await page.keyboard.press("Enter");
    const said = await readAfter(page, before, () => page.keyboard.press("Enter"));
    if (/found!/.test(said)) return k + 1;
    const answer = /inside/.test(said) ? "inside" : /outside/.test(said) ? "outside" : "on";
    left = left.filter((at) => !(probe.reach === 0 && at.x === probe.at.x && at.y === probe.at.y) && (d2(probe.at, at) < probe.reach ** 2 ? "inside" : d2(probe.at, at) > probe.reach ** 2 ? "outside" : "on") === answer);
    await settle(page);
  }
  return 99;
}

/** Finds the muffle: each reading compares with the last stop (camp, at first). */
export async function findMuffle(page: Page, tryAt: Use) {
  let left = SQUARES.slice();
  let last: Square = { x: 0, y: 0 };
  const warmth = (here: Square, before: Square, at: Square) => (d2(here, at) < d2(before, at) ? "warmer" : d2(here, at) > d2(before, at) ? "colder" : "same");
  for (let k = 0; k < 12; k++) {
    const probe = left.length === 1 ? left[0] : splitBest(SQUARES, left, (p, at) => warmth(p, last, at), (p) => p);
    const before = await status(page);
    await tryAt(probe.x, probe.y);
    const said = await readAfter(page, before, () => tryAt(probe.x, probe.y));
    if (/found!/.test(said)) return k + 1;
    const answer = /warmer/.test(said) ? "warmer" : /colder/.test(said) ? "colder" : "same";
    const from = last;
    left = left.filter((at) => !(at.x === probe.x && at.y === probe.y) && warmth(probe, from, at) === answer);
    last = probe;
    await settle(page);
  }
  return 99;
}

/** Finds the rootle from the steps counted. */
export async function findRootle(page: Page, tryAt: Use) {
  let left = SQUARES.slice();
  const steps = (a: Square, b: Square) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  for (let k = 0; k < 6; k++) {
    const probe = left.length === 1 ? left[0] : splitBest(SQUARES, left, (p, at) => String(steps(p, at)), (p) => p);
    const before = await status(page);
    await tryAt(probe.x, probe.y);
    const said = await readAfter(page, before, () => tryAt(probe.x, probe.y));
    if (/found!/.test(said)) return k + 1;
    const n = Number(/(\d+) steps?/.exec(said)?.[1]);
    left = left.filter((at) => !(at.x === probe.x && at.y === probe.y) && steps(probe, at) === n);
    await settle(page);
  }
  return 99;
}
