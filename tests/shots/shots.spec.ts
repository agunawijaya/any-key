import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { test, type Page } from "@playwright/test";
import { crashTenSecond, keyringSeed, seed, winClassic } from "../e2e/helpers";
import { LESSON, playToTheEnd as playSameTrickTwice, returningSave, withSave } from "../e2e/long-memory-helpers";
import { fireAt, formulaElevation, playClassicByFormula, waitForGun } from "../e2e/over-short-helpers";
import { playToTheEnd, settled, takeTheTutorial, tutorialToTheReins } from "../e2e/two-humps-helpers";
import { dropByClick, stepPads } from "../e2e/ten-turns-helpers";
import { downCards, finishCards, passCards, playAfternoon, SEEDS } from "../e2e/sol-y-sombra-helpers";
import { handover as dartHandover, playToResults as playDartsToResults, throwCards as dartCards } from "../e2e/dart-dare-helpers";
import { byKeys as mugwumpByKeys, byMouse as mugwumpByMouse, findHurkle, findMugwumps, findSnark, settle as mugwumpSettle, startHunt as startMugwumpHunt } from "../e2e/mugwump-co-helpers";
import { dailyHunt as mugwumpDaily } from "../../lib/mugwump-co/daily";
import { boomerangLands, calendarAnswered, calendarYearRing, cardsDealt, cardsFinale, envelopeOpened, liarCaught, mindCardsOpen, nineInTheMiddle, performCards, speedRound, toTheMenu, undoClimbing, undoStorm } from "../e2e/great-remainder-helpers";

/*
 * Every route and key screen, light and dark, at a laptop and a desktop size,
 * as JPEGs in docs/media/shots/. They are documentation, not game art. Later
 * prompts add their own screens to SCREENS.
 *
 * Written straight to docs/ (not Playwright's output folder, which it empties
 * on every run).
 */

const OUT = join(__dirname, "..", "..", "docs", "media", "shots");
mkdirSync(OUT, { recursive: true });

const SIZES = [
  { name: "1280", width: 1280, height: 720 },
  { name: "1920", width: 1920, height: 1080 },
];
const THEMES = ["light", "dark"] as const;

type Screen = { name: string; path: string; hall?: "wall" | "keyboard" | "device"; go?: (page: Page) => Promise<void>; /** Saved games and settings the screen starts from, by storage key. */ storage?: Record<string, unknown>; /** For screens reached by playing a whole game. */ timeout?: number };

const SCREENS: Screen[] = [
  { name: "hall-wall", path: "/", hall: "wall" },
  { name: "hall-keyboard", path: "/", hall: "keyboard", go: async (page) => page.locator("[data-view=keyboard] [data-done]").waitFor({ state: "attached", timeout: 120_000 }), timeout: 180_000 },
  { name: "hall-device", path: "/", hall: "device" },
  { name: "keyring", path: "/keyring" },
  { name: "music-studio", path: "/music" },
  { name: "music-story", path: "/music#story" },
  { name: "stickler-menu", path: "/stickler" },
  {
    name: "stickler-board",
    path: "/stickler",
    go: async (page) => {
      await page.getByRole("button", { name: /Play Classic 23/ }).click();
      await page.waitForTimeout(1200);
    },
  },
  {
    name: "stickler-pause",
    path: "/stickler",
    go: async (page) => {
      await page.getByRole("button", { name: /Play Classic 23/ }).click();
      await page.waitForTimeout(800);
      await page.getByRole("button", { name: "Pause" }).click();
    },
  },
  { name: "stickler-results", path: "/stickler", go: winClassic },
  { name: "outta-menu", path: "/outta-here" },
  {
    name: "outta-play",
    path: "/outta-here",
    go: async (page) => {
      await page.keyboard.press("r");
      await page.waitForTimeout(900);
    },
  },
  {
    name: "outta-1980",
    path: "/outta-here",
    go: async (page) => {
      await page.keyboard.press("1");
      await page.waitForTimeout(600);
    },
  },
  { name: "lander-menu", path: "/dont-crater" },
  {
    name: "lander-flight",
    path: "/dont-crater",
    go: async (page) => {
      await page.getByRole("button", { name: /Fly to the Moon/ }).click();
      await page.keyboard.press("Space");
      await page.waitForTimeout(5000);
    },
  },
  {
    name: "lander-pause",
    path: "/dont-crater",
    go: async (page) => {
      await page.getByRole("button", { name: /Fly to the Moon/ }).click();
      await page.keyboard.press("Space");
      await page.waitForTimeout(3000);
      await page.getByRole("button", { name: "Pause" }).click();
    },
  },
  { name: "lander-results", path: "/dont-crater", go: crashTenSecond },
  { name: "two-humps-menu", path: "/two-humps" },
  { name: "two-humps-pick", path: "/two-humps", go: (page) => page.getByRole("button", { name: /^Crossing/ }).click() },
  {
    name: "two-humps-trek",
    path: "/two-humps",
    go: async (page) => {
      await page.getByRole("button", { name: /^Crossing/ }).click();
      await page.getByRole("button", { name: /Set off/ }).click();
      await page.keyboard.press("2");
      await settled(page);
      await page.waitForTimeout(1500);
    },
  },
  {
    // The tutorial's dice are fixed, so the camel always runs on after its first gallop.
    name: "two-humps-roll",
    path: "/two-humps",
    go: async (page) => {
      await page.getByRole("button", { name: /New here/ }).click();
      await tutorialToTheReins(page);
      await page.waitForTimeout(1200);
    },
  },
  {
    name: "two-humps-journal",
    path: "/two-humps",
    go: async (page) => {
      // Shorter pauses: the whole crossing is played before the picture is taken.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.getByRole("button", { name: /New here/ }).click();
      await takeTheTutorial(page);
      await playToTheEnd(page);
      await page.waitForTimeout(1500);
    },
  },
  { name: "two-humps-map", path: "/two-humps", go: (page) => page.getByRole("button", { name: /^Expedition/ }).click() },
  {
    name: "two-humps-1982",
    path: "/two-humps",
    go: async (page) => {
      await page.getByRole("button", { name: /^1982 mode/ }).click();
      for (const command of ["2", "5", "2"]) {
        await page.keyboard.type(command);
        await page.keyboard.press("Enter");
      }
    },
  },
  { name: "two-humps-records", path: "/two-humps", go: (page) => page.getByRole("button", { name: /Records and settings/ }).click() },
  { name: "long-memory-menu", path: "/long-memory" },
  { name: "long-memory-rules", path: "/long-memory", go: (page) => page.getByRole("button", { name: /^Play the Learner/ }).click() },
  {
    name: "long-memory-match",
    path: "/long-memory",
    go: async (page) => {
      await page.getByRole("button", { name: /^Play the Learner/ }).click();
      await page.getByRole("button", { name: /^Got it/ }).click();
      await page.keyboard.press("2");
      await page.getByRole("status").filter({ hasText: "Your move" }).waitFor();
      await page.waitForTimeout(1500);
    },
  },
  {
    // Caught while the remembered sowing is replayed in ghost seeds over the board.
    name: "long-memory-remembers",
    path: "/long-memory",
    go: async (page) => {
      await withSave(page, returningSave({ mind: { lessons: [LESSON], q: 0, a: 0 } }));
      await page.getByRole("button", { name: /^Play the Learner/ }).click();
      await page.keyboard.press("3");
      await page.getByText("It remembers this").waitFor();
      await page.waitForTimeout(900);
    },
  },
  {
    name: "long-memory-book",
    path: "/long-memory",
    go: async (page) => {
      const lessons = ["2026-10-04", "2026-10-06", "2026-10-07", "2026-10-09"].map((learned, i) => ({ ...LESSON, learned, you: LESSON.you - i }));
      await withSave(page, returningSave({ mind: { lessons, q: 0, a: 0 } }));
      await page.getByRole("button", { name: /^Memory Book/ }).click();
    },
  },
  { name: "long-memory-pick", path: "/long-memory", go: (page) => page.getByRole("button", { name: /^Choose rules and opponent/ }).click() },
  {
    name: "long-memory-daily",
    path: "/long-memory",
    go: async (page) => {
      await page.getByRole("button", { name: /^Daily Endgame/ }).click();
      await page.getByText(/^Daily Endgame #\d+ · /).first().waitFor({ timeout: 30_000 });
      await page.waitForTimeout(1500);
    },
  },
  {
    name: "long-memory-results",
    path: "/long-memory",
    go: async (page) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await withSave(page, returningSave());
      await page.getByRole("button", { name: /^Play the Learner/ }).click();
      await playSameTrickTwice(page, "mouse");
    },
  },
  {
    name: "long-memory-1978",
    path: "/long-memory",
    go: async (page) => {
      await page.getByRole("button", { name: /^1970s mode/ }).click();
      for (const pit of ["3", "5"]) {
        await page.keyboard.type(pit);
        await page.keyboard.press("Enter");
      }
    },
  },
  { name: "over-short-menu", path: "/over-short", go: (page) => page.waitForTimeout(2500) },
  { name: "over-short-campaign", path: "/over-short", go: (page) => page.getByRole("button", { name: /^Campaign/ }).click() },
  {
    name: "over-short-firing",
    path: "/over-short",
    go: async (page) => {
      await page.getByRole("button", { name: /^Classic/ }).click();
      await page.getByRole("button", { name: /Take the gun/ }).click();
      await page.waitForTimeout(1500);
    },
  },
  {
    // Caught as the observer's report comes in, the glasses filling the screen.
    name: "over-short-fall",
    path: "/over-short",
    go: async (page) => {
      await page.getByRole("button", { name: /^Classic/ }).click();
      await page.getByRole("button", { name: /Take the gun/ }).click();
      await fireAt(page, String(Number(await formulaElevation(page)) + 3), "keys");
      await page.waitForTimeout(400);
    },
  },
  {
    name: "over-short-map",
    path: "/over-short",
    go: async (page) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.getByRole("button", { name: /^Classic/ }).click();
      await page.getByRole("button", { name: /Take the gun/ }).click();
      await fireAt(page, String(Number(await formulaElevation(page)) + 3), "keys");
      await waitForGun(page);
      await page.keyboard.press("m");
    },
  },
  {
    name: "over-short-results",
    path: "/over-short",
    go: async (page) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.getByRole("button", { name: /^Classic/ }).click();
      await page.getByRole("button", { name: /Take the gun/ }).click();
      await playClassicByFormula(page, "keys");
    },
  },
  // The three other eras (prompt 07c): each at the gun, and as the report comes in on the slip.
  ...["age-of-sail", "seventies", "toy-tabletop"].flatMap((era): Screen[] => {
    const storage = { "anykey.over-short.save": { version: 1, data: { settings: { era } } } };
    return [
      {
        name: `over-short-${era}-firing`,
        path: "/over-short",
        storage,
        go: async (page) => {
          await page.getByRole("button", { name: /^Classic/ }).click();
          await page.getByRole("button", { name: /Take the gun/ }).click();
          await page.waitForTimeout(1500);
        },
      },
      {
        name: `over-short-${era}-fall`,
        path: "/over-short",
        storage,
        go: async (page) => {
          await page.getByRole("button", { name: /^Classic/ }).click();
          await page.getByRole("button", { name: /Take the gun/ }).click();
          await fireAt(page, String(Number(await formulaElevation(page)) + 3), "keys");
          await page.waitForTimeout(400);
        },
      },
    ];
  }),
  { name: "over-short-field", path: "/over-short", go: (page) => page.getByRole("button", { name: /^Field Artillery/ }).click() },
  {
    // Counter-Battery at the gun: charge, line and elevation, and the battery already ranging on it.
    name: "over-short-field-firing",
    path: "/over-short",
    go: (page) => openShoot(page, /^F6 Counter-Battery/),
  },
  {
    // A night shoot at the gun: the dark (the moon up in the light theme), three star shells to call for.
    name: "over-short-field-night",
    path: "/over-short",
    go: (page) => openShoot(page, /^F8 Night Shoot/),
  },
  {
    // The observer's map after one round: left and right as well as over and short.
    name: "over-short-field-map",
    path: "/over-short",
    go: async (page) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await openShoot(page, /^F1 Registration/);
      await fireAt(page, "25", "keys");
      await waitForGun(page);
      await page.getByRole("tab", { name: /^Map/ }).click();
    },
  },
  { name: "over-short-duel", path: "/over-short", go: (page) => page.getByRole("button", { name: /^Counter-Battery Duel/ }).click() },
  {
    name: "over-short-duel-ridge",
    path: "/over-short",
    go: async (page) => {
      await page.getByRole("button", { name: /^Counter-Battery Duel/ }).click();
      await page.getByRole("button", { name: /To the guns/ }).click();
      await page.waitForTimeout(2500);
    },
  },
  { name: "over-short-daily", path: "/over-short", go: (page) => page.getByRole("button", { name: /^Daily Barrage/ }).click() },
  {
    name: "over-short-gunner",
    path: "/over-short",
    go: async (page) => {
      await page.getByRole("button", { name: /^The 1970s/ }).click();
      await page.getByRole("button", { name: /^Gunner, 1973/ }).click();
      await page.waitForTimeout(500);
      await page.keyboard.press("Space");
      await page.keyboard.type("30");
      await page.keyboard.press("Enter");
      await page.keyboard.press("Space");
    },
  },
  {
    name: "over-short-cannoneer",
    path: "/over-short",
    go: async (page) => {
      await page.getByRole("button", { name: /^The 1970s/ }).click();
      await page.getByRole("button", { name: /Cannoneer, IBM PC/ }).click();
      await page.waitForTimeout(1500);
      await page.keyboard.type("25");
      await page.keyboard.press("Enter");
      await page.waitForTimeout(3500);
    },
  },
  { name: "ten-turns-menu", path: "/ten-turns", go: (page) => page.waitForTimeout(2500) },
  { name: "ten-turns-chapters", path: "/ten-turns", go: openChapters },
  {
    name: "ten-turns-turn",
    path: "/ten-turns",
    go: async (page) => {
      await openChapters(page);
      await page.getByRole("button", { name: /^First Drop/ }).click();
      await dropByClick(page);
      await stepPads(page).first().waitFor();
      await page.waitForTimeout(800);
    },
  },
  {
    // Caught in the slow-motion fall, just before the rabbit is flattened.
    name: "ten-turns-squish",
    path: "/ten-turns",
    go: async (page) => {
      await openChapters(page);
      await page.getByRole("button", { name: /^First Drop/ }).click();
      await dropOnFirstRabbit(page);
      await page.waitForTimeout(2300);
    },
  },
  {
    name: "ten-turns-results",
    path: "/ten-turns",
    go: async (page) => {
      await openChapters(page);
      await page.getByRole("button", { name: /^First Drop/ }).click();
      await dropOnFirstRabbit(page);
      await page.getByRole("dialog", { name: "Results" }).waitFor({ timeout: 20_000 });
      await page.waitForTimeout(800);
    },
  },
  {
    name: "ten-turns-1970s",
    path: "/ten-turns",
    go: async (page) => {
      await page.getByRole("button", { name: /^1970s mode/ }).click();
      for (const line of ["3,4", "90", "90", "0"]) {
        await page.keyboard.type(line);
        await page.keyboard.press("Enter");
      }
    },
  },
  { name: "ten-turns-settings", path: "/ten-turns", go: (page) => page.getByRole("button", { name: /^Game settings$/ }).click() },
  { name: "ten-turns-lifeline-chapters", path: "/ten-turns", go: openLifeline },
  {
    name: "ten-turns-lifeline-turn",
    path: "/ten-turns",
    go: async (page) => {
      await openLifeline(page);
      await page.getByRole("button", { name: /^Hello Up There/ }).click();
      await page.keyboard.press("d");
      await page.getByRole("button", { name: /^Stay put/ }).waitFor();
      await page.waitForTimeout(800);
    },
  },
  ...(
    [
      ["gladiator", /^Gladiator Arena/],
      ["graph-paper", /^1970s Graph Paper/],
      ["lab", /^Sci-Fi Lab/],
    ] as const
  ).map(([look, label]) => ({
    name: `ten-turns-${look}`,
    path: "/ten-turns",
    go: async (page: Page) => {
      await inTenTurnsLook(page, label);
      await openChapters(page);
      await page.getByRole("button", { name: /^First Drop/ }).click();
      await dropByClick(page);
      await stepPads(page).first().waitFor();
      await page.waitForTimeout(1200);
    },
  })),
  {
    name: "ten-turns-arena",
    path: "/ten-turns",
    go: async (page) => {
      await page.locator("label", { has: page.getByRole("radio", { name: /^Arena/ }) }).click();
      await page.getByRole("button", { name: /^Arena Survival/ }).click();
      await page.keyboard.down("d");
      await page.waitForTimeout(600);
      await page.keyboard.up("d");
      // The rabbit's first crouch, its shadow target on the floor.
      await page.getByText("It's crouching!").waitFor({ state: "attached", timeout: 20_000 });
      await page.waitForTimeout(150);
    },
  },
  { name: "sol-y-sombra-menu", path: "/sol-y-sombra", go: (page) => page.waitForTimeout(3000) },
  {
    name: "sol-y-sombra-paseo",
    path: `/sol-y-sombra?seed=${SEEDS.shoulders}`,
    go: async (page) => {
      await page.getByRole("button", { name: /^Enter the ring/ }).click();
      await page.waitForTimeout(5000);
    },
  },
  { name: "sol-y-sombra-cards", path: `/sol-y-sombra?seed=${SEEDS.shoulders}`, go: toTheCards },
  {
    name: "sol-y-sombra-pass",
    path: `/sol-y-sombra?seed=${SEEDS.shoulders}`,
    go: async (page) => {
      await toTheCards(page);
      await page.keyboard.press("1");
      // Skip the walk out to the bull; the pass itself starts with the bull pawing the sand.
      await page.waitForTimeout(400);
      await page.keyboard.press("Space");
      await page.waitForTimeout(3000);
    },
  },
  {
    name: "sol-y-sombra-down",
    path: `/sol-y-sombra?seed=${SEEDS.gored}`,
    go: async (page) => {
      // This afternoon's first veronica gores.
      await toTheCards(page);
      await page.keyboard.press("1");
      await page.waitForTimeout(300);
      await page.keyboard.press("Space");
      await downCards(page).waitFor({ timeout: 90_000 });
      await page.waitForTimeout(2500);
    },
  },
  {
    name: "sol-y-sombra-truth",
    path: `/sol-y-sombra?seed=${SEEDS.shoulders}`,
    go: async (page) => {
      await toTheCards(page);
      for (const key of ["1", "1", "2"]) {
        await passCards(page).waitFor({ timeout: 90_000 });
        await page.keyboard.press(key);
        await page.waitForTimeout(300);
        await page.keyboard.press("Space");
      }
      await passCards(page).waitFor({ timeout: 90_000 });
      await page.keyboard.press("k");
      await finishCards(page).waitFor();
    },
  },
  {
    name: "sol-y-sombra-results",
    path: `/sol-y-sombra?seed=${SEEDS.shoulders}`,
    go: async (page) => {
      await page.getByRole("button", { name: /^Enter the ring/ }).click();
      await playAfternoon(page, { by: "keys" }, 170_000);
    },
  },
  {
    name: "sol-y-sombra-3d-menu",
    path: "/sol-y-sombra",
    go: async (page) => {
      await solYSombraSettings(page, [/^Stylized 3D/]);
      await page.waitForTimeout(6000);
    },
  },
  {
    name: "sol-y-sombra-3d-pass",
    path: `/sol-y-sombra?seed=${SEEDS.shoulders}`,
    go: async (page) => {
      await solYSombraSettings(page, [/^Stylized 3D/]);
      await toTheCards(page);
      await page.keyboard.press("1");
      await page.waitForTimeout(300);
      await page.keyboard.press("Space");
      await page.waitForTimeout(3200);
    },
  },
  {
    name: "sol-y-sombra-arena",
    path: `/sol-y-sombra?seed=${SEEDS.shoulders}`,
    go: async (page) => {
      await solYSombraSettings(page, [/^Arena/, /^Stylized 3D/]);
      await toTheCards(page);
      await page.keyboard.press("1");
      // The charge, the cape held out, the assist ring drawing in on the sand.
      await page.getByText(/Let go to sweep it as the horns reach the cloth/).waitFor({ timeout: 60_000 });
      await page.keyboard.down("Space");
      await page.waitForTimeout(1800);
    },
  },
  {
    name: "sol-y-sombra-1970s",
    path: "/sol-y-sombra",
    go: async (page) => {
      await page.getByRole("button", { name: /^1970s mode/ }).click();
      for (const line of ["NO", "NO", "0", "NO", "2", "NO", "1"]) {
        await page.keyboard.type(line);
        await page.keyboard.press("Enter");
      }
    },
  },
  { name: "sol-y-sombra-settings", path: "/sol-y-sombra", go: (page) => page.getByRole("button", { name: /^Game settings$/ }).click() },
  {
    name: "sol-y-sombra-course-cards",
    path: "/sol-y-sombra?seed=shots-course",
    go: async (page) => {
      await solYSombraSettings(page, [/^Course Camarguaise/]);
      await toTheTraditionCards(page, /^Choose the raset/);
    },
  },
  {
    name: "sol-y-sombra-raset",
    path: "/sol-y-sombra?seed=shots-course",
    go: async (page) => {
      await solYSombraSettings(page, [/^Course Camarguaise/, /^Stylized 3D/]);
      await toTheTraditionCards(page, /^Choose the raset/);
      await page.keyboard.press("1");
      await page.waitForTimeout(5200);
    },
  },
  {
    name: "sol-y-sombra-recortes-cards",
    path: "/sol-y-sombra?seed=shots-recortes",
    go: async (page) => {
      await solYSombraSettings(page, [/^Recortes/]);
      await toTheTraditionCards(page, /^Choose the move/);
    },
  },
  { name: "sol-y-sombra-career", path: "/sol-y-sombra", go: (page) => page.getByRole("button", { name: /^Career/ }).click() },
  {
    name: "sol-y-sombra-event",
    path: "/sol-y-sombra",
    go: async (page) => {
      await page.getByRole("button", { name: /^Career/ }).click();
      await page.getByRole("button", { name: /^4 The village feria/ }).click();
    },
  },
  {
    name: "sol-y-sombra-posters",
    path: "/sol-y-sombra",
    go: async (page) => {
      await page.getByRole("button", { name: /^Career/ }).click();
      await page.getByRole("button", { name: /The poster wall/ }).click();
    },
  },
  { name: "dart-dare-menu", path: "/dart-dare", go: (page) => page.waitForTimeout(3000) },
  { name: "dart-dare-party-setup", path: "/dart-dare", go: (page) => page.getByRole("button", { name: /^Party/ }).click() },
  { name: "dart-dare-rivals", path: "/dart-dare", go: (page) => page.getByRole("button", { name: /^Vs CPU/ }).click() },
  {
    name: "dart-dare-handover",
    path: "/dart-dare",
    go: async (page) => {
      await page.getByRole("button", { name: /^Party/ }).click();
      await page.getByRole("button", { name: /Start the party/ }).click();
      await dartHandover(page).waitFor();
    },
  },
  { name: "dart-dare-cards", path: "/dart-dare", go: (page) => toTheDartCards(page) },
  {
    name: "dart-dare-aim",
    path: "/dart-dare",
    go: async (page) => {
      await toTheDartCards(page);
      await page.keyboard.press("3");
      await page.waitForTimeout(900);
    },
  },
  {
    name: "dart-dare-results",
    path: "/dart-dare",
    go: async (page) => {
      await page.evaluate(() => localStorage.setItem("anykey.dart-dare.save", JSON.stringify({ version: 1, data: { settings: { venue: "lantern-festival", meter: "one-click", steady: true, turbo: true, follow: false } } })));
      await page.reload();
      // A solo Sprint reaches its results card in a dozen darts, quick enough for every size.
      await page.getByRole("button", { name: /^Solo Sprint/ }).click();
      await page.getByRole("button", { name: /^Sprint for par/ }).click();
      await playDartsToResults(page, "keys", 540_000);
      await page.waitForTimeout(600);
    },
    timeout: 600_000,
  },
  { name: "dart-dare-sprint", path: "/dart-dare", go: (page) => page.getByRole("button", { name: /^Solo Sprint/ }).click() },
  {
    name: "dart-dare-1978",
    path: "/dart-dare",
    go: async (page) => {
      await page.getByRole("button", { name: /^1978 mode/ }).click();
      for (const line of ["2", "ADA", "BO", "3", "0", "2", "1"]) {
        await page.keyboard.type(line);
        await page.keyboard.press("Enter");
      }
      await page.waitForTimeout(800);
    },
  },
  { name: "dart-dare-records", path: "/dart-dare", go: (page) => page.getByRole("button", { name: /Records and settings/ }).click() },
  { name: "dart-dare-rec-room-menu", path: "/dart-dare", go: (page) => inDartVenue(page, "rec-room", () => page.waitForTimeout(3000)) },
  {
    name: "dart-dare-rec-room-aim",
    path: "/dart-dare",
    go: (page) =>
      inDartVenue(page, "rec-room", async () => {
        await toTheDartCards(page);
        await page.keyboard.press("1");
        await page.waitForTimeout(900);
      }),
  },
  { name: "dart-dare-space-station-menu", path: "/dart-dare", go: (page) => inDartVenue(page, "space-station", () => page.waitForTimeout(3000)) },
  {
    name: "dart-dare-space-station-aim",
    path: "/dart-dare",
    go: (page) =>
      inDartVenue(page, "space-station", async () => {
        await toTheDartCards(page);
        await page.keyboard.press("2");
        await page.waitForTimeout(900);
      }),
  },
  {
    name: "dart-dare-venue-picker",
    path: "/dart-dare",
    go: async (page) => {
      await toTheDartCards(page);
      await page.getByRole("button", { name: /Pause/ }).click();
      await page.getByRole("group", { name: "Pause menu" }).getByRole("button", { name: "Venue" }).click();
    },
  },
  { name: "flipwire-menu", path: "/flipwire", go: (page) => page.waitForTimeout(3000) },
  { name: "flipwire-classic", path: "/flipwire", go: (page) => playFlipwire(page, /^Classic Wiring/, ["2", "5", "9", "m", "3", "7"]) },
  { name: "flipwire-campaign", path: "/flipwire", go: (page) => page.getByRole("button", { name: /^Hidden Circuits/ }).click() },
  { name: "flipwire-light-boards", path: "/flipwire", go: (page) => page.getByRole("button", { name: /^Light Boards/ }).click() },
  {
    name: "flipwire-honeycomb",
    path: "/flipwire",
    go: async (page) => {
      await page.getByRole("button", { name: /^Light Boards/ }).click();
      await page.getByRole("button", { name: /Honeycomb/ }).click();
      await page.waitForTimeout(800);
    },
  },
  { name: "flipwire-daily", path: "/flipwire", go: (page) => playFlipwire(page, /^Daily Wiring/, ["1", "4"]) },
  {
    name: "flipwire-1970s",
    path: "/flipwire",
    go: async (page) => {
      await page.getByRole("button", { name: /^1970s mode/ }).click();
      for (const entry of ["3", "3", "0", "-1"]) {
        await page.keyboard.type(entry);
        await page.keyboard.press("Enter");
      }
    },
  },
  { name: "flipwire-settings", path: "/flipwire", go: (page) => page.getByRole("button", { name: /^Game settings$/ }).click() },
  ...(["neon", "lanterns", "glow-sea"] as const).map((style) => ({
    name: `flipwire-${style}`,
    path: "/flipwire",
    go: async (page: Page) => {
      await page.evaluate((s) => localStorage.setItem("anykey.flipwire.save", JSON.stringify({ version: 1, data: { settings: { style: s, autoMark: "proven", undo: true } } })), style);
      await page.reload({ waitUntil: "networkidle" });
      await playFlipwire(page, /^Classic Wiring/, ["1", "4", "6", "8"]);
    },
  })),
  { name: "mugwump-co-menu", path: "/mugwump-co", go: (page) => page.waitForTimeout(6000) },
  { name: "mugwump-co-pick", path: "/mugwump-co", go: (page) => page.getByRole("button", { name: /Go hunting/ }).click() },
  {
    name: "mugwump-co-ripples",
    path: "/mugwump-co",
    go: async (page) => {
      await startMugwumpHunt(page, "mugwump");
      await mugwumpByMouse(page)(2, 3);
      await page.waitForTimeout(4500);
      await mugwumpByMouse(page)(6, 6);
      await page.waitForTimeout(2600);
    },
  },
  {
    name: "mugwump-co-vane",
    path: "/mugwump-co",
    go: async (page) => {
      await startMugwumpHunt(page, "hurkle");
      await mugwumpByMouse(page)(4, 5);
      await page.waitForTimeout(3500);
    },
  },
  {
    name: "mugwump-co-results",
    path: "/mugwump-co",
    go: async (page) => {
      await startMugwumpHunt(page, "mugwump");
      await findMugwumps(page, mugwumpByMouse(page));
      await page.getByRole("dialog", { name: "Results" }).waitFor({ timeout: 30_000 });
    },
  },
  {
    name: "mugwump-co-journal",
    path: "/mugwump-co",
    go: async (page) => {
      await startMugwumpHunt(page, "hurkle");
      await findHurkle(page, mugwumpByMouse(page));
      await page.getByRole("dialog", { name: "Results" }).waitFor({ timeout: 30_000 });
      await page.keyboard.press("j");
      await page.getByRole("button", { name: "Hurkle", exact: true }).click();
      await page.waitForTimeout(600);
    },
  },
  { name: "mugwump-co-settings", path: "/mugwump-co", go: (page) => page.getByRole("button", { name: /^Game settings$/ }).click() },
  {
    name: "mugwump-co-lantern",
    path: "/mugwump-co",
    go: async (page) => {
      await startMugwumpHunt(page, "snark");
      await mugwumpByKeys(page)(3, 6);
      await page.waitForTimeout(2600);
      for (const key of ["6", "3", "]"]) await page.keyboard.press(key);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(1600);
    },
  },
  {
    name: "mugwump-co-thermometer",
    path: "/mugwump-co",
    go: async (page) => {
      await startMugwumpHunt(page, "muffle");
      await mugwumpByMouse(page)(2, 3);
      await page.waitForTimeout(3200);
      await mugwumpByMouse(page)(5, 8);
      await page.waitForTimeout(2200);
    },
  },
  {
    name: "mugwump-co-footsteps",
    path: "/mugwump-co",
    go: async (page) => {
      await startMugwumpHunt(page, "rootle");
      await mugwumpByMouse(page)(4, 4);
      await page.waitForTimeout(1400);
    },
  },
  {
    name: "mugwump-co-pond-ripples",
    path: "/mugwump-co",
    go: async (page) => {
      await inMugwumpWorld(page, "Dusk Pond");
      await startMugwumpHunt(page, "mugwump");
      await mugwumpByKeys(page)(2, 5);
      await page.waitForTimeout(4400);
      await mugwumpByKeys(page)(5, 4);
      await page.waitForTimeout(1300);
    },
  },
  {
    name: "mugwump-co-pond-lantern",
    path: "/mugwump-co",
    go: async (page) => {
      await inMugwumpWorld(page, "Dusk Pond");
      await startMugwumpHunt(page, "snark");
      for (const key of ["6", "4", "]", "]", "]"]) await page.keyboard.press(key);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(1800);
    },
  },
  {
    name: "mugwump-co-pond-safari",
    path: "/mugwump-co",
    go: async (page) => {
      await inMugwumpWorld(page, "Dusk Pond");
      await page.getByRole("button", { name: /Mixed Safari/ }).click();
      await page.getByRole("button", { name: /Wetlands/ }).click();
      for (const [x, y] of [
        [2, 2],
        [6, 7],
        [3, 6],
      ]) {
        await mugwumpByKeys(page)(x, y);
        await page.waitForTimeout(2800);
        await page.keyboard.press("Tab");
      }
      await mugwumpByKeys(page)(7, 3);
      await page.waitForTimeout(1500);
    },
  },
  {
    name: "mugwump-co-forest-pulse",
    path: "/mugwump-co",
    go: async (page) => {
      await inMugwumpWorld(page, "Glow Forest");
      await startMugwumpHunt(page, "mugwump");
      await mugwumpByKeys(page)(2, 5);
      await page.waitForTimeout(4400);
      await mugwumpByKeys(page)(5, 4);
      await page.waitForTimeout(1300);
    },
  },
  {
    name: "mugwump-co-forest-lantern",
    path: "/mugwump-co",
    go: async (page) => {
      await inMugwumpWorld(page, "Glow Forest");
      await startMugwumpHunt(page, "snark");
      for (const key of ["6", "4", "]", "]", "]"]) await page.keyboard.press(key);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(1800);
    },
  },
  {
    name: "mugwump-co-forest-safari",
    path: "/mugwump-co",
    go: async (page) => {
      await inMugwumpWorld(page, "Glow Forest");
      await page.getByRole("button", { name: /Mixed Safari/ }).click();
      await page.getByRole("button", { name: /Wetlands/ }).click();
      for (const [x, y] of [
        [2, 2],
        [6, 7],
        [3, 6],
      ]) {
        await mugwumpByKeys(page)(x, y);
        await page.waitForTimeout(2800);
        await page.keyboard.press("Tab");
      }
      await mugwumpByKeys(page)(7, 3);
      await page.waitForTimeout(1500);
    },
  },
  {
    name: "mugwump-co-snark-results",
    path: "/mugwump-co",
    go: async (page) => {
      await startMugwumpHunt(page, "snark");
      await findSnark(page);
      await page.getByRole("dialog", { name: "Results" }).waitFor({ timeout: 30_000 });
    },
  },
  {
    name: "mugwump-co-safari-pick",
    path: "/mugwump-co",
    go: async (page) => {
      await page.getByRole("button", { name: /Mixed Safari/ }).click();
      await page.waitForTimeout(600);
    },
  },
  {
    name: "mugwump-co-safari",
    path: "/mugwump-co",
    go: async (page) => {
      await page.getByRole("button", { name: /Mixed Safari/ }).click();
      await page.getByRole("button", { name: /Wetlands/ }).click();
      for (const [x, y] of [
        [2, 2],
        [6, 7],
      ]) {
        await mugwumpByKeys(page)(x, y);
        await page.waitForTimeout(2800);
        await page.keyboard.press("Tab");
      }
      await mugwumpByKeys(page)(4, 3);
      await page.waitForTimeout(1500);
    },
  },
  {
    name: "mugwump-co-daily-results",
    path: "/mugwump-co",
    go: async (page) => {
      const today = mugwumpDaily(new Date());
      await page.getByRole("button", { name: /Daily Hunt/ }).click();
      for (const cell of today.safari.hidden) {
        await mugwumpByKeys(page)(cell.x, cell.y);
        await page.waitForTimeout(400);
        await mugwumpSettle(page);
      }
      await page.getByRole("dialog", { name: "Results" }).waitFor({ timeout: 30_000 });
    },
  },
  { name: "mugwump-co-seventies", path: "/mugwump-co", go: (page) => page.getByRole("button", { name: "1970s mode" }).click() },
  {
    name: "mugwump-co-terminal-mugwump",
    path: "/mugwump-co",
    go: async (page) => {
      await page.getByRole("button", { name: "1970s mode" }).click();
      await page.getByRole("button", { name: /Mugwump, 1973/ }).click();
      for (const line of ["5,5", "1,7", "2.5,3"]) {
        await page.keyboard.type(line);
        await page.keyboard.press("Enter");
      }
    },
  },
  {
    name: "mugwump-co-terminal-snark",
    path: "/mugwump-co",
    go: async (page) => {
      await page.getByRole("button", { name: "1970s mode" }).click();
      await page.getByRole("button", { name: /Snark, 1977/ }).click();
      await page.keyboard.type("Y");
      await page.keyboard.type("M");
      await page.keyboard.type("M");
      for (const line of ["4,4", "3", "2,7", "5"]) {
        await page.keyboard.type(line);
        await page.keyboard.press("Enter");
      }
    },
  },
  {
    name: "mugwump-co-journal-snark",
    path: "/mugwump-co",
    go: async (page) => {
      await page.keyboard.press("j");
      await page.getByRole("button", { name: "Snark", exact: true }).click();
      await page.waitForTimeout(600);
    },
  },
  { name: "great-remainder-door", path: "/great-remainder" },
  { name: "great-remainder-menu", path: "/great-remainder", go: toTheMenu },
  {
    name: "great-remainder-book",
    path: "/great-remainder",
    go: async (page) => {
      await toTheMenu(page);
      await page.getByRole("button", { name: /^The Show/ }).click();
    },
  },
  { name: "great-remainder-show", path: "/great-remainder", go: boomerangLands },
  {
    name: "great-remainder-reveal",
    path: "/great-remainder",
    go: async (page) => {
      await boomerangLands(page);
      await page.getByRole("button", { name: /Yes, that’s it/ }).click();
      await page.getByRole("button", { name: /How did you do that/ }).click();
      await page.getByRole("button", { name: /^Next/ }).click();
      await page.getByRole("button", { name: /^Next/ }).click();
      await page.getByRole("button", { name: "Turn it to 73 for me" }).click();
      await page.getByText("73 turns. Now read the pointers: 1, 3, 3.").waitFor({ timeout: 10_000 });
    },
  },
  { name: "great-remainder-liar", path: "/great-remainder", go: liarCaught },
  {
    name: "great-remainder-duel",
    path: "/great-remainder",
    go: async (page) => {
      await toTheMenu(page);
      await page.getByRole("button", { name: /^Mind Duel/ }).click();
      await page.getByRole("button", { name: "Deal me in" }).click();
      for (const key of ["9", "8", "7"]) await page.keyboard.press(key);
    },
  },
  {
    name: "great-remainder-riddle",
    path: "/great-remainder",
    go: async (page) => {
      await toTheMenu(page);
      await page.getByRole("button", { name: /^Daily Riddle/ }).click();
    },
  },
  {
    name: "great-remainder-1978",
    path: "/great-remainder",
    go: async (page) => {
      await toTheMenu(page);
      await page.getByRole("button", { name: /^1978 mode/ }).click();
      for (const reply of ["0", "5", "0"]) {
        await page.keyboard.type(reply);
        await page.keyboard.press("Enter");
      }
      await page.getByText(/YOUR NUMBER WAS 105/).waitFor({ timeout: 5000 });
    },
  },
  { name: "great-remainder-mind-cards", path: "/great-remainder", go: mindCardsOpen },
  { name: "great-remainder-undo", path: "/great-remainder", go: undoClimbing },
  { name: "great-remainder-undo-1978", path: "/great-remainder", go: undoStorm },
  { name: "great-remainder-21-deal", path: "/great-remainder", go: cardsDealt },
  { name: "great-remainder-21-finale", path: "/great-remainder", go: cardsFinale },
  { name: "great-remainder-speed", path: "/great-remainder", go: speedRound },
  { name: "great-remainder-perform", path: "/great-remainder", go: performCards },
  { name: "great-remainder-1089", path: "/great-remainder", go: envelopeOpened },
  { name: "great-remainder-1089-reveal", path: "/great-remainder", go: nineInTheMiddle },
  { name: "great-remainder-doomsday", path: "/great-remainder", go: calendarAnswered },
  { name: "great-remainder-doomsday-reveal", path: "/great-remainder", go: calendarYearRing },
  { name: "pane-and-simple-menu", path: "/pane-and-simple", go: (page) => page.waitForTimeout(6000) },
  {
    name: "pane-and-simple-puzzle",
    path: "/pane-and-simple",
    go: async (page) => {
      await page.getByRole("button", { name: /^Puzzles/ }).click();
      await page.getByRole("button", { name: "Puzzle 33" }).click();
      await page.waitForTimeout(3000);
    },
  },
  { name: "five-tanks-menu", path: "/five-tanks", go: (page) => page.waitForTimeout(2500) },
  {
    name: "five-tanks-arena",
    path: "/five-tanks",
    go: async (page) => {
      await page.getByRole("button", { name: /^Arena/ }).click();
      await page.getByRole("button", { name: /The Brickyard/ }).first().click();
      await page.getByRole("button", { name: "Roll out" }).click();
      await page.waitForTimeout(7000);
    },
  },
  { name: "five-tanks-campaign", path: "/five-tanks", go: (page) => page.getByRole("button", { name: /^Campaign/ }).click() },
  {
    name: "five-tanks-original",
    path: "/five-tanks",
    go: async (page) => {
      await page.getByRole("button", { name: /^The original/ }).click();
      await page.keyboard.press("q");
      await page.keyboard.press("q");
      for (const key of ["d", "d", "d", "x", "x", "d", "s"]) await page.keyboard.press(key);
      await page.waitForTimeout(300);
    },
  },
];

/** Flipwire: open a mode from the game menu and press a few levers. */
async function playFlipwire(page: Page, mode: RegExp, keys: string[]) {
  await page.getByRole("button", { name: mode }).click();
  await page.waitForTimeout(500);
  for (const key of keys) {
    await page.keyboard.press(key);
    await page.waitForTimeout(250);
  }
  await page.waitForTimeout(1500);
}

/** Dart Dare: pick a venue in the saved settings, reload, then go on. */
async function inDartVenue(page: Page, venue: string, then: () => Promise<unknown>) {
  await page.evaluate((v) => localStorage.setItem("anykey.dart-dare.save", JSON.stringify({ version: 1, data: { settings: { venue: v } } })), venue);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  await then();
}

/** Dart Dare: a Vs CPU game against Clutch, to the throw cards. */
async function toTheDartCards(page: Page) {
  await page.getByRole("button", { name: /^Vs CPU/ }).click();
  await page.getByRole("button", { name: /^Throw against/ }).click();
  await dartCards(page).waitFor();
  await page.waitForTimeout(800);
}

/** Sol y Sombra: into the ring, past the paseo, the bull's entrance and the crews' work, to the first cards. */
/** Sol y Sombra's settings chosen through the screen, then back to the game menu. */
async function solYSombraSettings(page: Page, choices: RegExp[]) {
  await page.getByRole("button", { name: "Game settings" }).click();
  for (const name of choices) await page.locator("label", { has: page.getByRole("radio", { name }) }).click();
  await page.getByRole("button", { name: "Back to the game menu" }).click();
  await page.locator("canvas[data-ready=true]").waitFor({ timeout: 60_000 });
}

async function toTheCards(page: Page) {
  await page.getByRole("button", { name: /^Enter the ring/ }).click();
  while (!(await passCards(page).isVisible())) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(600);
  }
  await page.waitForTimeout(800);
}

/** Sol y Sombra: into a Course Camarguaise or a turn in the Recortes, skipping the salute and the bull's entrance, to the first cards. */
async function toTheTraditionCards(page: Page, cards: RegExp) {
  await page.getByRole("button", { name: /^Enter the ring/ }).click();
  const tray = page.getByRole("group", { name: cards });
  while (!(await tray.isVisible())) {
    await page.keyboard.press("Space");
    await page.waitForTimeout(600);
  }
  await page.waitForTimeout(800);
}

/** Over / Short: a Field Artillery shoot's briefing, then at the gun. */
async function openShoot(page: Page, title: RegExp) {
  await page.getByRole("button", { name: /^Field Artillery/ }).click();
  await page.getByRole("button", { name: title }).click();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(2500);
}

/** Ten Turns: choose Tactics on the game menu and open the chapter map. */
async function openChapters(page: Page) {
  await page.locator("label", { has: page.getByRole("radio", { name: /^Tactics/ }) }).click();
  await page.getByRole("button", { name: /^Play Tactics/ }).click();
}

/** Mugwump & Co.: picks a world in the game settings and goes back to the game menu. */
async function inMugwumpWorld(page: Page, name: string) {
  await page.getByRole("button", { name: /^Game settings$/ }).click();
  await page.locator("label", { has: page.getByRole("radio", { name }) }).click();
  await page.getByRole("button", { name: "← Game menu" }).click();
}

/** Ten Turns: picks a look in the game settings and goes back to the game menu. */
async function inTenTurnsLook(page: Page, name: RegExp) {
  await page.getByRole("button", { name: /^Game settings$/ }).click();
  await page.locator("label", { has: page.getByRole("radio", { name }) }).click();
  await page.getByRole("button", { name: "← Game menu" }).click();
}

/** Ten Turns: Lifeline chosen on the menu, and its chapter map. */
async function openLifeline(page: Page) {
  await page.locator("label", { has: page.getByRole("radio", { name: /^Lifeline/ }) }).click();
  await page.getByRole("button", { name: /^Play Lifeline/ }).click();
}

/** Ten Turns: First Drop's rabbit hides at (6, 6) and the drop cursor starts at (0, -6). */
async function dropOnFirstRabbit(page: Page) {
  for (let i = 0; i < 6; i++) await page.keyboard.press("d");
  for (let i = 0; i < 12; i++) await page.keyboard.press("w");
  await page.keyboard.press("Enter");
}

for (const screen of SCREENS) {
  for (const theme of THEMES) {
    for (const size of SIZES) {
      test(`${screen.name} · ${theme} · ${size.name}`, async ({ page }) => {
        if (screen.timeout) test.setTimeout(screen.timeout);
        await page.setViewportSize({ width: size.width, height: size.height });
        await seed(page, { ...keyringSeed, "anykey.hall": screen.hall ?? "wall", ...screen.storage }, theme);
        await page.goto(screen.path, { waitUntil: "networkidle" });
        await page.waitForTimeout(700);
        await screen.go?.(page);
        await page.mouse.move(2, size.height - 2);
        await page.waitForTimeout(600);
        await page.screenshot({ path: join(OUT, `${screen.name}-${theme}-${size.name}.jpg`), type: "jpeg", quality: 70 });
      });
    }
  }
}
