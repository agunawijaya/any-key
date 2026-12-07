import type { Page } from "@playwright/test";
import { quietKeyring } from "./helpers";

/* Flipwire's test helpers, shared by its end-to-end tests and the screenshots. */

export const ROUTE = "/flipwire";
export const SAVE_KEY = "anykey.flipwire.save";

/** A Keyring that has already shown this game's first-visit hint, with sound off. */
const keyring = quietKeyring["anykey.keyring.save"];
export const quiet = {
  "anykey.keyring.save": { ...keyring, data: { ...keyring.data, hintsDismissed: [...keyring.data.hintsDismissed, "flipwire"] } },
  "anykey.sound": "off",
};

export const results = (page: Page) => page.getByRole("dialog", { name: "Results" });

/** The last thing the screen reader was told about the board. */
export const announced = (page: Page) => page.locator('[role="status"][aria-live="polite"]').last();

/** A lever (or a field key) on the board, by its label ("3", "B2"). */
export const lever = (page: Page, label: string) => page.locator(`svg [data-lever="${label}"]`).first();

/** Lights a Light Board by asking for hints and pressing what they point at. */
export async function solveWithHints(page: Page, pressKey: (label: string) => Promise<void>) {
  for (let i = 0; i < 40; i++) {
    if (await results(page).isVisible()) return;
    await page.keyboard.press("i");
    const said = (await announced(page).textContent()) ?? "";
    const hinted = /Try switch (\S+)\./.exec(said)?.[1];
    if (!hinted) {
      await page.waitForTimeout(150);
      continue;
    }
    await pressKey(hinted);
    await page.waitForTimeout(120);
  }
}
