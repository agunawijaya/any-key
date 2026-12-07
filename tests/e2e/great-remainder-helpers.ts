import type { Page } from "@playwright/test";

/* The Great Remainder's helpers for the screenshots: from a first visit to each scene. */

/** Past the stage door (a first visit shows it), to the game menu. */
export async function toTheMenu(page: Page) {
  const raise = page.getByRole("button", { name: "Raise the curtain" });
  if (await raise.isVisible().catch(() => false)) await raise.click();
  await page.getByRole("button", { name: /^The Show/ }).waitFor();
}

/** Sets a dial by focusing it and typing its remainder. */
export async function setDial(page: Page, index: number, value: number) {
  await page.getByRole("spinbutton").nth(index).focus();
  for (const digit of String(value)) await page.keyboard.press(digit);
  await page.waitForTimeout(value > 9 ? 50 : 950);
}

/** Boomerang's Show up to the number landing on the card: 73, from 1, 3, 3. */
export async function boomerangLands(page: Page) {
  await toTheMenu(page);
  await page.getByRole("button", { name: /^The Show/ }).click();
  await page.getByRole("button", { name: /Boomerang/ }).click();
  await page.keyboard.press(" ");
  for (const [i, v] of [1, 3, 3].entries()) await setDial(page, i, v);
  await page.keyboard.press("Enter");
  await page.getByText("Your number was 73! Am I right?").waitFor({ timeout: 15_000 });
}

/** The Liar's Gear catching the 7-gear's volunteer in a fib about 73. */
export async function liarCaught(page: Page) {
  await toTheMenu(page);
  await page.getByRole("button", { name: /^The Show/ }).click();
  await page.getByRole("button", { name: /Liar/ }).click();
  await page.keyboard.press(" ");
  for (const [i, v] of [1, 3, 5, 7, 8].entries()) await setDial(page, i, v);
  await page.keyboard.press("Enter");
  await page.getByText(/Caught you!/).waitFor({ timeout: 15_000 });
}
