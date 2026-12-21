import { expect, type Page } from "@playwright/test";
import { quietKeyring } from "./helpers";

/* Sol y Sombra's test helpers, shared by its end-to-end tests and the screenshots. */

export const ROUTE = "/sol-y-sombra";
export const SAVE_KEY = "anykey.sol-y-sombra.save";

/**
 * Afternoons that go a known way when the passes are veronica, veronica,
 * outside, veronica, veronica (getting up after a goring) and then the
 * finish over the horns (found with the engine, `lib/sol-y-sombra/corrida.ts`).
 */
export const SEEDS = {
  /** No goring; the bull rests at the first try; carried out on shoulders. */
  shoulders: "t0",
  /** No goring; a lap of honour. */
  lap: "t2",
  /** Gored on the first pass (not badly); carrying on, a lap of honour in the end. */
  gored: "t4",
  /** Gored on the first pass, and again, seriously, on the second: helped to the infirmary. */
  serious: "t14",
};

/** The Keyring with this game's first-visit hint already dismissed, so the bar stays tidy. */
export const quietSolYSombra = (() => {
  const keyring = quietKeyring["anykey.keyring.save"] as { version: number; data: { hintsDismissed: string[] } };
  return { "anykey.keyring.save": { ...keyring, data: { ...keyring.data, hintsDismissed: [...keyring.data.hintsDismissed, "sol-y-sombra"] } } };
})();

export const results = (page: Page) => page.getByRole("dialog", { name: "Results" });
export const passCards = (page: Page) => page.getByRole("group", { name: "Choose the next pass" });
export const finishCards = (page: Page) => page.getByRole("group", { name: /^The moment of truth, attempt/ });
export const downCards = (page: Page) => page.getByRole("group", { name: "You are down" });

const MOVES = ["Veronica", "Veronica", "Outside pass", "Veronica", "Veronica"];
const KEYS = ["1", "1", "2", "1", "1"];

export type Way = { by: "mouse" | "keys"; down?: "carry on" | "retire" };

/**
 * Plays an afternoon the way the seeds above expect: skipping each scene,
 * five passes, then the finish over the horns, and on to the results.
 */
export async function playAfternoon(page: Page, way: Way, within = 200_000) {
  const deadline = Date.now() + within;
  let passes = 0;
  const press = (key: string) => page.keyboard.press(key);
  while (Date.now() < deadline) {
    if (await results(page).isVisible()) return;
    if (await passCards(page).isVisible()) {
      if (passes < MOVES.length) {
        if (way.by === "mouse")
          await passCards(page)
            .getByRole("button", { name: new RegExp(`^${KEYS[passes]} ${MOVES[passes]}`) })
            .click();
        else await press(KEYS[passes]);
        passes++;
      } else if (way.by === "mouse")
        await passCards(page)
          .getByRole("button", { name: /The moment of truth/ })
          .click();
      else await press("k");
      await page.waitForTimeout(300);
      continue;
    }
    if (await finishCards(page).isVisible()) {
      if (way.by === "mouse")
        await finishCards(page)
          .getByRole("button", { name: /^1 Over the horns/ })
          .click();
      else await press("1");
      await page.waitForTimeout(300);
      continue;
    }
    if (await downCards(page).isVisible()) {
      const retire = way.down === "retire";
      if (way.by === "mouse")
        await downCards(page)
          .getByRole("button", { name: retire ? /^2 Retire/ : /^1 Get up and carry on/ })
          .click();
      else await press(retire ? "2" : "1");
      await page.waitForTimeout(300);
      continue;
    }
    const proceed = page.getByRole("button", { name: "Continue" });
    if ((await proceed.isVisible()) && (await proceed.isEnabled())) {
      if (way.by === "mouse") await proceed.click();
      else await press("Enter");
      await page.waitForTimeout(300);
      continue;
    }
    const skip = page.getByRole("button", { name: /Skip ahead/ });
    if (await skip.isVisible()) {
      if (way.by === "mouse") await skip.click().catch(() => {});
      else await press("Space");
    }
    await page.waitForTimeout(250);
  }
  await expect(results(page)).toBeVisible();
}

/** The Arena's charge, with its line saying what to do. */
export const arenaHint = (page: Page) => page.getByText(/Let go to sweep it as the horns reach the cloth/);
/** The Arena's finish in two presses. */
export const arenaTruth = (page: Page) => page.getByRole("group", { name: /: the moment of truth$/ });

/**
 * Plays an Arena afternoon by keyboard: three veronicas, each with the cape
 * held out on Space and swept after `hold` ms, then the finish over the
 * horns in two presses of Space, getting up after any light goring.
 */
export async function playArenaAfternoon(page: Page, hold = 1400, within = 240_000) {
  const deadline = Date.now() + within;
  let passes = 0;
  while (Date.now() < deadline) {
    if (await results(page).isVisible()) return;
    if (await passCards(page).isVisible()) {
      if (passes < 3) {
        await page.keyboard.press("1");
        passes++;
        await arenaHint(page).waitFor({ timeout: 60_000 });
        await page.keyboard.down("Space");
        await page.waitForTimeout(hold);
        await page.keyboard.up("Space");
      } else await page.keyboard.press("k");
      await page.waitForTimeout(300);
      continue;
    }
    if (await finishCards(page).isVisible()) {
      await page.keyboard.press("1");
      await arenaTruth(page).waitFor({ timeout: 60_000 });
      await page.waitForTimeout(500);
      await page.keyboard.press("Space");
      await page.waitForTimeout(1300);
      await page.keyboard.press("Space");
      await page.waitForTimeout(800);
      continue;
    }
    if (await downCards(page).isVisible()) {
      await page.keyboard.press("1");
      await page.waitForTimeout(300);
      continue;
    }
    const confirm = page.getByRole("dialog", { name: "The moment of truth already?" });
    if (await confirm.isVisible()) {
      await page.keyboard.press("k");
      continue;
    }
    const proceed = page.getByRole("button", { name: "Continue" });
    if ((await proceed.isVisible()) && (await proceed.isEnabled())) {
      await page.keyboard.press("Enter");
      await page.waitForTimeout(300);
      continue;
    }
    if (await page.getByRole("button", { name: /Skip ahead/ }).isVisible()) await page.keyboard.press("Space");
    await page.waitForTimeout(250);
  }
  await expect(results(page)).toBeVisible();
}

/* ---------- The Course Camarguaise, the Recortes, the Career and the Daily ---------- */

export const rasetCards = (page: Page) => page.getByRole("group", { name: /^Choose the raset/ });
export const moveCards = (page: Page) => page.getByRole("group", { name: /^Choose the move/ });
/** The Arena's line in a raset or a recorte while a press is awaited. */
export const pressHint = (page: Page) => page.getByText(/Press Space or click the ring/);

const RASET_NAMES = ["Tight raset", "Long raset", "On the tourneur's call"];
const MOVE_NAMES = ["Quiebro", "Spin", "Leap over the horns", "Full vault"];

/**
 * Plays a Course Camarguaise or a turn in the Recortes to the results: the
 * same card each time (by its number), skipping each scene, and in the Arena
 * pressing as soon as a press is asked for.
 */
export async function playTraditionAfternoon(page: Page, way: { by: "mouse" | "keys"; card?: number }, within = 300_000) {
  const deadline = Date.now() + within;
  const card = way.card ?? 1;
  const press = (key: string) => page.keyboard.press(key);
  while (Date.now() < deadline) {
    if (await results(page).isVisible()) return;
    for (const [tray, names] of [
      [rasetCards(page), RASET_NAMES],
      [moveCards(page), MOVE_NAMES],
    ] as const) {
      if (await tray.isVisible()) {
        if (way.by === "mouse")
          await tray
            .getByRole("button", { name: new RegExp(`^${card} ${names[card - 1]}`) })
            .click()
            .catch(() => {});
        else await press(String(card));
        await page.waitForTimeout(300);
      }
    }
    if (await pressHint(page).isVisible()) {
      if (way.by === "mouse") await page.mouse.click(640, 330);
      else await press("Space");
      await page.waitForTimeout(250);
      continue;
    }
    const proceed = page.getByRole("button", { name: "Continue" });
    if ((await proceed.isVisible()) && (await proceed.isEnabled())) {
      if (way.by === "mouse") await proceed.click();
      else await press("Enter");
      await page.waitForTimeout(300);
      continue;
    }
    const skip = page.getByRole("button", { name: /Skip ahead/ });
    if (await skip.isVisible()) {
      if (way.by === "mouse") await skip.click().catch(() => {});
      else await press("Space");
    }
    await page.waitForTimeout(250);
  }
  await expect(results(page)).toBeVisible();
}
