import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { open, quietKeyring, seed } from "./helpers";

/*
 * The three tunes from the GW-BASIC programs (M, N, P) and their Original
 * Scores. The screenshot tests save every new tune in three styles, by day
 * and by night, plus the harpsichordist in the Live view, in
 * test-results/bopbox-shots (outside the config's output folder, which
 * Playwright empties at every run).
 */

const SHOTS = join(__dirname, "..", "..", "test-results", "bopbox-shots");

const TUNES = [
  { id: "tell", key: "m", title: "William Tell Overture (Finale)", band: { key: "[", name: "reggae" }, scored: /Triangle, cymbals & bass drum/ },
  { id: "minuetG", key: "n", title: "Minuet in G", band: { key: "]", name: "keroncong" }, scored: /Harpsichord, right hand/ },
  { id: "musette", key: "p", title: "Musette in D", band: { key: "3", name: "jazz" }, scored: /Harpsichord, right hand/ },
];

const title = (page: Page) => page.getByRole("heading", { level: 1 });

/** Waits until the Original Score's parts have arrived: a track only the score has appears in the Band list. */
async function scoreLoaded(page: Page, track: RegExp) {
  await expect(page.getByRole("button", { name: track }).first()).toBeVisible({ timeout: 30_000 });
}

test.beforeEach(async ({ page }) => {
  await seed(page);
});

test("M, N and P pick the three GW-BASIC tunes, and O still switches the length", async ({ page }) => {
  await open(page, "/music");
  await page.locator("body").click({ position: { x: 5, y: 400 } });
  for (const tune of TUNES) {
    await page.keyboard.press(tune.key);
    await expect(title(page)).toHaveText(tune.title);
  }
  await page.keyboard.press("o");
  await expect(page.getByRole("radio", { name: /Full/ })).toHaveAttribute("aria-checked", "true");
});

test("the Original Score of the Minuet seats one harpsichordist in the Live view", async ({ page }) => {
  await open(page, "/music");
  await page.locator("body").click({ position: { x: 5, y: 400 } });
  await page.keyboard.press("n");
  await page.keyboard.press("-");
  await scoreLoaded(page, /Harpsichord, right hand/);
  await page.getByRole("tab", { name: "Live" }).click();
  await expect(page.locator("[data-caption]")).toContainText(/harpsichordist/i);
  await expect(page.locator("button[aria-label='Mute Harpsichord']")).toHaveCount(1);
});

for (const theme of ["light", "dark"] as const) {
  test(`screenshots: the three tunes in the Original Score, PC Speaker ’81 and a band style, ${theme}`, async ({ browser }) => {
    test.setTimeout(240_000);
    mkdirSync(SHOTS, { recursive: true });
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await seed(page, quietKeyring, theme);
    await open(page, "/music");
    await page.locator("body").click({ position: { x: 5, y: 400 } });
    for (const tune of TUNES) {
      await page.keyboard.press(tune.key);
      await expect(title(page)).toHaveText(tune.title);
      for (const style of [{ key: "-", name: "original" }, { key: "9", name: "pc81" }, tune.band]) {
        await page.keyboard.press(style.key);
        if (style.name === "original") await scoreLoaded(page, tune.scored);
        await page.waitForTimeout(600);
        await page.screenshot({ path: join(SHOTS, `${tune.id}-${style.name}-${theme}.png`) });
      }
    }
    // The harpsichordist, by day or by candlelight.
    await page.keyboard.press("n");
    await page.keyboard.press("-");
    await scoreLoaded(page, /Harpsichord, right hand/);
    await page.getByRole("tab", { name: "Live" }).click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: join(SHOTS, `harpsichordist-${theme}.png`) });
    await context.close();
  });
}
