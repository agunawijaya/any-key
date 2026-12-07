"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Cell } from "@/lib/mugwump-co/grid";
import type { Settings } from "@/lib/mugwump-co/progress";
import { sceneOf, type HuntFacts } from "./scene";
import type { HuntSound } from "./sound";
import { enteredCell, entryText, type Entry } from "./typing";
import type { Painter } from "./useWorldCanvas";
import type { Scene, WorldView } from "./worlds/world";

/*
 * What a hunt and a safari share on the map: the scene clock (it runs at the
 * player's animation speed and stops while paused or covered), the painter
 * that turns the facts into a scene every frame, the queue of finds waiting
 * for their journal page, the second press that skips an effect, and the end
 * once the last page has been drawn. Each screen keeps its own rules.
 */

export const SPEED: Record<Settings["speed"], number> = { relaxed: 0.75, normal: 1, brisk: 1.6 };

export type Sketch = NonNullable<Scene["sketch"]>;

export type Over = { unlocked: string[]; seconds: number };

type Args = {
  /** What the hunt has shown, given the clock time of every use so far. */
  factsOf: (times: number[]) => HuntFacts;
  settings: Settings;
  reduced: boolean;
  setPainter: (painter: Painter | null) => void;
  view: () => WorldView | null;
  sound: HuntSound;
  /** The journal or a sheet is open over the map. */
  covered: boolean;
  paused: boolean;
  /** The hunt is still going. */
  on: boolean;
  lost: boolean;
  cursor: Cell | null;
  entry: Entry;
  plan: Scene["plan"];
  /** The tool whose effect a second press skips. */
  tool: string;
  /** Records the finished hunt; returns the keycaps it unlocked. */
  finish: (seconds: number) => string[];
};

export function useFieldPlay({ factsOf, settings, reduced, setPainter, view, sound, covered, paused, on, lost, cursor, entry, plan, tool, finish }: Args) {
  const [times, setTimes] = useState<number[]>([]);
  const facts = useMemo(() => factsOf(times), [factsOf, times]);
  const [sketch, setSketch] = useState<Sketch | null>(null);
  /** Finds waiting for their journal page; the map takes no new tries until they have been shown. */
  const [pending, setPending] = useState(0);
  const [over, setOver] = useState<Over | null>(null);
  // What the painter reads every frame, kept in a ref so the loop never waits for React.
  const live = useRef({ clock: 0, hover: null as Cell | null, held: false, seconds: 0, unlocked: [] as string[], queue: [] as Sketch[] });
  const stopped = paused || covered;
  const frame = useRef({ facts, settings, reduced, cursor, entry, sketch, stopped, over: !!over, lost, plan });
  useLayoutEffect(() => {
    frame.current = { facts, settings, reduced, cursor, entry, sketch, stopped, over: !!over, lost, plan };
  });

  // With less motion the effects are quick fades, so a second press has little to skip.
  const settle = useCallback(() => (reduced ? 0.6 : (view()?.settleTime(tool) ?? 3)), [view, tool, reduced]);

  useEffect(() => {
    setPainter((dt) => {
      const f = frame.current;
      const state = live.current;
      if (!f.stopped) {
        state.clock += dt * SPEED[f.settings.speed];
        if (f.facts.probes.length && !f.over) state.seconds += dt;
      }
      const assist = f.settings.assist === "on" || (f.settings.assist === "request" && state.held);
      return sceneOf(f.facts, {
        now: state.clock,
        reduced: f.reduced,
        coordinates: f.settings.coordinates,
        assist,
        cursor: enteredCell(f.entry) ?? f.cursor,
        hover: state.hover,
        typed: entryText(f.entry),
        sketch: f.sketch,
        dimmed: f.over,
        reveal: f.lost,
        plan: f.over ? null : f.plan,
      });
    });
    return () => setPainter(null);
  }, [setPainter]);

  const end = useCallback(() => {
    const seconds = live.current.seconds;
    setOver({ unlocked: [...live.current.unlocked, ...finish(seconds)], seconds });
  }, [finish]);

  // Sketches play one after another; when the last is done and the hunt is over, the results come up.
  useEffect(() => {
    if (sketch || over || stopped) return;
    const next = live.current.queue[0];
    if (next) {
      const wait = next.time - live.current.clock;
      const id = window.setTimeout(() => {
        live.current.queue.shift();
        setPending(live.current.queue.length);
        setSketch({ ...next, time: live.current.clock });
        sound.play("scratch");
      }, Math.max(0, (wait * 1000) / SPEED[settings.speed]));
      return () => window.clearTimeout(id);
    }
    if (on) return;
    const id = window.setTimeout(end, lost ? 1800 : 400);
    return () => window.clearTimeout(id);
  }, [sketch, over, stopped, on, lost, times, end, sound, settings.speed]);

  // A sketch closes itself when it has been drawn and admired.
  useEffect(() => {
    if (!sketch || stopped) return;
    const sketchTime = view()?.sketchTime ?? 5;
    const left = sketchTime - (live.current.clock - sketch.time);
    const id = window.setTimeout(() => setSketch(null), Math.max(0, (left * 1000) / SPEED[settings.speed]));
    return () => window.clearTimeout(id);
  }, [sketch, stopped, view, settings.speed]);

  /** A second press: closes a journal page, or jumps the latest effect to its end. True if it did something. */
  const skip = useCallback(() => {
    if (sketch) {
      setSketch(null);
      return true;
    }
    const last = times.length - 1;
    if (last >= 0 && (pending > 0 || live.current.clock - times[last] < settle())) {
      const shift = Math.max(settle() - (live.current.clock - times[last]), ...live.current.queue.map((q) => q.time - live.current.clock), 0);
      setTimes(times.map((t, i) => (i === last ? t - shift : t)));
      live.current.queue = live.current.queue.map((s) => ({ ...s, time: s.time - shift }));
      return true;
    }
    return false;
  }, [sketch, times, settle, pending]);

  /** Notes the time of a new use of a tool (call it with the new hunt's state) and queues its finds' journal pages, which open once its effect has had a moment. */
  const used = useCallback(
    (finds: Omit<Sketch, "time">[], unlocked: string[]) => {
      const now = live.current.clock;
      setTimes((t) => [...t, now]);
      live.current.unlocked.push(...unlocked);
      finds.forEach((f) => live.current.queue.push({ ...f, time: now + 1.7 }));
      if (finds.length) setPending(live.current.queue.length);
    },
    [],
  );

  /** The fireflies key or button, held or let go. */
  const hold = useCallback((held: boolean) => {
    live.current.held = held;
  }, []);
  /** The square under the pointer, for the pencilled hover box. */
  const point = useCallback((cell: Cell | null) => {
    live.current.hover = cell;
  }, []);

  return { facts, sketch, pending, over, skip, used, hold, point, busy: !!sketch || pending > 0 };
}

