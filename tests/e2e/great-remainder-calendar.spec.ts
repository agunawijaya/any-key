import { expect, test, type Page } from "@playwright/test";
import { trickSteps } from "../../lib/great-remainder/always-1089";
import { MONTHS, WEEKDAYS, weekdayOf } from "../../lib/great-remainder/doomsday";
import { open, seed } from "./helpers";

/*
 * The Great Remainder's acts five and six (prompt 05c), end to end: Always
 * 1089's Show with its honest edge cases (matching ends, the 099 zero), its
 * Reveal and Apprentice; Doomsday's Show, its refusals, Reveal, Apprentice
 * and "A date of your own"; both acts in Speed Apprentice; the ways out.
 * Reduced motion keeps the flourishes short.
 */

const ROUTE = "/great-remainder";
const keyring = { version: 1, data: { unlocked: {}, dailies: {}, levelSeen: 1, hintsDismissed: ["great-remainder"] } };
const settings = { magician: "vesper", hints: "on-request", entry: "dials", pacing: "brisk" };
const returning = { "anykey.keyring.save": keyring, "anykey.great-remainder.save": { version: 1, data: { magicianChosen: true, settings } } };
const mastered = { showSeen: true, revealSeen: true, lessonsPassed: [], performances: 3, cleanPerformances: 3, mastered: true };
const masterOfFiveAndSix = {
  "anykey.keyring.save": keyring,
  "anykey.great-remainder.save": { version: 1, data: { magicianChosen: true, settings, acts: { "always-1089": mastered, doomsday: mastered } } },
};

const pauseMenu = (page: Page) => page.getByRole("group", { name: "Pause menu" });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function openAct(page: Page, act: RegExp) {
  await page.getByRole("button", { name: /^The Show/ }).click();
  await page.getByRole("button", { name: act }).click();
}

/** Types one step of the sums into its box and presses Enter. */
async function chalk(page: Page, label: string | RegExp, value: number | string) {
  await page.getByRole("textbox", { name: label }).fill(String(value));
  await page.keyboard.press("Enter");
}

/** Fills Doomsday's three date boxes. */
async function setDate(page: Page, day: number, month: number, year: number) {
  await page.getByRole("textbox", { name: "Day" }).fill(String(day));
  await page.getByRole("combobox", { name: "Month" }).selectOption(String(month));
  await page.getByRole("textbox", { name: "Year" }).fill(String(year));
}

test.describe("The Great Remainder, acts five and six", () => {
  test("Always 1089 by keyboard: four sums on the slate, the envelope opens, the Reveal, then a lesson", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Always 1089/);
    await page.keyboard.press(" ");
    await chalk(page, "Your three-digit number", 742);
    await chalk(page, "742 written backwards", 247);
    await chalk(page, "742 take away 247", 495);
    await chalk(page, "495 written backwards", 594);
    await chalk(page, "495 add 594", 1089);
    await expect(page.getByText(/One thousand and eighty-nine: written before you chose/)).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /How did you do that/ }).press("Enter");

    await expect(page.getByText(/742 take away 247\. The tens are the same/)).toBeVisible();
    for (let i = 0; i < 5; i++) await page.getByRole("button", { name: /^Next/ }).click();
    await expect(page.getByText(/Compare the outer pair of digits, then the inner pair/)).toBeVisible();
    await page.getByRole("button", { name: /Become my apprentice/ }).click();

    await page.getByRole("button", { name: /Any three digits/ }).click();
    const called = Number(await page.getByLabel(/The audience calls out/).locator("strong").textContent());
    await chalk(page, "Where the sums end", trickSteps(called, 3).total);
    await expect(page.getByRole("status").filter({ hasText: /Right!|Lesson passed/ })).toBeVisible();
  });

  test("Always 1089's honest moments by mouse: matching ends leave nothing, and the zero of 099 is kept", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Always 1089/);
    await page.getByRole("button", { name: /I’m ready/ }).click();
    await chalk(page, "Your three-digit number", 353);
    await chalk(page, "353 written backwards", 353);
    await chalk(page, "353 take away 353", 0);
    await expect(page.getByText(/The trick needs a number whose first and last digits differ/)).toBeVisible();
    await page.getByRole("button", { name: "Another number" }).click();

    await chalk(page, "Your three-digit number", 120);
    await chalk(page, "120 written backwards", 21);
    await chalk(page, "120 take away 021", 99);
    await expect(page.getByText(/so it’s written 099, with a zero in front/)).toBeVisible();
    await chalk(page, "099 written backwards", 99);
    await expect(page.getByRole("status").filter({ hasText: "Keep the zero in front" })).toBeVisible();
    await page.getByRole("button", { name: "Let the chalk do it" }).click();
    await page.getByRole("button", { name: "Let the chalk do it" }).click();
    await expect(page.getByText(/One thousand and eighty-nine/)).toBeVisible({ timeout: 15_000 });
  });

  test("Always 1089's four-digit lesson takes the rule as a hint", async ({ page }) => {
    await seed(page, { ...returning, "anykey.great-remainder.save": { version: 1, data: { magicianChosen: true, settings, acts: { "always-1089": { ...mastered, mastered: false, cleanPerformances: 0 } } } } });
    await open(page, ROUTE);
    await openAct(page, /Always 1089/);
    await page.getByRole("tab", { name: "Apprentice" }).click();
    await page.getByRole("button", { name: /Four digits/ }).click();
    await page.getByRole("button", { name: "Write the rule up" }).click();
    await expect(page.getByRole("list", { name: "The rule" })).toContainText("the inner pair is equal: 10989");
    const called = Number(await page.getByLabel(/The audience calls out/).locator("strong").textContent());
    await chalk(page, "Where the sums end", trickSteps(called, 4).total);
    await expect(page.getByRole("status").filter({ hasText: /Right!|Lesson passed/ })).toBeVisible();
  });

  test("Doomsday by mouse: a date named at once, proved by the rings, then the Reveal and a lesson", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Doomsday/);
    await page.getByRole("button", { name: /I’ve got a date/ }).click();
    await setDate(page, 20, 7, 1969);
    await page.getByRole("button", { name: /Which day was it/ }).click();
    await expect(page.getByText("20 July 1969 was a Sunday. Am I right?")).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /Yes, that’s right/ }).click();
    await page.getByRole("button", { name: /How do you do it/ }).click();

    await expect(page.getByRole("list", { name: "The easy dates" })).toContainText("7/11");
    for (let i = 0; i < 6; i++) await page.getByRole("button", { name: /^Next/ }).click();
    await expect(page.getByText(/Wednesday 2 September was followed by Thursday 14 September/)).toBeVisible();
    await page.getByRole("button", { name: /Become my apprentice/ }).click();

    await page.getByRole("button", { name: /Doomsdays in a known year/ }).click();
    const asked = (await page.getByLabel(/The date asked/).getAttribute("aria-label"))!.replace("The date asked: ", "");
    const [day, monthName, year] = asked.split(" ");
    const month = MONTHS.indexOf(monthName as (typeof MONTHS)[number]) + 1;
    await page.getByRole("button", { name: WEEKDAYS[weekdayOf(Number(year), month, Number(day))] }).click();
    await expect(page.getByRole("status").filter({ hasText: /Right!|Lesson passed/ })).toBeVisible();
  });

  test("Doomsday refuses dates it cannot work out, and says why", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Doomsday/);
    await page.keyboard.press(" ");
    await setDate(page, 29, 2, 1900);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status").filter({ hasText: "1900 had no 29 February" })).toBeVisible();
    await setDate(page, 1, 1, 1500);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status").filter({ hasText: "My rings only turn from 1600 to 2399" })).toBeVisible();
  });

  test("A date of your own: the weekday worked out by keyboard earns Born on a …, and nothing is saved", async ({ page }) => {
    const showSeen = { showSeen: true, revealSeen: false, lessonsPassed: [], performances: 0, cleanPerformances: 0, mastered: false };
    await seed(page, { ...returning, "anykey.great-remainder.save": { version: 1, data: { magicianChosen: true, settings, acts: { doomsday: showSeen } } } });
    await open(page, ROUTE);
    await openAct(page, /Doomsday/);
    await page.getByRole("tab", { name: "Apprentice" }).click();
    await page.getByRole("button", { name: /A date of your own/ }).click();
    await setDate(page, 8, 12, 2026);
    await page.keyboard.press("Enter");
    await page.keyboard.press(String(weekdayOf(2026, 12, 8)));
    await expect(page.getByText(/and you worked it out yourself/)).toBeVisible();
    await expect(page.getByText("Born on a …").first()).toBeVisible();
    const saved = await page.evaluate(() => JSON.stringify(Object.fromEntries(Object.entries(localStorage))));
    expect(saved).not.toContain("2026-12-08");
    expect(saved).not.toMatch(/"day":8|"month":12/);
  });

  test("Speed Apprentice asks both new acts once they are mastered", async ({ page }) => {
    await seed(page, masterOfFiveAndSix);
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Speed Apprentice/ }).click();
    await expect(page.getByText(/Always 1089, Doomsday/)).toBeVisible();
    await page.getByRole("button", { name: "Start the clock" }).click();
    for (let q = 0; q < 2; q++) {
      const act = await page.getByRole("heading", { level: 2 }).textContent();
      if (act === "Doomsday") {
        const label = (await page.getByLabel(/The date asked|The year asked/).getAttribute("aria-label"))!;
        const [day, monthName, year] = label.replace("The date asked: ", "").split(" ");
        const month = MONTHS.indexOf(monthName as (typeof MONTHS)[number]) + 1;
        await page.keyboard.press(String(weekdayOf(Number(year), month, Number(day))));
      } else {
        const called = await page.getByLabel(/The audience calls out/).locator("strong").textContent();
        const asksDifference = await page.getByText("What will the subtraction leave?").isVisible();
        const steps = trickSteps(Number(called), called!.length);
        await chalk(page, asksDifference ? "The difference" : "Where the sums end", asksDifference ? steps.difference : steps.total);
      }
      await expect(page.getByRole("status").filter({ hasText: "Right!" })).toBeVisible();
      await expect(page.getByRole("status").filter({ hasText: "Right!" })).toBeHidden({ timeout: 5_000 });
    }
  });

  test("the ways out: pause menu to the other parts and to the book", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Doomsday/);
    await page.keyboard.press("Escape");
    await expect(pauseMenu(page).getByRole("button", { name: "Doomsday: The Reveal" })).toBeVisible();
    await pauseMenu(page).getByRole("button", { name: "The book of tricks" }).click();
    await expect(page.getByRole("button", { name: /Always 1089/ })).toBeEnabled();
    await page.getByRole("button", { name: /Always 1089/ }).click();
    await page.keyboard.press("Escape");
    await expect(pauseMenu(page).getByRole("button", { name: "Always 1089: The Reveal" })).toBeVisible();
  });
});
