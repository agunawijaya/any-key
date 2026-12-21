import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ERAS, eraById } from "@/components/over-short/eras";
import { gunnerBot, playOut } from "@/lib/over-short/bots";
import { act, type TargetKind } from "@/lib/over-short/engagement";
import { actField } from "@/lib/over-short/field";
import { fieldGunnerBot, fieldSeen } from "@/lib/over-short/fieldBots";
import { buildFieldMission, fieldMissionById } from "@/lib/over-short/fieldMissions";
import { engage, type Session } from "@/lib/over-short/playstyles";
import { updateSettings } from "@/lib/over-short/progress";

/*
 * Eras are cosmetic. These tests play the same seeded games with each era
 * chosen in the settings and compare every round's flight and result, and
 * they check that the engine cannot even see an era.
 */

/** Chooses the era the way the settings screen does, and reads back what was saved. */
function loadSettings(era: string): { era: string } {
  updateSettings({ era });
  return JSON.parse(localStorage.getItem("anykey.over-short.save") ?? "{}").data.settings;
}

const KINDS: TargetKind[] = ["battery", "dump", "bridge", "railyard", "mast", "convoy"];

const SESSIONS: Session[] = [
  { style: "classic", seed: "eras-classic" },
  { style: "campaign", mission: "2-3", seed: "eras-campaign" },
  { style: "campaign", mission: "5-4", seed: "eras-finale" },
];

/** A Campaign or Classic game played out by the sensible gunner, as the firing screen would play it in this era. */
function playedIn(eraId: string, session: Session) {
  const settings = loadSettings(eraId);
  expect(eraById(settings.era).id).toBe(eraId);
  const done = playOut(engage(session), gunnerBot(), act);
  return done.shots.map((shot) => ({ elevation: shot.elevation, flight: shot.flight, report: shot.report, hit: shot.hit, destroyed: shot.destroyed, outcome: done.outcome }));
}

/** A Field Artillery shoot played by the battery officer in this era. */
function shootIn(eraId: string) {
  expect(eraById(loadSettings(eraId).era).id).toBe(eraId);
  let e = buildFieldMission(fieldMissionById("F3")!, "eras-field", "normal");
  const bot = fieldGunnerBot();
  for (let turn = 0; turn < 60 && !e.outcome; turn++) e = actField(e, bot(fieldSeen(e))).engagement;
  return { shots: e.shots.map((shot) => ({ aim: shot.aim, flight: shot.flight, report: shot.report, hit: shot.hit })), outcome: e.outcome };
}

describe("Over / Short eras", () => {
  it("offers the Great War first, then the three others", () => {
    expect(ERAS.map((era) => era.id)).toEqual(["great-war", "age-of-sail", "seventies", "toy-tabletop"]);
    expect(eraById("no-such-era").id).toBe("great-war");
  });

  it("flies every round the same and reports it the same in all four eras", () => {
    for (const session of SESSIONS) {
      const baseline = playedIn("great-war", session);
      expect(baseline.length).toBeGreaterThan(0);
      for (const era of ERAS) expect(playedIn(era.id, session), `${era.id} · ${session.style}`).toEqual(baseline);
    }
  });

  it("plays a Field Artillery shoot the same in all four eras", () => {
    const baseline = shootIn("great-war");
    expect(baseline.shots.length).toBeGreaterThan(0);
    for (const era of ERAS) expect(shootIn(era.id), era.id).toEqual(baseline);
  });

  it("keeps the engine blind to eras: nothing in lib/over-short imports a component", () => {
    const folder = join(__dirname, "..", "..", "lib", "over-short");
    for (const file of readdirSync(folder).filter((name) => name.endsWith(".ts"))) {
      const source = readFileSync(join(folder, file), "utf8");
      expect(/from\s+"[^"]*(components|\/eras)[^"]*"/.test(source), file).toBe(false);
    }
  });

  it("gives every era a name for every target, a muzzle and a voice of its own", () => {
    const voices = new Set<string>();
    for (const era of ERAS) {
      for (const kind of KINDS) expect(era.words.target(kind).length, `${era.id} · ${kind}`).toBeGreaterThan(2);
      for (const elevation of [1, 45, 89]) {
        const muzzle = era.muzzle(40, elevation);
        expect(Number.isFinite(muzzle.x) && Number.isFinite(muzzle.y), `${era.id} muzzle`).toBe(true);
      }
      voices.add(era.voice ?? "great-war");
    }
    expect(voices.size).toBe(ERAS.length);
  });
});
