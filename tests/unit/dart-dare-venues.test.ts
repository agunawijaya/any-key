import { describe, expect, it, vi } from "vitest";

// The scene's lettering asks next/font for its faces; outside Next a stand-in name is enough.
vi.mock("next/font/google", () => {
  const face = (name: string) => () => ({ className: name, variable: `--${name}`, style: { fontFamily: name } });
  return { Leckerli_One: face("leckerli"), Fredoka: face("fredoka") };
});

import { GameDirector, type Session } from "@/components/dart-dare/play/director";
import { VENUES } from "@/components/dart-dare/venues";
import { dailyFor, rivalSeat } from "@/lib/dart-dare/daily";
import type { Seat } from "@/lib/dart-dare/match";
import { THROW_STYLES } from "@/lib/dart-dare/odds";
import { DEFAULT_SETTINGS, type DartSettings } from "@/lib/dart-dare/progress";

/*
 * Venues are pictures. The same seeded game, played by the real director on
 * the real scene at 60 frames a second, must come out dart for dart the same
 * at the Lantern Festival, in the 1978 Rec Room and on the Space Station, and
 * when the venue is changed halfway through.
 */

type Played = { log: unknown[]; scores: number[]; winners: number[] | null; spots: { x: number; y: number; missed: boolean }[]; frames: number };

const human = (name: string, colour: string): Seat => ({ kind: "human", name, colour });

/**
 * Plays a session to its results card. Humans use steady hands and pick
 * their throws in turn (Fast, Controlled, Underarm, ...); handovers are taken
 * at once. `switchTo` changes the venue after that many darts.
 */
function play(session: Session, venue: string, switchTo?: { after: number; venue: string }): Played {
  const settings: DartSettings = { ...DEFAULT_SETTINGS, venue, steady: true, follow: true, turbo: false };
  const director = new GameDirector(session, settings, false);
  const spots: Played["spots"] = [];
  director.scene.listen((outcome) => spots.push(outcome.spot));
  director.start();
  let picks = 0;
  let frames = 0;
  for (; frames < 60 * 60 * 30 && director.snapshot().phase.kind !== "results"; frames++) {
    const { phase, match } = director.snapshot();
    if (phase.kind === "handover") director.proceed();
    if (phase.kind === "choose") director.pick(THROW_STYLES[picks++ % THROW_STYLES.length]);
    if (switchTo && match.log.length === switchTo.after && director.scene.venue.id !== switchTo.venue) director.updateSettings({ ...settings, venue: switchTo.venue }, false);
    director.scene.advance(1 / 60);
    director.tick(director.scene);
  }
  const { match } = director.snapshot();
  return { log: match.log, scores: match.scores, winners: match.winners, spots, frames };
}

const today = dailyFor(new Date("2026-12-09T12:00:00"));

const SESSIONS: [string, Session][] = [
  ["the Daily Dare", { kind: "daily", seed: today.seed, seats: [human("You", "#2f6fb5"), ...today.rivals.map(rivalSeat)], daily: { number: today.number, key: today.key, practice: false } }],
  ["a four-rival table", { kind: "vs-cpu", seed: "venues/rivals", seats: [human("You", "#2f6fb5"), rivalSeat("daredevil"), rivalSeat("steady"), rivalSeat("wildcard"), rivalSeat("clutch")] }],
  ["a party of three", { kind: "party", seed: "venues/party", seats: [human("Rina", "#2f6fb5"), human("Theo", "#e0533d"), human("Maya", "#2f9a6a")] }],
];

describe("Dart Dare venues", () => {
  it("lists the three venues, each with its own id, name, blurb and sounds", () => {
    expect(VENUES.map((v) => v.id)).toEqual(["lantern-festival", "rec-room", "space-station"]);
    for (const v of VENUES) {
      expect(v.name.length).toBeGreaterThan(3);
      expect(v.blurb.length).toBeGreaterThan(20);
      expect(v.sounds).toBeDefined();
    }
  });

  it.each(SESSIONS)("plays %s dart for dart the same in every venue", (_, session) => {
    const [festival, ...others] = VENUES.map((v) => play(session, v.id));
    expect(festival.winners?.length).toBeGreaterThan(0);
    expect(festival.log.length).toBeGreaterThan(10);
    for (const other of others) {
      expect(other.log).toEqual(festival.log);
      expect(other.scores).toEqual(festival.scores);
      expect(other.winners).toEqual(festival.winners);
      // Where each dart sticks is part of the outcome too: the picture always agrees with the points.
      expect(other.spots).toEqual(festival.spots);
      expect(other.frames).toBe(festival.frames);
    }
  });

  it.each(SESSIONS)("plays %s the same when the venue changes halfway", (_, session) => {
    const straight = play(session, "lantern-festival");
    const switched = play(session, "lantern-festival", { after: Math.floor(straight.log.length / 2), venue: "space-station" });
    const back = play(session, "space-station", { after: 3, venue: "rec-room" });
    for (const run of [switched, back]) {
      expect(run.log).toEqual(straight.log);
      expect(run.winners).toEqual(straight.winners);
      expect(run.spots).toEqual(straight.spots);
    }
  });
});
