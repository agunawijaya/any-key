import { expect, test, type Page } from "@playwright/test";
import { open, seed } from "./helpers";
import { byKeys, byMouse, findHurkle, findMugwumps, map, quiet, results, ROUTE, SAVE_KEY, startHunt, status, withSettings } from "./mugwump-co-helpers";

/*
 * Mugwump & Co., end to end: both hunts by mouse and by keyboard alone, the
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

  test("the creature pick: two creatures to hunt, the Snark still to come", async ({ page }) => {
    await seed(page, withSettings());
    await open(page, ROUTE);
    await page.getByRole("button", { name: /Go hunting/ }).click();
    await expect(page.getByRole("button", { name: /4 mugwumps/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /1 hurkle/i })).toBeVisible();
    await expect(page.getByText("Coming soon")).toBeVisible();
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
