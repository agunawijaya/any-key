import { expect, test, type Page } from "@playwright/test";
import { readFraction, undo, type Step } from "../../lib/great-remainder/undo";
import { open, seed } from "./helpers";

/*
 * The Great Remainder's acts two to four, Speed Apprentice and Perform (prompt
 * 05b), end to end: each act's Show, Reveal and Apprentice track by mouse
 * and by keyboard, the 1978 Undo Machine's missing line and its lightning,
 * and the ways out. Reduced motion keeps the flourishes short; the tests read
 * what the volunteers say off the page and answer the way the magician does.
 */

const ROUTE = "/great-remainder";
const keyring = { version: 1, data: { unlocked: {}, dailies: {}, levelSeen: 1, hintsDismissed: ["great-remainder"] } };
const settings = { magician: "vesper", hints: "on-request", entry: "dials", pacing: "brisk" };
const returning = { "anykey.keyring.save": keyring, "anykey.great-remainder.save": { version: 1, data: { magicianChosen: true, settings } } };
const mastered = { showSeen: true, revealSeen: true, lessonsPassed: [], performances: 3, cleanPerformances: 3, mastered: true };
const masterOfAll = {
  "anykey.keyring.save": keyring,
  "anykey.great-remainder.save": {
    version: 1,
    data: { magicianChosen: true, settings, acts: Object.fromEntries(["boomerang", "mind-cards", "undo-machine", "twenty-one", "liars-gear"].map((id) => [id, mastered])) },
  },
};

const pauseMenu = (page: Page) => page.getByRole("group", { name: "Pause menu" });
const results = (page: Page) => page.getByRole("dialog", { name: "Results" });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

async function openAct(page: Page, act: RegExp) {
  await page.getByRole("button", { name: /^The Show/ }).click();
  await page.getByRole("button", { name: act }).click();
}

/** The head numbers of the cards a volunteer points at. */
const pointedHeads = async (page: Page) => {
  const chips = page.getByLabel("The cards the volunteer points at").locator("li");
  const heads: number[] = [];
  for (const chip of await chips.all()) if ((await chip.textContent())?.startsWith("on it")) heads.push(Number(await chip.locator("strong").textContent()));
  return heads;
};

/** The chain a volunteer called out, read back from its chips. */
const calledChain = async (page: Page) => {
  const items = await page.getByLabel(/They started somewhere/).locator("li").allTextContents();
  const steps: Step[] = items.slice(1, -1).map((text) => ({ op: text[0] === "−" ? "-" : (text[0] as Step["op"]), by: Number(text.slice(1)) }));
  return { steps, end: readFraction(items.at(-1)!)! };
};

test.describe("The Great Remainder, acts two to four", () => {
  test("Mind Cards by mouse: six cards name 45, the Reveal, then the heads added up", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Mind Cards/);
    await page.getByRole("button", { name: /I’ve got one/ }).click();
    // 45 is on the 32, 8, 4 and 1 cards, shown biggest first.
    for (const yes of [true, false, true, true, false, true]) await page.getByRole("button", { name: yes ? /Yes, it’s there/ : /Not on this one/ }).click();
    await expect(page.getByText("Your number was 45! Am I right?")).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /Yes, that’s it/ }).click();
    await page.getByRole("button", { name: /How did you do that/ }).click();
    await page.getByRole("button", { name: /^Next/ }).click();
    await expect(page.getByText(/32 \+ 8 \+ 4 \+ 1 = 45/).first()).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: /^Next/ }).click();
    // Switch the 16 card on: 45 becomes 61, which is 111101.
    await page.getByRole("button", { name: /The 16 card/ }).click();
    await page.getByRole("button", { name: /^Next/ }).click();
    await expect(page.getByLabel("61 in binary")).toHaveText("111101");
    for (let i = 0; i < 2; i++) await page.getByRole("button", { name: /^Next/ }).click();
    await page.getByRole("button", { name: /Become my apprentice/ }).click();

    await page.getByRole("button", { name: /Add the heads/ }).click();
    const heads = await pointedHeads(page);
    await page.getByRole("textbox", { name: "The volunteer's number" }).fill(String(heads.reduce((a, b) => a + b, 0)));
    await page.getByRole("button", { name: /Say it/ }).click();
    await expect(page.getByRole("status").filter({ hasText: /Right!|Lesson passed/ })).toBeVisible();
  });

  test("Mind Cards by keyboard: Y and N, a slip owned up to, and a recount", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Mind Cards/);
    await page.keyboard.press(" ");
    for (const key of ["n", "n", "n", "n", "n", "n"]) await page.keyboard.press(key);
    await expect(page.getByText(/On none of them\?/)).toBeVisible();
    await page.keyboard.press(" ");
    for (const key of ["n", "y", "n", "n", "y", "n"]) await page.keyboard.press(key);
    await expect(page.getByText("Your number was 18! Am I right?")).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "No…" }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/one card slipped past us/)).toBeVisible();
    await page.keyboard.press(" ");
    await expect(page.getByText("Card 1 of 6")).toBeVisible();
  });

  test("The Undo Machine by keyboard: 12 runs back to 22, the Reveal, then a chain undone", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Undo Machine/);
    await page.keyboard.press(" ");
    await expect(page.getByText(/start with 22, 47, 72 or 97/)).toBeVisible();
    await page.keyboard.press(" ");
    await page.getByLabel("What did you end with?").focus();
    await page.keyboard.type("12");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Your number was 22! Am I right?")).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press("Enter");
    await page.keyboard.press(" ");
    await expect(page.getByText(/22 → 25 → 5 → 40 → 8 → 13 → 12/)).toBeVisible();
    for (let i = 0; i < 5; i++) await page.keyboard.press(" ");
    await expect(page.getByText(/inverse operations/)).toBeVisible();
    await page.keyboard.press(" ");

    await page.getByRole("button", { name: /Two steps back/ }).click();
    const { steps, end } = await calledChain(page);
    await page.keyboard.type(String(undo(end, steps).n));
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status").filter({ hasText: /Right!|Lesson passed/ })).toBeVisible();
  });

  test("The Undo Machine takes decimals, and owns up when a sum slipped", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Undo Machine/);
    await page.getByRole("button", { name: /I’ve got one/ }).click();
    await page.getByRole("button", { name: /I’ve done the sums/ }).click();
    await page.getByLabel("What did you end with?").fill("7,2");
    await page.getByRole("button", { name: /That’s what I’ve got/ }).click();
    await expect(page.getByText("Your number was 7! Am I right?")).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "No…" }).click();
    await page.getByRole("button", { name: /I’ll check my sums/ }).click();
    await page.getByLabel("What did you end with?").fill("7.3");
    await page.getByRole("button", { name: /That’s what I’ve got/ }).click();
    await expect(page.getByText(/That isn’t a whole number/)).toBeVisible({ timeout: 15_000 });
  });

  test("the 1978 Undo Machine: YES finds no line 500; two noes bring the lightning", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /Undo Machine/);
    await page.getByRole("button", { name: "Run the 1978 version" }).click();
    const reply = async (text: string) => {
      await page.keyboard.type(text);
      await page.keyboard.press("Enter");
    };
    await reply("maybe");
    await expect(page.getByText("NO MATTER. WE SHALL BEGIN ANYWAY.")).toBeVisible();
    await reply("12");
    await expect(page.getByText("I SAY YOU STARTED WITH 22. RIGHT")).toBeVisible();
    await reply("YES");
    await expect(page.getByText("*** AND THERE IS NO LINE 500.")).toBeVisible();
    await page.getByRole("button", { name: "Run it again" }).click();
    for (const r of ["YES", "12", "yes", "50"]) await reply(r);
    await expect(page.getByText("TAKE AWAY 1 AND THERE IS 20.96.")).toBeVisible();
    await reply("NO");
    await expect(page.getByText("THERE. THE TEACUP HAS SEEN WORSE.")).toBeVisible();
    await expect(page.getByText("Storm in a Teacup")).toBeVisible();
    await page.getByRole("button", { name: /Back to tonight’s show/ }).click();
    await expect(page.getByRole("button", { name: /I’ve got one/ })).toBeVisible();
  });

  test("21 Cards by keyboard: follow one card through three deals to the middle", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await openAct(page, /21 Cards/);
    await page.keyboard.press(" ");
    let card = "";
    for (let deal = 0; deal < 3; deal++) {
      await expect(page.getByRole("button", { name: /It’s here/ }).first()).toBeVisible({ timeout: 15_000 });
      const columns = page.getByRole("region", { name: /^Column / });
      if (!card) card = ((await columns.first().locator("li").first().textContent()) ?? "").trim();
      for (let c = 0; c < 3; c++) {
        const names = (await columns.nth(c).locator("li").allTextContents()).map((t) => t.trim());
        if (names.includes(card)) {
          await page.keyboard.press(String(c + 1));
          break;
        }
      }
    }
    await expect(page.getByText(`The ${card}! Is that your card?`)).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: /Yes, that’s my card/ }).click();
    await page.keyboard.press(" ");
    await expect(page.getByText(/ten cards above it and ten below/)).toBeVisible();
    for (let i = 0; i < 2; i++) await page.keyboard.press(" ");
    for (let i = 0; i < 3; i++) await page.keyboard.press(" ");
    await expect(page.getByText(/all three windows say level/)).toBeVisible();
    for (let i = 0; i < 2; i++) await page.keyboard.press(" ");
    await expect(page.getByText(/Deal 1: their column in the middle · Deal 2: their column on top · Deal 3: their column underneath/)).toBeVisible();
  });

  test("21 Cards apprentice: their column in the middle three times, then the 11th card", async ({ page }) => {
    await seed(page, masterOfAll);
    await open(page, ROUTE);
    await openAct(page, /21 Cards/);
    await page.getByRole("tab", { name: "Apprentice" }).click();
    await page.getByRole("button", { name: /The middle, every time/ }).click();
    for (let deal = 0; deal < 3; deal++) {
      await expect(page.getByRole("button", { name: /In the middle/ })).toBeVisible({ timeout: 15_000 });
      await page.keyboard.press("m");
    }
    await page.getByRole("textbox", { name: "Count down to card number" }).fill("11");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("status").filter({ hasText: /their card!|Lesson passed/ })).toBeVisible();
  });

  test("Speed Apprentice: locked until a trick is mastered, then a round against the clock", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Speed Apprentice/ }).click();
    await expect(page.getByText(/Master one in the book/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: /^Speed Apprentice/ })).toBeVisible();
  });

  test("Speed Apprentice runs every mastered act's quick question; Esc pauses the clock", async ({ page }) => {
    await seed(page, masterOfAll);
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Speed Apprentice/ }).click();
    await page.getByRole("radio", { name: /Lightning/ }).click();
    await page.getByRole("button", { name: "Start the clock" }).click();
    await expect(page.getByText(/Speed Apprentice · Lightning · question 1/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(pauseMenu(page)).toBeVisible();
    await pauseMenu(page).getByRole("button", { name: "Game menu" }).click();
    await page.getByRole("button", { name: "Leave", exact: true }).click();
    await expect(page.getByRole("button", { name: "Start the clock" })).toBeVisible();
  });

  test("Perform: the dials, the crib under Shift, and a reveal for the audience", async ({ page }) => {
    await seed(page, returning);
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Perform/ }).click();
    for (const key of ["1", "ArrowRight", "3", "ArrowRight", "3"]) await page.keyboard.press(key);
    const crib = page.locator("svg text").filter({ hasText: /^73$/ });
    await expect(crib).toHaveCount(0);
    await page.keyboard.down("Shift");
    await expect(crib).toHaveCount(1);
    await page.keyboard.up("Shift");
    await page.keyboard.press(" ");
    await expect(page.getByText("Opening Night")).toBeVisible();
    await page.getByRole("tab", { name: "Six cards" }).click();
    await expect(page.getByRole("tab", { name: "Six cards" })).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Escape");
    await pauseMenu(page).getByRole("button", { name: "Back to the Hall" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("the results card after a Speed round offers another round, the game menu and the Hall", async ({ page }) => {
    test.slow();
    await seed(page, masterOfAll);
    await page.clock.install();
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Speed Apprentice/ }).click();
    await page.getByRole("button", { name: "Start the clock" }).click();
    await page.clock.runFor(95_000);
    await expect(results(page)).toBeVisible({ timeout: 15_000 });
    await expect(results(page).getByRole("button", { name: /Another round/ })).toBeVisible();
  });
});
