import { expect, type Page } from "@playwright/test";
import { quietKeyring } from "./helpers";

/* Dart Dare's test helpers, shared by its end-to-end tests and the screenshots. */

export const ROUTE = "/dart-dare";
export const SAVE_KEY = "anykey.dart-dare.save";

type Settings = { meter?: "one-click" | "pro"; steady?: boolean; turbo?: boolean; follow?: boolean };

/** The Keyring with this game's hint dismissed, and Dart Dare's own settings. */
export function dartDareStorage(settings: Settings = {}, extra: Record<string, unknown> = {}) {
  const keyring = quietKeyring["anykey.keyring.save"] as { version: number; data: { hintsDismissed: string[] } };
  return {
    "anykey.keyring.save": { ...keyring, data: { ...keyring.data, hintsDismissed: [...keyring.data.hintsDismissed, "dart-dare"] } },
    [SAVE_KEY]: { version: 1, data: { settings: { venue: "lantern-festival", meter: "one-click", steady: false, turbo: false, follow: true, ...settings }, ...extra } },
  };
}

export const results = (page: Page) => page.getByRole("dialog", { name: "Results" });
export const throwCards = (page: Page) => page.getByRole("group", { name: "Choose your throw" });
export const handover = (page: Page) => page.getByRole("button", { name: /^Round \d+ Pass the dart to/ });

/**
 * Plays on until the results card shows: takes the dart on every handover,
 * picks a throw when asked (by key or by mouse), and throws.
 */
export async function playToResults(page: Page, by: "keys" | "mouse", within = 120_000) {
  const deadline = Date.now() + within;
  let n = 0;
  while (Date.now() < deadline) {
    if (await results(page).isVisible()) return;
    if (await handover(page).isVisible()) {
      if (by === "keys") await page.keyboard.press("Enter");
      else await handover(page).click();
      continue;
    }
    if (await throwCards(page).isVisible()) {
      const key = String(1 + (n++ % 3));
      if (by === "keys") await page.keyboard.press(key);
      else await throwCards(page).getByRole("button", { name: new RegExp(`^${key} `) }).click();
      continue;
    }
    // Stop the needle, skip a flight, or hurry past a result: all one press.
    if (by === "keys") await page.keyboard.press("Space");
    else await page.mouse.click(760, 360);
    await page.waitForTimeout(200);
  }
  await expect(results(page)).toBeVisible();
}
