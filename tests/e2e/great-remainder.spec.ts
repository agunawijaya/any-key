import { expect, test, type Page } from "@playwright/test";
import { rebuild } from "../../lib/great-remainder/arithmetic";
import { CORRECTING, readGears } from "../../lib/great-remainder/liar";
import { dailyRiddle } from "../../lib/great-remainder/riddle";
import { setDial } from "./great-remainder-helpers";
import { open, seed } from "./helpers";

/*
 * The Great Remainder, end to end: the stage door, both acts' Show, Reveal
 * and Apprentice track, Mind Duel, the Daily Riddle and 1978 mode, by mouse
 * and by keyboard alone, and every way out. Reduced motion keeps the
 * flourishes short; the tests read the audience's numbers off the page and
 * work the answers out the way the magician does.
 */

const ROUTE = "/great-remainder";

const keyring = { version: 1, data: { unlocked: {}, dailies: {}, levelSeen: 1, hintsDismissed: ["great-remainder"] } };
const settings = { magician: "vesper", hints: "on-request", entry: "dials", pacing: "brisk" };
const returning = { "anykey.keyring.save": keyring, "anykey.great-remainder.save": { version: 1, data: { magicianChosen: true, settings } } };
const firstVisit = { "anykey.keyring.save": keyring };

const pauseMenu = (page: Page) => page.getByRole("group", { name: "Pause menu" });
const results = (page: Page) => page.getByRole("dialog", { name: "Results" });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function openAct(page: Page, act: RegExp) {
  await page.getByRole("button", { name: /^The Show/ }).click();
  await page.getByRole("button", { name: act }).click();
}

const callouts = (page: Page) =>
  page
    .getByLabel(/What the (audience|volunteers) says?/)
    .locator("strong")
    .allTextContents()
    .then((texts) => texts.map(Number));

test.describe("The Great Remainder", () => {
  test("a first visit starts at the stage door; the pick is tonight's magician", async ({ page }) => {
    await seed(page, firstVisit);
    await open(page, ROUTE);
    await expect(page.getByRole("heading", { name: "Who’s on tonight?" })).toBeVisible();
    await page.getByRole("button", { name: /The Old Professor/ }).click();
    await page.getByRole("button", { name: "Raise the curtain" }).click();
    await expect(page.getByText("Tonight: The Old Professor")).toBeVisible();
    // The magician can change any evening, from the menu.
    await page.getByRole("button", { name: "change magician" }).click();
    await page.getByRole("button", { name: /Kit Marigold/ }).click();
    await page.getByRole("button", { name: /Tonight: Kit Marigold/ }).click();
    await expect(page.getByText("Tonight: Kit Marigold")).toBeVisible();
  });

  test("the game menu offers every mode, and Esc goes back to the Hall", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    for (const mode of [/^The Show/, /^Mind Duel/, /^Daily Riddle/, /^1978 mode/]) await expect(page.getByRole("button", { name: mode })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/$/);
  });

  test("Boomerang by mouse: the Show, the Reveal, then a lesson", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Boomerang/);
    await expect(page).toHaveURL(/#play$/);
    await page.getByRole("button", { name: /I’ve got one/ }).click();
    // 73: remainders 1, 3, 3, set with the dials' plus buttons.
    for (const [index, value] of [1, 3, 3].entries()) {
      for (let i = 0; i < value; i++) await page.getByRole("spinbutton").nth(index).locator("button").nth(1).click();
    }
    await page.getByRole("button", { name: /Those are my remainders/ }).click();
    await expect(page.getByText("Your number was 73! Am I right?")).toBeVisible();
    await page.getByRole("button", { name: /Yes, that’s it/ }).click();
    await page.getByRole("button", { name: /How did you do that/ }).click();

    await expect(page.getByRole("heading", { name: "The gear machine" })).toBeVisible();
    await page.getByRole("button", { name: /^Next/ }).click();
    await page.getByRole("button", { name: /^Next/ }).click();
    await page.getByRole("button", { name: "Turn it to 73 for me" }).click();
    await expect(page.getByText("73 turns. Now read the pointers: 1, 3, 3.")).toBeVisible();
    for (let i = 0; i < 4; i++) await page.getByRole("button", { name: /^Next/ }).click();
    await expect(page.getByText(/Chinese remainder theorem/)).toBeVisible();
    await page.getByRole("button", { name: /Become my apprentice/ }).click();

    await page.getByRole("button", { name: /Two gears/ }).click();
    const [a, b] = await callouts(page);
    await page.getByRole("textbox", { name: "The audience's number" }).fill(String(rebuild([a, b], [3, 5])));
    await page.getByRole("button", { name: /Say it/ }).click();
    await expect(page.getByRole("status").filter({ hasText: /Right!/ })).toBeVisible();
  });

  test("Boomerang by keyboard alone, with a refused remainder and a recount", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Boomerang/);
    await page.keyboard.press(" ");
    await setDial(page, 0, 5);
    await expect(page.getByText(/never leaves more than 2/)).toBeVisible();
    await setDial(page, 0, 2);
    await setDial(page, 1, 0);
    await setDial(page, 2, 3);
    await page.keyboard.press("Enter");
    await expect(page.getByText("Your number was 80! Am I right?")).toBeVisible();
    await page.getByRole("button", { name: "No…" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/fingers sometimes slip/)).toBeVisible();
    await page.keyboard.press(" ");
    await expect(page.getByRole("spinbutton")).toHaveCount(3);
  });

  test("The Liar's Gear: the magician names the fibber, and the apprentice can too", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Liar/);
    await page.keyboard.press(" ");
    // 73 is 1, 3, 3, 7, 8 by 3, 5, 7, 11 and 13; the 7-gear's volunteer says 5.
    for (const [index, value] of [1, 3, 5, 7, 8].entries()) await setDial(page, index, value);
    await page.getByRole("button", { name: /volunteers are ready/ }).click();
    await expect(page.getByText(/Caught you! The volunteer with the 7-gear said 5/)).toBeVisible();
    await page.getByRole("button", { name: "Spot on!" }).click();
    await page.getByRole("button", { name: /How did you know/ }).click();
    for (let i = 0; i < 4; i++) await page.getByRole("button", { name: /^Next/ }).click();
    await page.getByRole("button", { name: /Become my apprentice/ }).click();

    await page.getByRole("button", { name: /Name the liar/ }).click();
    const said = await callouts(page);
    const reading = readGears(said, CORRECTING);
    if (reading.kind === "caught") {
      await page.getByRole("radio", { name: `by ${CORRECTING[reading.gear]}` }).check();
      await page.getByRole("textbox", { name: "The true number" }).fill(String(reading.number));
    } else if (reading.kind === "honest") {
      await page.getByRole("radio", { name: "Nobody" }).check();
      await page.getByRole("textbox", { name: "The true number" }).fill(String(reading.number));
    }
    await page.getByRole("button", { name: /Accuse/ }).click();
    await expect(page.getByRole("status").filter({ hasText: /Caught them|honest crowd|Lesson passed/ })).toBeVisible();
  });

  test("Mind Duel by keyboard: ask by 5, 7, 8 and 9, name it, then the next number and out", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Mind Duel/ }).click();
    await page.getByRole("button", { name: /Grand Master/ }).click();
    await page.getByRole("button", { name: "Deal me in" }).click();
    for (const key of ["5", "7", "8", "9"]) await page.keyboard.press(key);
    const remainders = await Promise.all(
      [5, 7, 8, 9].map(async (d) => Number((await page.getByRole("button", { name: new RegExp(`^By ${d}: remainder`) }).getAttribute("aria-label"))!.split(" ").pop())),
    );
    const secret = rebuild(remainders, [5, 7, 8, 9]) || 2520;
    await page.keyboard.press("n");
    await page.keyboard.type(String(secret));
    await page.keyboard.press("Enter");
    await expect(results(page).getByRole("heading", { name: "Mind read!" })).toBeVisible();
    await page.keyboard.press("r");
    await expect(page.getByLabel("5 cards left")).toBeVisible();
    await page.keyboard.press("Escape");
    await pauseMenu(page).getByRole("button", { name: "Game menu" }).click();
    await expect(page.getByRole("button", { name: "Deal me in" })).toBeVisible();
  });

  test("the Daily Riddle, solved and shared", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Daily Riddle/ }).click();
    const riddle = dailyRiddle();
    await page.getByRole("textbox", { name: /How many/ }).fill(String(riddle.answer));
    await page.keyboard.press("Enter");
    await expect(results(page).getByRole("heading", { name: "Riddle solved!" })).toBeVisible();
    await expect(results(page).getByRole("button", { name: "Share" })).toBeVisible();
    await results(page)
      .getByRole("button", { name: /Game menu/ })
      .click();
    await expect(page.getByRole("button", { name: /^Daily Riddle/ })).toContainText(/Solved in 1/);
  });

  test("1978 mode keeps its quirks, and Esc is the only way out", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^1978 mode/ }).click();
    const reply = async (text: string) => {
      await page.keyboard.type(text);
      await page.keyboard.press("Enter");
    };
    await reply("0");
    await reply("5");
    await reply("0");
    await expect(page.getByText("I SAY YOUR NUMBER WAS 105. AM I RIGHT")).toBeVisible({ timeout: 5000 });
    await reply("yes");
    await expect(page.getByText(/'yes'\? I ONLY KNOW TWO WORDS/)).toBeVisible();
    await reply("NO");
    await expect(page.getByText("THEN YOUR SUMS MUST BE WRONG. CHECK THEM.")).toBeVisible();
    await page.keyboard.press("Escape");
    await pauseMenu(page).getByRole("button", { name: "Back to the Hall" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("ways out of an act: the pause menu, and the browser's Back button", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Boomerang/);
    await page.keyboard.press("Escape");
    await expect(pauseMenu(page).getByRole("button", { name: "Resume" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(pauseMenu(page)).toHaveCount(0);
    await page.goBack();
    await expect(page.getByRole("button", { name: /^The Show/ })).toBeVisible();
    await openAct(page, /Boomerang/);
    await page.getByRole("button", { name: "Pause", exact: true }).click();
    await pauseMenu(page).getByRole("button", { name: "Game menu" }).click();
    await expect(page.getByRole("button", { name: /^Mind Duel/ })).toBeVisible();
  });
});
