import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { open, quietKeyring, seed } from "./helpers";

/*
 * The three tunes from the GW-BASIC listings (M, N, P), their Original
 * Scores and The listings themselves. The screenshot tests save every new
 * tune in three styles, by day and by night, plus the harpsichordist in the
 * Live view and each listing's screen, in test-results/bopbox-shots (outside
 * the config's output folder, which Playwright empties at every run).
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

test("M, N and P pick the three listing tunes, and O still switches the length", async ({ page }) => {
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

test("a listing shows its own screen and the PLAY string that is sounding, and Back returns to the band", async ({ page }) => {
  await open(page, "/music");
  await page.getByRole("button", { name: /^WMTELL\.BAS/ }).click();
  await expect(title(page)).toHaveText("WMTELL.BAS");
  await expect(page.getByRole("img", { name: /The William Tell Ovature/ })).toBeVisible();
  await expect(page.getByText(/^DATA, line 140$/)).toBeVisible();
  // The PC speaker needs no sound bank: the listing plays at once, and the readout moves on.
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByText(/^DATA, line 1[5-9]0$/)).toBeVisible({ timeout: 15_000 });
  await page.getByRole("button", { name: "Pause" }).click();
  await page.getByRole("button", { name: "← Back to the band" }).click();
  await expect(page.getByRole("tab", { name: "Sheet music" })).toBeVisible();
});

for (const theme of ["light", "dark"] as const) {
  test(`screenshots: the three tunes in the Original Score, PC Speaker ’81 and a band style, and the listings, ${theme}`, async ({ browser }) => {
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
    for (const file of ["WMTELL.BAS", "MAGDALEN.BAS", "MENUET.BAS"]) {
      await page.getByRole("button", { name: new RegExp(`^${file.replace(".", "\\.")}`) }).click();
      await expect(title(page)).toHaveText(file);
      await page.waitForTimeout(400);
      await page.screenshot({ path: join(SHOTS, `listing-${file.split(".")[0].toLowerCase()}-${theme}.png`) });
    }
    await context.close();
  });
}
