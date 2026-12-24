import { expect, test, type Page } from "@playwright/test";
import { evaluate } from "../../lib/wombats/numbers";

/*
 * Wombats & Other Problems end to end: a whole Story Time by mouse and one
 * by keyboard, solved through the guided walk (so the tests never need to
 * know an answer in advance), three wrong answers handing over to the walk,
 * the worked solution, the Daily Story with its share card, Practice, the
 * Sticker Album, the 1981 screen, and every way out. Each test starts from
 * empty storage.
 */

async function open(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("anykey.motion", "reduce");
    } catch {}
  });
  await page.goto("/wombats");
  await expect(page.getByRole("heading", { name: /Wombats/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /^Story Time/ })).toBeEnabled();
  await page.waitForTimeout(400);
}

const walkStep = (page: Page) => page.getByText(/^Step \d+ of \d+$/);

/**
 * Finishes the guided walk on the current page: each choice stage is tried
 * option by option until it moves on (wrong ones are struck out), and each
 * "Work it out" is computed from the arithmetic it shows.
 */
async function finishWalk(page: Page, by: "mouse" | "keyboard") {
  for (let guard = 0; guard < 40; guard++) {
    if (await page.getByRole("button", { name: /Turn the page|Close the book/ }).isVisible()) return;
    const prompt = page.locator("h3");
    const text = (await prompt.innerText()).trim();
    const work = text.match(/^Work it out: (.+)$/);
    if (work) {
      const value = evaluate(work[1]);
      const input = page.getByLabel(/^The value of/);
      // Six figures, so a tiny value (1.5 × 10⁻⁵) isn't rounded away.
      await input.fill(String(Number(value.toPrecision(6))));
      if (by === "keyboard") await input.press("Enter");
      else await page.getByRole("button", { name: /^Check/ }).click();
      await page.waitForTimeout(150);
      continue;
    }
    const options = page.locator('[role="group"] button:not([disabled])');
    const count = await options.count();
    if (!count) {
      await page.waitForTimeout(150);
      continue;
    }
    if (by === "keyboard") {
      // Letters pick choices in order; the first one still open is tried.
      await options.first().focus();
      await page.keyboard.press("Enter");
    } else await options.first().click();
    await page.waitForTimeout(120);
  }
  throw new Error("the walk did not finish");
}

async function playPageThroughWalk(page: Page, by: "mouse" | "keyboard") {
  if (by === "keyboard") {
    await page.locator("body").click({ position: { x: 5, y: 300 } });
    await page.keyboard.press("w");
  } else await page.getByRole("button", { name: /Walk me through it/ }).click();
  await expect(walkStep(page)).toBeVisible();
  await finishWalk(page, by);
  const next = page.getByRole("button", { name: /Turn the page|Close the book/ });
  if (by === "keyboard") {
    await expect(next).toBeFocused();
    await page.keyboard.press("Enter");
  } else await next.click();
}

test("the game menu offers every mode and the way back to the Hall", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("button", { name: /Back to the Hall/ })).toBeVisible();
  for (const mode of [/^Story Time/, /^Practice/, /Daily Story/, /Sticker Album/, /^1981/]) await expect(page.getByRole("button", { name: mode })).toBeVisible();
});

test("a whole Story Time by mouse, every page through the guided walk, ends on the inventory", async ({ page }) => {
  test.setTimeout(240_000);
  await open(page);
  await page.getByRole("button", { name: /^Story Time/ }).click();
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(new RegExp(`page ${i + 1} of 10`))).toBeVisible();
    await playPageThroughWalk(page, "mouse");
  }
  await expect(page.getByText(/inventory|WELL DONE/).first()).toBeVisible();
  await expect(page.getByText(/walked through it/).first()).toBeVisible();
  await expect(page.getByRole("button", { name: /Another story/ })).toBeVisible();
});

for (const level of ["High School", "University"]) {
  test(`${level} pages play through the guided walk, algebra lines and all`, async ({ page }) => {
    test.setTimeout(240_000);
    await open(page);
    // The radio sits under its styled label, so the label is what a player clicks.
    await page.getByRole("group", { name: "Level" }).getByText(level, { exact: true }).click();
    await expect(page.getByRole("radio", { name: new RegExp(`^${level}`) })).toBeChecked();
    await page.getByRole("button", { name: /^Story Time/ }).click();
    for (let i = 0; i < 3; i++) {
      await expect(page.getByText(new RegExp(`page ${i + 1} of 10`))).toBeVisible();
      await expect(page.locator("svg[role=img]").first()).toBeVisible();
      await playPageThroughWalk(page, "mouse");
    }
    await expect(page.getByText(/page 4 of 10/)).toBeVisible();
  });
}

test("a Story Time by keyboard alone", async ({ page }) => {
  test.setTimeout(240_000);
  await open(page);
  await page.getByRole("button", { name: /^Story Time/ }).focus();
  await page.keyboard.press("Enter");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByText(new RegExp(`page ${i + 1} of 10`))).toBeVisible();
    await playPageThroughWalk(page, "keyboard");
  }
  await expect(page.getByRole("button", { name: /Another story/ })).toBeVisible();
  await page.keyboard.press("r");
  await expect(page.getByText(/page 1 of 10/)).toBeVisible();
});

test("three wrong answers hand over to the walk, and the worked solution follows", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Story Time/ }).click();
  const answer = page.getByLabel("Your answer");
  for (let i = 0; i < 3; i++) {
    await answer.fill("123456789");
    await answer.press("Enter");
    await page.waitForTimeout(150);
  }
  await expect(walkStep(page)).toBeVisible();
  await expect(page.getByText(/three tries/i)).toBeVisible();
  await finishWalk(page, "mouse");
  await expect(page.getByText(/The answer is/)).toBeVisible();
  await expect(page.getByText(/The idea/)).toBeVisible();
});

test("Show me gives the worked solution after a wrong try", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Story Time/ }).click();
  await page.getByLabel("Your answer").fill("123456789");
  await page.getByLabel("Your answer").press("Enter");
  await page.getByRole("button", { name: "Show me" }).click();
  await expect(page.getByText("Here's how it goes.")).toBeVisible();
  await expect(page.locator("ol li").first()).toBeVisible();
});

test("the Daily Story: five pages, then a share card", async ({ page }) => {
  test.setTimeout(180_000);
  await open(page);
  await page.getByRole("button", { name: /Daily Story/ }).click();
  await page.getByRole("button", { name: /Open today's story/ }).click();
  for (let i = 0; i < 5; i++) {
    await expect(page.getByText(new RegExp(`page ${i + 1} of 5`))).toBeVisible();
    await page.getByLabel("Your answer").fill("123456789");
    await page.getByLabel("Your answer").press("Enter");
    await page.getByRole("button", { name: "Show me" }).click();
    await page.getByRole("button", { name: /Turn the page|Close the book/ }).click();
  }
  await expect(page.getByRole("button", { name: /Share today's story/ })).toBeVisible();
});

test("Practice runs on chosen topics until it is finished from the pause menu", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Practice/ }).click();
  await page.getByText("Money and change").click();
  await page.getByRole("button", { name: "Start practising" }).click();
  await expect(page.getByText(/page 1$/)).toBeVisible();
  await playPageThroughWalk(page, "mouse");
  await expect(page.getByText(/page 2$/)).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /Finish practice/ }).click();
  await expect(page.getByText(/Practice · 1 page/)).toBeVisible();
});

test("the Sticker Album turns its pages", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /Sticker Album/ }).click();
  await expect(page.getByRole("heading", { name: "From 1981" })).toBeVisible();
  await page.getByRole("button", { name: "Next pages" }).click();
  await expect(page.getByRole("heading", { name: "The Building Site" })).toBeVisible();
  await page.getByRole("button", { name: "Back to the contents" }).click();
  await expect(page.getByRole("button", { name: /^Story Time/ })).toBeVisible();
});

test("the 1981 screen takes the program's keys and pauses with Esc", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^1981/ }).click();
  await page.waitForTimeout(800);
  await page.keyboard.press("0");
  await page.waitForTimeout(300);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(500);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: /Game menu/ }).click();
  await expect(page.getByRole("button", { name: /^Story Time/ })).toBeVisible();
});

test("every way out: Esc on the menu goes to the Hall; mid-story, Back asks first", async ({ page }) => {
  await open(page);
  await page.getByRole("button", { name: /^Story Time/ }).click();
  await playPageThroughWalk(page, "mouse");
  await page.goBack();
  await expect(page.getByText(/Leave this story\?/)).toBeVisible();
  await page.getByRole("button", { name: "Keep playing" }).click();
  // Staying lands on the pause menu, the round still there behind it.
  await expect(page.getByText(/page 2 of 10/)).toBeVisible();
  await page.getByRole("button", { name: /Game menu/ }).click();
  await page.getByRole("button", { name: "Leave" }).click();
  await expect(page.getByRole("button", { name: /^Story Time/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/$/);
});
