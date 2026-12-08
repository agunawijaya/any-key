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

/** Opens an act's Show from the game menu. */
async function openAct(page: Page, act: RegExp) {
  await toTheMenu(page);
  await page.getByRole("button", { name: /^The Show/ }).click();
  await page.getByRole("button", { name: act }).click();
}

/** Mind Cards' Show up to the lock springing open on 45. */
export async function mindCardsOpen(page: Page) {
  await openAct(page, /Mind Cards/);
  await page.keyboard.press(" ");
  for (const key of ["y", "n", "y", "y", "n", "y"]) await page.keyboard.press(key);
  await page.getByText("Your number was 45! Am I right?").waitFor({ timeout: 15_000 });
  await page.waitForTimeout(1200);
}

/** The Undo Machine's Show, 12 given back, mid-way through the climb uphill. */
export async function undoClimbing(page: Page) {
  await openAct(page, /Undo Machine/);
  await page.keyboard.press(" ");
  await page.keyboard.press(" ");
  await page.getByLabel("What did you end with?").fill("12");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(4200);
}

/** The Undo Machine's 1978 version, told it was wrong twice: the lightning. */
export async function undoStorm(page: Page) {
  await openAct(page, /Undo Machine/);
  await page.getByRole("button", { name: "Run the 1978 version" }).click();
  for (const reply of ["YES", "12", "NO", "50", "NO"]) {
    await page.keyboard.type(reply);
    await page.keyboard.press("Enter");
  }
  await page.waitForTimeout(1300);
}

/** 21 Cards' Show: the first deal, waiting for a column. */
export async function cardsDealt(page: Page) {
  await openAct(page, /21 Cards/);
  await page.keyboard.press(" ");
  await page.getByRole("button", { name: /It’s here/ }).first().waitFor({ timeout: 15_000 });
  await page.waitForTimeout(500);
}

/** 21 Cards' Show to the finale: the middle card risen. */
export async function cardsFinale(page: Page) {
  await cardsDealt(page);
  for (let deal = 0; deal < 3; deal++) {
    await page.getByRole("button", { name: /It’s here/ }).first().waitFor({ timeout: 15_000 });
    await page.keyboard.press("2");
  }
  await page.getByText(/Is that your card\?/).waitFor({ timeout: 15_000 });
  await page.waitForTimeout(800);
}

/** Every act mastered, saved, and the page reloaded: Speed Apprentice opens. */
export async function masterEveryAct(page: Page) {
  const mastered = { showSeen: true, revealSeen: true, lessonsPassed: [], performances: 3, cleanPerformances: 3, mastered: true };
  const acts = Object.fromEntries(["boomerang", "mind-cards", "undo-machine", "twenty-one", "liars-gear"].map((id) => [id, mastered]));
  await page.evaluate(
    (a) => localStorage.setItem("anykey.great-remainder.save", JSON.stringify({ version: 1, data: { magicianChosen: true, settings: { magician: "vesper", hints: "on-request", entry: "dials", pacing: "brisk" }, acts: a } })),
    acts,
  );
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(700);
}

/** A Speed Apprentice round under way. */
export async function speedRound(page: Page) {
  await masterEveryAct(page);
  await page.getByRole("button", { name: /^Speed Apprentice/ }).click();
  await page.getByRole("button", { name: "Start the clock" }).click();
  await page.waitForTimeout(900);
}

/** Perform with the six cards, four of them marked and revealed. */
export async function performCards(page: Page) {
  await toTheMenu(page);
  await page.getByRole("button", { name: /^Perform/ }).click();
  await page.getByRole("tab", { name: "Six cards" }).click();
  for (const key of ["1", "3", "4", "6"]) await page.keyboard.press(key);
  await page.keyboard.press(" ");
  await page.waitForTimeout(1600);
}

/** Always 1089's Show done with 742, the envelope open and its card risen. */
export async function envelopeOpened(page: Page) {
  await openAct(page, /Always 1089/);
  await page.keyboard.press(" ");
  for (const [label, value] of [
    ["Your three-digit number", "742"],
    ["742 written backwards", "247"],
    ["742 take away 247", "495"],
    ["495 written backwards", "594"],
    ["495 add 594", "1089"],
  ]) {
    await page.getByRole("textbox", { name: label }).fill(value);
    await page.keyboard.press("Enter");
  }
  await page.getByText(/One thousand and eighty-nine/).waitFor({ timeout: 15_000 });
  await page.waitForTimeout(600);
}

/** Always 1089's Reveal at the nine differences, each with 9 in the middle. */
export async function nineInTheMiddle(page: Page) {
  await openAct(page, /Always 1089/);
  await page.getByRole("tab", { name: "The Reveal" }).click();
  await page.getByRole("button", { name: /^Next/ }).click();
  await page.waitForTimeout(1600);
}

/** Doomsday's Show for 20 July 1969: named, proved, and the magician asking. */
export async function calendarAnswered(page: Page) {
  await openAct(page, /Doomsday/);
  await page.keyboard.press(" ");
  await page.getByRole("textbox", { name: "Day" }).fill("20");
  await page.getByRole("combobox", { name: "Month" }).selectOption("7");
  await page.getByRole("textbox", { name: "Year" }).fill("1969");
  await page.keyboard.press("Enter");
  await page.getByText("20 July 1969 was a Sunday. Am I right?").waitFor({ timeout: 15_000 });
  await page.waitForTimeout(600);
}

/** Doomsday's Reveal at the year ring, ratcheted on from the anchor. */
export async function calendarYearRing(page: Page) {
  await openAct(page, /Doomsday/);
  await page.getByRole("tab", { name: "The Reveal" }).click();
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: /^Next/ }).click();
  await page.waitForTimeout(3600);
}
