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
export async function startHunt(page: Page, creature: "mugwump" | "hurkle") {
  await page.getByRole("button", { name: /Go hunting/ }).click();
  await page.getByRole("button", { name: creature === "mugwump" ? /4 mugwumps/i : /1 hurkle/i }).click();
  await expect(map(page)).toBeVisible();
}

/** Waits until a find's journal page has closed (pressing Space to close it) and the map takes the tool again. */
async function settle(page: Page) {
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
