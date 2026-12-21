import { expect, test, type Page } from "@playwright/test";

/*
 * Hold the Hill end to end: the game menu, a Classic battle against a
 * computer commander played from the keyboard, the 1982 screen's questions
 * and a typed shot, the Long War's ledger, the Daily Hill's briefing, the
 * settings, and pausing. Each test starts from empty storage.
 */

async function open(page: Page) {
  await page.goto("/hold-the-hill");
  await expect(page.getByRole("heading", { name: "Hold the Hill" })).toBeVisible();
  // The menu's buttons answer once the page has hydrated.
  await expect(page.getByRole("button", { name: /^Classic/ })).toBeEnabled();
  await page.waitForTimeout(500);
}

test("the game menu offers every mode and the way back to the Hall", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("button", { name: /Back to the Hall/ })).toBeVisible();
  for (const mode of [/^Classic/, /The Long War/, /Daily Hill/, /1982 mode/]) await expect(page.getByRole("button", { name: mode })).toBeVisible();
});

test("a Classic battle against the computer: lay with the keys, fire, and a man deserts each camp", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Classic/ }).click();
  await page.getByRole("button", { name: /Cautious/ }).click();
  await page.getByRole("button", { name: "To the guns" }).click();
  const angle = page.getByLabel("Angle");
  // Whoever opens, our turn comes within a shot.
  await expect(angle).toBeVisible({ timeout: 60_000 });
  const before = Number(await angle.inputValue());
  await page.keyboard.press("ArrowUp");
  await expect(angle).toHaveValue(String(before + 1));
  const blue = page.locator('p[data-side="0"]');
  const menBefore = Number((await blue.innerText()).match(/\d+/)?.[0]);
  await page.keyboard.press("Enter");
  await expect(angle).toBeHidden();
  // After our shot plays out (and theirs, if the battle goes on) the camp is smaller.
  await expect.poll(async () => Number((await blue.innerText()).match(/\d+/)?.[0]), { timeout: 60_000 }).toBeLessThan(menBefore);
});

test("the pause button stops the battle and Esc resumes it", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Classic/ }).click();
  await page.getByRole("button", { name: /A friend/ }).click();
  await page.getByRole("button", { name: "To the guns" }).click();
  await expect(page.getByLabel("Angle")).toBeVisible();
  await page.getByRole("button", { name: /^Pause/ }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
});

test("the 1982 screen asks its questions, then takes a typed shot", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /1982 mode/ }).click();
  const help = page.locator("p[aria-live]");
  await expect(help).toContainText("0 for a black screen");
  await page.keyboard.type("1");
  await page.keyboard.press("Enter");
  await expect(help).toContainText("Y or N");
  await page.keyboard.type("N");
  await page.keyboard.press("Enter");
  await expect(help).toContainText("type an angle and a speed");
  await page.keyboard.type("45,120");
  await page.keyboard.press("Enter");
  await expect(help).toContainText(/shell is on its way|type an angle|another battle/);
});

test("the Long War opens on its ledger and is kept for later", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /The Long War/ }).click();
  await page.getByRole("button", { name: "Begin the war" }).click();
  await expect(page.getByText(/battle 1 of 9/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /Spring/ })).toBeVisible();
  await page.getByRole("button", { name: "Game menu" }).click();
  await expect(page.getByRole("button", { name: /The Long War: continue/ })).toBeVisible();
});

test("the Daily Hill shows today's number and commander", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /Daily Hill/ }).click();
  await expect(page.getByText(/Daily Hill #\d+/)).toBeVisible();
  await expect(page.getByText(/commander/)).toBeVisible();
});

test("settings are kept: the whole-field camera and the arc guide", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByRole("button", { name: /^Whole field/ }).click();
  await page.getByRole("button", { name: /^Off/ }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /^Classic/ })).toBeEnabled();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByRole("button", { name: /^Whole field/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: /^Off/ })).toHaveAttribute("aria-pressed", "true");
});
