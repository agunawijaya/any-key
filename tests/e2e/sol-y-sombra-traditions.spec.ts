import { expect, test, type Page } from "@playwright/test";
import { open, pauseItems, seed } from "./helpers";
import { moveCards, playAfternoon, playTraditionAfternoon, pressHint, quietSolYSombra, rasetCards, results, ROUTE, SAVE_KEY } from "./sol-y-sombra-helpers";

/*
 * Sol y Sombra's Course Camarguaise and Recortes, the Career and the Daily,
 * end to end: a course by mouse and a turn by keyboard to their results, a
 * course in the Arena by Space alone, a Career event saved and found again
 * after a reload with its poster on the wall, the Daily played and shared
 * and marked done, and every way out of them. Reduced motion cuts the long
 * walks short.
 */

const withSettings = (settings: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({ ...quietSolYSombra, [SAVE_KEY]: { version: 1, data: { settings, ...extra } } });

const startFree = async (page: Page, settings: Record<string, unknown>, seedName: string) => {
  await seed(page, withSettings(settings));
  await open(page, `${ROUTE}?seed=${seedName}`);
  await page.getByRole("button", { name: /^Enter the ring/ }).click();
  await expect(page).toHaveURL(/#play$/);
};

const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), SAVE_KEY);

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

test.describe("Sol y Sombra's new traditions", () => {
  test("the Course Camarguaise by mouse: rasets on the cards to the results, the records kept", async ({ page }) => {
    await startFree(page, { tradition: "course-camarguaise" }, "course-mouse");
    await expect(rasetCards(page)).toBeVisible({ timeout: 120_000 });
    // The cards show the odds the engine rolls, and the prize the next attribute carries.
    await expect(rasetCards(page).getByRole("button", { name: /^1 Tight raset/ })).toContainText(/Snatch\s*\d+%/);
    await expect(page.getByRole("region", { name: "The attributes and their prizes" })).toContainText("The rosette");
    await playTraditionAfternoon(page, { by: "mouse", card: 3 });
    await expect(results(page)).toContainText(/attributes? taken for \d+ points/);
    const data = (await saved(page)).data;
    expect(data.records.classic.course.courses).toBe(1);
  });

  test("the Recortes by keyboard alone: moves by their numbers, scored by the jury", async ({ page }) => {
    await startFree(page, { tradition: "recortes" }, "recortes-keys");
    await expect(moveCards(page)).toBeVisible({ timeout: 120_000 });
    await expect(moveCards(page).getByRole("button", { name: /^3 Leap over the horns/ })).toContainText(/Jury \d+\.\d/);
    await playTraditionAfternoon(page, { by: "keys", card: 3 });
    await expect(results(page)).toContainText(/The jury: \d+\.\d over \d charges?/);
    await page.keyboard.press("r");
    await expect(moveCards(page)).toBeVisible({ timeout: 120_000 });
  });

  test("the Course in the Arena by Space alone: the sweep and the vault judged, to the results", async ({ page }) => {
    await startFree(page, { tradition: "course-camarguaise", playStyle: "arena" }, "course-arena");
    await expect(rasetCards(page)).toBeVisible({ timeout: 120_000 });
    await page.keyboard.press("1");
    await expect(pressHint(page)).toBeVisible({ timeout: 60_000 });
    await playTraditionAfternoon(page, { by: "keys", card: 1 });
    await expect(results(page)).toContainText("Arena · Course Camarguaise");
  });

  test("Career: an event played, saved, and found again after a reload, its poster on the wall", async ({ page }) => {
    await seed(page, withSettings({}));
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Career/ }).click();
    await expect(page.getByRole("heading", { name: "The season" })).toBeVisible();
    // Tiers beyond the first wait for reputation.
    await expect(page.getByRole("button", { name: /^10 The recortes contest/ })).toBeVisible();
    await page.getByRole("button", { name: /^1 The square at fiesta/ }).click();
    await expect(page.getByRole("heading", { name: "The square at fiesta" })).toBeVisible();
    await expect(page.getByText(/A jury's 18 over 3 moves/)).toBeVisible();
    await page.getByRole("button", { name: /^Enter the ring/ }).click();
    await playTraditionAfternoon(page, { by: "keys", card: 3 });
    await expect(results(page)).toContainText("The square at fiesta");
    await expect(results(page)).toContainText(/reputation/);
    await page.getByRole("button", { name: "Back to the season" }).click();
    await expect(page.getByRole("heading", { name: "The season" })).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: /^Career/ }).click();
    const data = (await saved(page)).data;
    expect(data.career.records.classic["fiesta-square"].attempts).toBe(1);
    expect(Object.keys(data.career.posters)).toContain("fiesta-square");
    await page.getByRole("button", { name: /The poster wall/ }).click();
    await expect(page.getByRole("img", { name: /^Poster:/ })).toHaveCount(1);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("heading", { name: "The season" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: /^Enter the ring/ })).toBeVisible();
  });

  test("the Daily: played once, its line ready to share, and the menu says it is done", async ({ page }) => {
    await seed(page, withSettings({}));
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await open(page, ROUTE);
    const daily = page.getByRole("button", { name: /^Daily #\d+/ });
    await expect(daily).toContainText("the same for everyone");
    await daily.click();
    // Whatever today's tradition, play it through by keyboard.
    const corridaCards = page.getByRole("group", { name: "Choose the next pass" });
    await expect(corridaCards.or(rasetCards(page)).or(moveCards(page))).toBeVisible({ timeout: 120_000 });
    if (await corridaCards.isVisible()) await playAfternoon(page, { by: "keys" });
    else await playTraditionAfternoon(page, { by: "keys", card: 1 });
    await expect(results(page)).toContainText(/Daily #\d+/);
    await page.getByRole("button", { name: "Share the day" }).click();
    await expect(page.getByRole("button", { name: /Copied|Couldn't copy/ })).toBeVisible();
    await results(page).getByRole("button", { name: /^Game menu/ }).click();
    await expect(page.getByRole("button", { name: /^Daily #\d+/ })).toContainText("Done today");
  });

  test("the ways out: Esc pauses a course, leaving asks first once a raset is in, and browser Back returns to the menu", async ({ page }) => {
    await startFree(page, { tradition: "course-camarguaise" }, "course-exits");
    await expect(rasetCards(page)).toBeVisible({ timeout: 120_000 });
    await page.keyboard.press("Escape");
    await expect(page.getByRole("group", { name: "Pause menu" })).toBeVisible();
    const items = await pauseItems(page);
    expect(items).toContain("Another course");
    await page.keyboard.press("Escape");
    await expect(page.getByRole("group", { name: "Pause menu" })).toBeHidden();
    // Once a raset is in, leaving asks first.
    await page.keyboard.press("1");
    await expect(rasetCards(page)).toBeVisible({ timeout: 120_000 });
    await page.goBack();
    await expect(page.getByRole("alertdialog")).toBeVisible();
    await page.getByRole("alertdialog").getByRole("button", { name: "Leave" }).click();
    await expect(page.getByRole("button", { name: /^Enter the ring/ })).toBeVisible();
    await expect(page).not.toHaveURL(/#play$/);
  });
});
