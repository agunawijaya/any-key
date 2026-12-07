import { expect, test, type Page } from "@playwright/test";
import { open, pauseItems, seed } from "./helpers";
import { announced, lever, quiet, results, ROUTE, solveWithHints } from "./flipwire-helpers";

/*
 * Flipwire, end to end: every mode by mouse and by keyboard alone, the
 * notebook and pencil marks, undo and reset, the 1970s terminal, settings,
 * records and every way out. Reduced motion keeps the celebrations short.
 */

const pauseMenu = (page: Page) => page.getByRole("dialog", { name: "Paused" });
const notebook = (page: Page) => page.getByRole("complementary", { name: "Notebook" });

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(page, quiet);
});

test.describe("Flipwire", () => {
  test("the game menu offers every mode, and Esc goes back to the Hall", async ({ page }) => {
    await open(page, ROUTE);
    await expect(page.getByRole("banner").getByRole("button", { name: "Back to the Hall" })).toBeVisible();
    for (const mode of [/^Classic Wiring/, /^Light Boards/, /^Daily Wiring/, /^1970s mode/, /^Records$/, /^Game settings$/]) await expect(page.getByRole("button", { name: mode })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/$/);
  });

  test("Classic Wiring by keyboard: presses are logged, undo and reset work, the pause menu has its order", async ({ page }) => {
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Classic Wiring/ }).focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("toolbar", { name: "Board controls" })).toBeVisible();
    await page.keyboard.press("3");
    await expect(announced(page)).toContainText("Switch 3");
    await page.keyboard.press("7");
    await expect(notebook(page).getByRole("listitem")).toHaveCount(2);
    await page.keyboard.press("z");
    await expect(announced(page)).toContainText("The press still counts");
    await page.keyboard.press("r");
    await expect(announced(page)).toContainText("All lamps back to the start");
    // Arrows and Enter press too.
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(announced(page)).toContainText("Switch 2");

    await page.keyboard.press("Escape");
    await expect(pauseMenu(page)).toBeVisible();
    expect(await pauseItems(page)).toEqual(["Resume", "Undo the last press", "Reset the lamps", "New board", "Board style", "How to play", "Settings", "Game menu", "Back to the Hall"]);
    await pauseMenu(page).getByRole("button", { name: /^Game menu/ }).click();
    await page.getByRole("button", { name: "Leave" }).click();
    await expect(page.getByRole("button", { name: /^Classic Wiring/ })).toBeVisible();
  });

  test("Classic Wiring by mouse: click levers, drag a pencil line, start a new board", async ({ page }) => {
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Classic Wiring/ }).click();
    await lever(page, "1").click();
    await expect(announced(page)).toContainText("Switch 1");
    const from = (await lever(page, "2").boundingBox())!;
    const to = (await lever(page, "6").boundingBox())!;
    await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x + from.width / 2 + 40, from.y + from.height * 0.5, { steps: 4 });
    await page.mouse.move(to.x + to.width / 2, to.y + to.height * 0.5, { steps: 6 });
    await page.mouse.up();
    await expect(notebook(page)).toContainText("2 lights 6?");
    // Pencil by keys: M, then two levers.
    await page.keyboard.press("m");
    await page.keyboard.press("4");
    await page.keyboard.press("9");
    await expect(notebook(page)).toContainText("4 lights 9?");
    await page.getByRole("button", { name: /^New board/ }).click();
    await page.getByRole("button", { name: "New board", exact: true }).last().click();
    await expect(notebook(page)).toContainText("Press a lever");
  });

  test("a Light Board solved with hints shows its results, and R plays it again", async ({ page }) => {
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Light Boards/ }).click();
    await page.getByRole("button", { name: /Five in a Row/ }).click();
    await solveWithHints(page, (label) => page.keyboard.press(label));
    await expect(results(page)).toBeVisible();
    await expect(results(page)).toContainText("Five in a Row, lit");
    await page.keyboard.press("r");
    await expect(results(page)).toBeHidden();
    await expect(page.getByRole("toolbar", { name: "Board controls" })).toBeVisible();
  });

  test("a grid Light Board by arrows and Enter, then H goes to the Hall from the results", async ({ page }) => {
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Light Boards/ }).click();
    await page.getByRole("button", { name: /Noughts/ }).click();
    await page.keyboard.press("ArrowRight");
    let at = "A1";
    // Walk the cursor to each hinted key: rows are letters, columns numbers.
    await solveWithHints(page, async (label) => {
      const dy = label.charCodeAt(0) - at.charCodeAt(0);
      const dx = Number(label.slice(1)) - Number(at.slice(1));
      for (let i = 0; i < Math.abs(dx); i++) await page.keyboard.press(dx > 0 ? "ArrowRight" : "ArrowLeft");
      for (let i = 0; i < Math.abs(dy); i++) await page.keyboard.press(dy > 0 ? "ArrowDown" : "ArrowUp");
      await page.keyboard.press("Enter");
      at = label;
    });
    await expect(results(page)).toBeVisible();
    await page.keyboard.press("h");
    await expect(page).toHaveURL(/\/$/);
  });

  test("the Daily has no undo, and browser Back mid-board asks first", async ({ page }) => {
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Daily Wiring/ }).click();
    await expect(page.getByRole("toolbar", { name: "Board controls" })).toBeVisible();
    await expect(page.getByRole("button", { name: /^Undo/ })).toHaveCount(0);
    await page.keyboard.press("5");
    await page.goBack();
    await expect(page.getByRole("button", { name: "Keep playing" })).toBeVisible();
    await page.getByRole("button", { name: "Keep playing" }).click();
    await expect(page.getByRole("toolbar", { name: "Board controls" })).toBeVisible();
  });

  test("1970s mode refuses fractions and turns a negative number into a joke", async ({ page }) => {
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^1970s mode/ }).click();
    const input = page.getByRole("textbox", { name: "WHICH NUMBER?" });
    await input.fill("2.5");
    await input.press("Enter");
    await expect(page.getByText("NOT A POSITION I KNOW")).toBeVisible();
    await input.fill("-1");
    await input.press("Enter");
    await expect(page.getByText("?SUBSCRIPT OUT OF RANGE IN 400")).toBeVisible();
    await input.fill("4");
    await input.press("Enter");
    await page.getByRole("button", { name: "← Game menu" }).click();
    await page.getByRole("button", { name: "Leave" }).click();
    await expect(page.getByRole("button", { name: /^1970s mode/ })).toBeVisible();
  });

  test("Hidden Circuits: chapter one is open, a lit board keeps its notebook, later chapters wait", async ({ page }) => {
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Hidden Circuits/ }).click();
    await expect(page.getByRole("button", { name: /2\.1 Odd One Out/ })).toBeDisabled();
    await page.getByRole("button", { name: /1\.1 Hello, Neighbour/ }).click();
    await page.keyboard.press("m");
    await page.keyboard.press("2");
    await page.keyboard.press("4");
    for (const key of ["1", "3", "5"]) await page.keyboard.press(key);
    await expect(results(page)).toBeVisible();
    await expect(results(page)).toContainText("3 of 6 hidden wires traced");
    const save = await page.evaluate(() => localStorage.getItem("anykey.flipwire.save"));
    expect(save).toContain("main:0>1");
    // Play it again: the wires proven last time are already drawn, the hunch is still pencilled.
    await page.keyboard.press("r");
    await expect(notebook(page)).toContainText("2 lights 4?");
    await page.keyboard.press("Escape");
    await pauseMenu(page).getByRole("button", { name: /^Game menu/ }).click();
    await page.getByRole("button", { name: /^Hidden Circuits/ }).click();
    await page.getByRole("button", { name: "Circuit diagram" }).first().click();
    await expect(page.getByText("3 of 6 hidden wires traced")).toBeVisible();
  });

  test("the board's style can be changed mid-puzzle, and the board stays exactly as it was", async ({ page }) => {
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Classic Wiring/ }).click();
    for (const key of ["2", "5", "9"]) await page.keyboard.press(key);
    const lampsIn = async () => page.locator("svg[aria-label] [data-switch]").evaluateAll((nodes) => [...new Map(nodes.map((n) => [n.getAttribute("data-switch"), n.getAttribute("data-lit")])).entries()].sort());
    const before = await lampsIn();
    const label = await page.locator("main svg[aria-label]").first().getAttribute("aria-label");
    for (const style of ["Neon Tubes", "Paper Lanterns", "Glow Sea", "Brass Switchboard"]) {
      await page.keyboard.press("Escape");
      await pauseMenu(page).getByRole("button", { name: "Board style" }).click();
      await page.locator("label", { has: page.getByRole("radio", { name: new RegExp(style) }) }).click();
      await page.getByRole("button", { name: "Back to the board" }).click();
      expect(await lampsIn()).toEqual(before);
      expect((await page.locator("main svg[aria-label]").first().getAttribute("aria-label"))?.match(/\d+ presses/)?.[0]).toBe(label?.match(/\d+ presses/)?.[0]);
    }
    await expect(notebook(page).getByRole("listitem")).toHaveCount(3);
  });

  test("settings change the notebook and the records open", async ({ page }) => {
    await open(page, ROUTE);
    await page.getByRole("button", { name: /^Game settings/ }).click();
    for (const style of [/Brass Switchboard/, /Neon Tubes/, /Paper Lanterns/, /Glow Sea/]) await expect(page.getByRole("radio", { name: style })).toBeEnabled();
    await page.locator("label", { has: page.getByRole("radio", { name: /Paper Lanterns/ }) }).click();
    await page.locator("label", { has: page.getByRole("radio", { name: "Draw nothing" }) }).click();
    await page.getByRole("button", { name: "← Game menu" }).click();
    const save = await page.evaluate(() => localStorage.getItem("anykey.flipwire.save"));
    expect(save).toContain('"autoMark":"off"');
    expect(save).toContain('"style":"lanterns"');
    await page.getByRole("button", { name: /^Records/ }).click();
    await expect(page.getByRole("heading", { name: "Records" })).toBeVisible();
    await page.getByRole("button", { name: "← Game menu" }).click();
    await expect(page.getByRole("button", { name: /^Classic Wiring/ })).toBeVisible();
  });
});
