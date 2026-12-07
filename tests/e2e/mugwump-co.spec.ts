import { expect, test, type Page } from "@playwright/test";
import { open, seed } from "./helpers";
import { dailyHunt } from "../../lib/mugwump-co/daily";
import { byKeys, byMouse, findHurkle, findMuffle, findMugwumps, findRootle, findSnark, map, quiet, results, ROUTE, SAVE_KEY, settle, startHunt, status, withSettings } from "./mugwump-co-helpers";

/*
 * Mugwump & Co., end to end: every hunt by mouse or by keyboard alone, a
 * Mixed Safari, the Daily Hunt and its share text, the 1970s terminals, the
 * Field Journal, the settings, the records and every way out. The hunts are
 * won the way a player would: by reading what the screen reader is told.
 * Under reduced motion the effects are quick fades.
 */

const pauseMenu = (page: Page) => page.getByRole("group", { name: "Pause menu" });
const choose = (page: Page, name: string | RegExp) => page.locator("label", { has: page.getByRole("radio", { name }) }).click();

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test.describe("Mugwump & Co.", () => {
  test("the game menu offers the hunts and the journal, and Esc goes back to the Hall", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await expect(page.getByRole("heading", { name: /Mugwump & Co\./ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Go hunting/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Field Journal/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /Back to the Hall/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/$/);
  });

  test("the creature pick: all five creatures to hunt", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.getByRole("button", { name: /Go hunting/ }).click();
    await expect(page.getByRole("button", { name: /4 mugwumps/i })).toBeVisible();
    for (const one of ["hurkle", "snark", "muffle", "rootle"]) await expect(page.getByRole("button", { name: new RegExp(`1 ${one}`, "i") })).toBeVisible();
    await expect(page.getByRole("button", { name: /1 snark/i })).toContainText(/no limit, par 7/);
    await page.getByRole("button", { name: "← Game menu" }).click();
    await expect(page.getByRole("button", { name: /Go hunting/ })).toBeVisible();
  });

  test("the Mugwump hunt by mouse: every clue read out, all four found, then R hunts again", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await startHunt(page, "mugwump");
    await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
    const used = await findMugwumps(page, byMouse(page));
    expect(used).toBeLessThanOrEqual(10);
    await expect(results(page)).toBeVisible({ timeout: 30_000 });
    await expect(results(page)).toContainText(/All 4 found|of 4 found/);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), SAVE_KEY);
    expect(saved.data.hunts["mugwump/10"].played).toBe(1);
    await page.keyboard.press("r");
    await expect(results(page)).toBeHidden();
    await expect(await status(page)).toMatch(/10 tries left/);
  });

  test("keyboard only: the Hurkle hunt from the menu to the results, then H goes back to the Hall", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.getByRole("button", { name: /Go hunting/ }).focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: /1 hurkle/i }).focus();
    await page.keyboard.press("Enter");
    await expect(map(page)).toBeFocused();
    // Arrows move the pencilled square; typing a square works too.
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowRight");
    const tries = await findHurkle(page, byKeys(page));
    expect(tries).toBeLessThanOrEqual(4);
    await expect(results(page)).toBeVisible({ timeout: 30_000 });
    await expect(results(page)).toContainText(/Found in \d tr/);
    await page.keyboard.press("h");
    await expect(page).toHaveURL(/\/$/);
  });

  test("the Hurkle hunt by mouse, with the tries counted down in the status", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await startHunt(page, "hurkle");
    await expect(await status(page)).toMatch(/5 tries left/);
    await findHurkle(page, byMouse(page));
    await expect(results(page)).toBeVisible({ timeout: 30_000 });
  });

  test("the Field Journal: J opens it, arrows turn the pages, Esc closes it", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.keyboard.press("j");
    const journal = page.getByRole("dialog", { name: "Field Journal" });
    await expect(journal).toBeVisible();
    await expect(journal.getByRole("heading", { name: "The Mugwump" })).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(journal.getByRole("heading", { name: "The Hurkle" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(journal).toBeHidden();
    await expect(page).toHaveURL(new RegExp(`${ROUTE}$`));
  });

  test("a find reaches the journal even when the hunt is left unfinished", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await startHunt(page, "hurkle");
    await findHurkle(page, byMouse(page));
    await expect(results(page)).toBeVisible({ timeout: 30_000 });
    await results(page).getByRole("button", { name: "Field Journal" }).click();
    const journal = page.getByRole("dialog", { name: "Field Journal" });
    await journal.getByRole("button", { name: "Hurkle" }).click();
    await expect(journal.getByText(/Drawn from 1 find/)).toBeVisible();
  });

  test("settings: the grid, the fireflies and the coordinates stay chosen after a reload", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.getByRole("button", { name: "Game settings" }).click();
    await choose(page, /Big Marsh/);
    await choose(page, "While I hold F");
    await choose(page, "Hide");
    await page.reload();
    await page.getByRole("button", { name: "Game settings" }).click();
    await expect(page.getByRole("radio", { name: /Big Marsh/ })).toBeChecked();
    await expect(page.getByRole("radio", { name: "While I hold F" })).toBeChecked();
    await expect(page.getByRole("radio", { name: "Hide" })).toBeChecked();
    await page.getByRole("button", { name: "← Game menu" }).click();
    await startHunt(page, "hurkle");
    await expect(page.getByRole("button", { name: /Fireflies/ })).toBeVisible();
    await expect(map(page)).toHaveAttribute("aria-label", /20 by 20/);
  });

  test("records: a page of its own, and back", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.getByRole("button", { name: "Records" }).click();
    await expect(page.getByRole("table").first()).toContainText("Fewest tries");
    await page.getByRole("button", { name: "← Game menu" }).click();
    await expect(page.getByRole("button", { name: /Go hunting/ })).toBeVisible();
  });

  test("every way out of a hunt: the pause menu asks before the Hall, browser Back asks too", async ({ page }) => {
    await seed(page, quiet);
    await open(page, ROUTE);
    await startHunt(page, "mugwump");
    // Nothing used yet: leaving loses nothing, so nobody asks.
    await page.keyboard.press("Escape");
    await expect(pauseMenu(page)).toBeVisible();
    await page.getByRole("button", { name: "Game menu" }).click();
    await expect(page.getByRole("button", { name: /Go hunting/ })).toBeVisible();

    await startHunt(page, "mugwump");
    await byMouse(page)(5, 5);
    await expect.poll(() => status(page)).toMatch(/9 tries left|found/);
    await page.goBack();
    const ask = page.getByRole("alertdialog");
    await ask.getByRole("button", { name: /Keep playing/ }).click();
    await expect(page).toHaveURL(/#play$/);
    // Kept playing, the hunt waits paused.
    await expect(page.getByRole("dialog", { name: "Paused" })).toBeVisible();
    await pauseMenu(page).getByRole("button", { name: "Back to the Hall" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Leave" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("the pause menu starts a new hunt and opens the journal", async ({ page }) => {
    await seed(page, quiet);
    await open(page, ROUTE);
    await startHunt(page, "hurkle");
    await page.keyboard.press("Escape");
    await expect(pauseMenu(page).getByRole("button", { name: /Field Journal/ })).toBeVisible();
    await pauseMenu(page).getByRole("button", { name: "Start a new hunt" }).click();
    await expect(await status(page)).toMatch(/5 tries left/);
  });

  test("the hunt in dark: the map and the margin are drawn", async ({ page }) => {
    await seed(page, withSettings(), "dark");
    await open(page, ROUTE);
    await startHunt(page, "mugwump");
    await expect(page.locator("main canvas[data-ready]")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });
});

test.describe("Mugwump & Co.: the newcomers, the safaris and the 1970s", () => {
  test("keyboard only: the Snark hunt, ring sized with [ and ], no limit on tries, a medal at the end", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await startHunt(page, "snark");
    await expect(map(page)).toBeFocused();
    await expect(await status(page)).toMatch(/Try 1, par 7/);
    const tries = await findSnark(page);
    expect(tries).toBeLessThanOrEqual(10);
    await expect(results(page)).toBeVisible({ timeout: 30_000 });
    await expect(results(page)).toContainText(/Found in \d+ tr/);
    await expect(results(page)).toContainText(/Gold|Silver|Bronze/);
  });

  test("the Muffle hunt by mouse: warmer and colder than the last stop, camp first", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await startHunt(page, "muffle");
    await expect(await status(page)).toMatch(/10 tries left/);
    const tries = await findMuffle(page, byMouse(page));
    expect(tries).toBeLessThanOrEqual(10);
    await expect(results(page)).toBeVisible({ timeout: 30_000 });
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), SAVE_KEY);
    expect(saved.data.creatures.muffle.found).toBe(1);
  });

  test("the Rootle hunt by keys: steps along the tunnels, found within three", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await startHunt(page, "rootle");
    const tries = await findRootle(page, byKeys(page));
    expect(tries).toBeLessThanOrEqual(3);
    await expect(results(page)).toBeVisible({ timeout: 30_000 });
  });

  test("a Mixed Safari: Tab picks the tool, an action spends the budget, the pause menu starts another", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.getByRole("button", { name: /Mixed Safari/ }).click();
    await page.getByRole("button", { name: /Stroll/ }).click();
    await expect(map(page)).toBeFocused();
    await expect(await status(page)).toMatch(/12 actions left/);
    const first = await map(page).getAttribute("data-tool");
    await page.keyboard.press("Tab");
    await expect(map(page)).not.toHaveAttribute("data-tool", first ?? "");
    await expect(page.getByRole("radiogroup", { name: "Tools" }).getByRole("radio", { checked: true })).toHaveCount(1);
    await page.keyboard.press("5");
    await page.keyboard.press("5");
    await page.keyboard.press("Enter");
    await expect.poll(() => status(page)).toMatch(/11 actions left|found/);
    await page.keyboard.press("Escape");
    await page.getByRole("group", { name: "Pause menu" }).getByRole("button", { name: "Start a new safari" }).click();
    await expect(await status(page)).toMatch(/12 actions left/);
  });

  test("the Daily Hunt: any tool set right on a creature finds it; the result is kept and shared", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await seed(page, withSettings());
    await open(page, ROUTE);
    const today = dailyHunt(new Date());
    await page.getByRole("button", { name: new RegExp(`Daily Hunt #${today.number}`) }).click();
    await expect(map(page)).toBeVisible();
    // Every creature's square, with whatever tool is in hand.
    for (const cell of today.safari.hidden) {
      if ((await map(page).getAttribute("data-phase")) === "over") break;
      const before = await status(page);
      await byKeys(page)(cell.x, cell.y);
      await expect.poll(() => status(page)).not.toBe(before);
      await settle(page);
    }
    await expect(results(page)).toBeVisible({ timeout: 30_000 });
    await expect(results(page)).toContainText(/All 4 found/);
    await results(page).getByRole("button", { name: "Share" }).click();
    await expect(results(page)).toContainText(/Copied|Shared/);
    // The clipboard on Windows hands line ends back as CRLF.
    const shared = (await page.evaluate(() => navigator.clipboard.readText())).replace(/\r\n/g, "\n");
    expect(shared).toMatch(new RegExp(`^Mugwump & Co\\. · Daily Hunt #${today.number}\\n`));
    expect(shared).toMatch(/all 4 found in \d+ actions$/);
    const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), SAVE_KEY);
    expect(saved.data.daily[today.key].won).toBe(true);
  });

  test("1970s mode: the Snark terminal answers inside, outside or on; Esc stops it", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.getByRole("button", { name: "1970s mode" }).click();
    await page.getByRole("button", { name: /Snark, 1977/ }).click();
    const input = page.getByRole("textbox");
    await expect(input).toBeFocused();
    await page.keyboard.type("n");
    await expect(page.getByText(/START LOOKING/)).toBeVisible();
    await page.keyboard.type("2.5,1");
    await page.keyboard.press("Enter");
    await expect(page.getByText(/WHOLE NUMBERS/)).toBeVisible();
    await page.keyboard.type("4,4");
    await page.keyboard.press("Enter");
    await page.keyboard.type("20");
    await page.keyboard.press("Enter");
    await expect(page.getByText("THE SNARK IS INSIDE YOUR CIRCLE.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("group", { name: "Pause menu" })).toBeVisible();
    await page.getByRole("group", { name: "Pause menu" }).getByRole("button", { name: "Load the program again" }).click();
    await expect(page.getByText(/SHALL I EXPLAIN/)).toBeVisible();
  });

  test("1970s mode: a freshly loaded Mugwump always hides its first four in the same places", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.getByRole("button", { name: "1970s mode" }).click();
    await page.getByRole("button", { name: /Mugwump, 1973/ }).click();
    await page.keyboard.type("1,7");
    await page.keyboard.press("Enter");
    await expect(page.getByText("THERE'S MUGWUMP 1! FOUND.")).toBeVisible();
    const keyring = await page.evaluate(() => JSON.parse(localStorage.getItem("anykey.keyring.save") ?? "{}"));
    expect(Object.keys(keyring.data.unlocked["mugwump-co"] ?? {})).toContain("same-old-marsh");
  });

  test("the Field Journal has a page for all five creatures", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.keyboard.press("j");
    const journal = page.getByRole("dialog", { name: "Field Journal" });
    for (const name of ["Mugwump", "Hurkle", "Snark", "Muffle", "Rootle"]) {
      await journal.getByRole("button", { name, exact: true }).click();
      await expect(journal.getByRole("heading", { name: `The ${name}` })).toBeVisible();
    }
  });
});
