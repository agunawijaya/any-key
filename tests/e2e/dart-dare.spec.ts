import { expect, test, type Page } from "@playwright/test";
import { open, seed } from "./helpers";
import { dartDareStorage, handover, playToResults, results, ROUTE, SAVE_KEY, throwCards } from "./dart-dare-helpers";

/*
 * Dart Dare, end to end: every mode by mouse and by keyboard alone, both
 * meter types, Steady hands, an eight-player party with its handover card,
 * the 1978 terminal's quirks, the settings, and every way out.
 */

const pauseMenu = (page: Page) => page.getByRole("group", { name: "Pause menu" });

async function start(page: Page, settings: Parameters<typeof dartDareStorage>[0] = {}, extra: Record<string, unknown> = {}) {
  await seed(page, dartDareStorage(settings, extra));
  await open(page, ROUTE);
}

const saved = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "null")?.data, SAVE_KEY);
const keycaps = (page: Page) => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("anykey.keyring.save") ?? "{}")?.data?.unlocked?.["dart-dare"] ?? {}));

test.describe("Dart Dare", () => {
  test("the game menu offers every way in, and Esc goes back to the Hall", async ({ page }) => {
    await start(page);
    for (const name of [/^Party/, /^Vs CPU/, /^Solo Sprint/, /^Daily Dare/, /^1978 mode/, /Records and settings/]) await expect(page.getByRole("button", { name })).toBeVisible();
    await expect(page.getByLabel("The three throws all average 18 points")).toContainText("average 18");
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/$/);
  });

  test("party of eight by mouse: the handover card, the cards, a throw, then the way out asks first", async ({ page }) => {
    await start(page);
    await page.getByRole("button", { name: /^Party/ }).click();
    for (let i = 0; i < 6; i++) await page.getByRole("button", { name: /Add a player/ }).click();
    await expect(page.getByRole("textbox", { name: /Name of player/ })).toHaveCount(8);
    await expect(page.getByRole("button", { name: /Add a player/ })).toBeDisabled();
    await page.getByRole("textbox", { name: "Name of player 1" }).fill("Ada");
    await page.getByRole("button", { name: /Start the party/ }).click();
    await expect(page).toHaveURL(/#play$/);
    await expect(handover(page)).toContainText("Pass the dart to Ada");
    await expect(page.getByRole("list", { name: "Standings" }).getByRole("listitem")).toHaveCount(8);
    await handover(page).click();
    await throwCards(page).getByRole("button", { name: /^1 Fast/ }).click();
    await expect(page.getByText("Click, Space or Enter to throw")).toBeVisible();
    await page.mouse.click(760, 360);
    await expect(handover(page)).toContainText("Pass the dart to Theo", { timeout: 15_000 });
    expect((await saved(page)).party).toHaveLength(8);
    await page.getByRole("button", { name: /Pause/ }).click();
    await pauseMenu(page).getByRole("button", { name: /Game menu/ }).click();
    await page.getByRole("button", { name: "Leave" }).click();
    await expect(page.getByRole("button", { name: /^Party/ })).toBeVisible();
  });

  test("party by keyboard alone with Steady hands, to the results; R plays again", async ({ page }) => {
    await start(page, { steady: true });
    await page.getByRole("button", { name: /^Party/ }).focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Enter");
    await expect(handover(page)).toBeVisible();
    await playToResults(page, "keys");
    await expect(results(page)).toContainText(/wins|shared win/);
    for (const action of [/^Rematch/, /^Game menu/, /^Back to the Hall/]) await expect(results(page).getByRole("button", { name: action })).toBeVisible();
    expect(await keycaps(page)).toContain("first-200");
    await page.keyboard.press("r");
    await expect(results(page)).toBeHidden();
    await expect(handover(page)).toBeVisible();
  });

  test("vs CPU, turbo rivals: the rivals throw and speak, the results name the winner, H goes to the Hall", async ({ page }) => {
    await start(page, { steady: true, turbo: true });
    await page.getByRole("button", { name: /^Vs CPU/ }).click();
    await page.getByRole("button", { name: /^Daredevil/ }).click();
    await page.getByRole("button", { name: /^Throw against 2 rivals/ }).click();
    await expect(throwCards(page)).toBeVisible();
    await page.keyboard.press("2");
    await expect(page.getByText("Fast, then.")).toBeVisible({ timeout: 15_000 });
    await playToResults(page, "keys");
    await expect(results(page).getByRole("table")).toContainText("Clutch");
    expect((await saved(page)).rivals.clutch.played).toBe(1);
    await page.keyboard.press("h");
    await expect(page).toHaveURL(/\/$/);
  });

  test("the Pro meter takes two stops, and the dart lands", async ({ page }) => {
    await start(page, { meter: "pro" });
    await page.getByRole("button", { name: /^Solo Sprint/ }).click();
    await page.getByRole("button", { name: /^Sprint for par 12/ }).click();
    await page.keyboard.press("3");
    await expect(page.getByText("Stop once for power, again for aim")).toBeVisible();
    await page.waitForTimeout(300);
    await page.keyboard.press("Space");
    await page.waitForTimeout(250);
    await page.keyboard.press("Space");
    await expect(page.getByText(/^Dart 2 · \d+ of 200/)).toBeVisible({ timeout: 15_000 });
  });

  test("a Sprint by mouse to the results, with par and the ladder", async ({ page }) => {
    await start(page, { steady: true });
    await page.getByRole("button", { name: /^Solo Sprint/ }).click();
    await expect(page.getByRole("radio", { name: /Step 2/ })).toBeDisabled();
    await page.getByRole("button", { name: /^Sprint for par 12/ }).click();
    await playToResults(page, "mouse");
    await expect(results(page)).toContainText(/200 in \d+/);
    expect((await saved(page)).sprint.runs).toBe(1);
    await results(page).getByRole("button", { name: /^Game menu/ }).click();
    await expect(page.getByRole("button", { name: /^Solo Sprint/ })).toBeVisible();
  });

  test("the Daily Dare: two rivals, a share line, and practice after", async ({ page }) => {
    await start(page, { steady: true, turbo: true });
    await page.getByRole("button", { name: /^Daily Dare/ }).click();
    await expect(page.getByRole("list", { name: "Standings" })).toContainText("Clutch");
    await playToResults(page, "keys");
    await expect(results(page).getByRole("button", { name: /Share today's dare/ })).toBeVisible();
    const daily = (await saved(page)).daily;
    expect(Object.values(daily)[0]).toMatchObject({ share: expect.stringMatching(/^Dart Dare · Daily #\d+/) });
    await results(page).getByRole("button", { name: /^Game menu/ }).click();
    await expect(page.getByRole("button", { name: /^Daily Dare/ })).toContainText("Thrown today");
  });

  test("1978 mode: 0 throws fast, 3 is the lost throw, no players loop until Ctrl+C", async ({ page }) => {
    await start(page);
    await page.getByRole("button", { name: /^1978 mode/ }).click();
    const type = async (text: string) => {
      await page.keyboard.type(text);
      await page.keyboard.press("Enter");
    };
    await type("2");
    await type("ADA");
    await type("BO");
    await type("0");
    await type("3");
    await type("7");
    await expect(page.getByText("ONLY 1, 2 OR 3, PLEASE.")).toBeVisible();
    const notes = page.getByRole("region", { name: "What BASIC doesn't show" });
    await expect(notes).toContainText("You typed 0");
    await expect(notes).toContainText("You picked 3");
    expect(await keycaps(page)).toContain("throw-zero");
    await page.getByRole("button", { name: /Pause/ }).click();
    await pauseMenu(page).getByRole("button", { name: "Start a new 1978 game" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Start over" }).click();
    await type("0");
    await expect(page.getByText("== ROUND 3 ==")).toBeVisible();
    await page.keyboard.press("Control+c");
    await expect(page.getByText("BREAK IN 150")).toBeVisible();
    await page.getByRole("button", { name: "RUN" }).click();
    await expect(page.getByText("HOW MANY THROWERS?")).toBeVisible();
  });

  test("the venue changes mid-game from the pause menu, and nothing else does", async ({ page }) => {
    await start(page, { steady: true, turbo: true });
    const venue = (id: string) => page.locator(`canvas[data-venue="${id}"]`);
    await page.getByRole("button", { name: /^Vs CPU/ }).click();
    await page.getByRole("button", { name: /^Throw against/ }).click();
    await expect(venue("lantern-festival")).toBeVisible();
    await page.keyboard.press("1");
    await expect(throwCards(page)).toBeVisible({ timeout: 20_000 });
    const standings = page.getByRole("list", { name: "Standings" });
    const before = await standings.innerText();
    await page.getByRole("button", { name: /Pause/ }).click();
    await pauseMenu(page).getByRole("button", { name: "Venue" }).click();
    const picker = page.getByRole("dialog", { name: "Venue" });
    await picker.locator("label", { has: page.getByRole("radio", { name: /^Space Station/ }) }).click();
    await expect(venue("space-station")).toBeAttached();
    await picker.getByRole("button", { name: "Back to the game" }).click();
    await expect(picker).toBeHidden();
    expect(await standings.innerText()).toBe(before);
    expect((await saved(page)).settings).toMatchObject({ venue: "space-station", venue1978: "rec-room" });
    await expect(throwCards(page)).toBeVisible();
    await playToResults(page, "keys");
    await expect(results(page).getByRole("table")).toContainText("Clutch");
    await results(page).getByRole("button", { name: /^Game menu/ }).click();
    // 1978 mode keeps its own venue: the rec room, until changed from its own pause menu.
    await page.getByRole("button", { name: /^1978 mode/ }).click();
    await expect(venue("rec-room")).toBeVisible();
    await page.getByRole("button", { name: /Pause/ }).click();
    await pauseMenu(page).getByRole("button", { name: "Venue" }).click();
    await page.getByRole("dialog", { name: "Venue" }).locator("label", { has: page.getByRole("radio", { name: /^Lantern Festival/ }) }).click();
    await page.keyboard.press("Escape");
    await expect(venue("lantern-festival")).toBeVisible();
    expect((await saved(page)).settings).toMatchObject({ venue: "space-station", venue1978: "lantern-festival" });
  });

  test("settings are kept, and browser Back mid-game asks first", async ({ page }) => {
    await start(page);
    await page.getByRole("button", { name: /Records and settings/ }).click();
    await page.locator("label", { has: page.getByRole("radio", { name: "Pro two-click" }) }).click();
    await page.locator("label", { has: page.getByRole("radio", { name: "Fixed" }) }).click();
    expect((await saved(page)).settings).toMatchObject({ meter: "pro", follow: false });
    await page.getByRole("button", { name: "← Game menu" }).click();
    await page.getByRole("button", { name: /^Vs CPU/ }).click();
    await page.getByRole("button", { name: /^Throw against/ }).click();
    await page.keyboard.press("2");
    await page.keyboard.press("Space");
    await page.keyboard.press("Space");
    await expect(page.getByRole("list", { name: "Standings" })).toContainText(/Clutch/);
    await page.waitForTimeout(1500);
    await page.goBack();
    await expect(page.getByRole("button", { name: "Keep playing" })).toBeVisible();
    await page.getByRole("button", { name: "Keep playing" }).click();
    await expect(page).toHaveURL(/#play$/);
  });
});
