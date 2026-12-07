"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { useShell } from "@/components/kit/shell-context";
import { variantById } from "./art/magician/variants";
import { useProgress } from "@/lib/great-remainder/progress";

/** True in the dark appearance; follows the top bar's switch live. */
export function useDark() {
  return useSyncExternalStore(
    (notify) => {
      const watcher = new MutationObserver(notify);
      watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
      return () => watcher.disconnect();
    },
    () => document.documentElement.dataset.theme === "dark",
    () => false,
  );
}

/** The magician the player picked at the stage door. */
export function useMagician() {
  const progress = useProgress();
  return variantById(progress.settings.magician);
}

/** False while the Story tab covers the game: the stage stops drawing frames. */
export function useStageVisible() {
  return useShell().tab === "play";
}

const typing = (target: EventTarget | null) => target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));

/**
 * Space moves the show on (and a second press skips a flourish). It is the
 * game's own key, claimed so the shell leaves it alone; ignored while the
 * player is typing or a button has focus (Space presses that button).
 */
export function useAdvanceKey(onAdvance: (() => void) | null) {
  const latest = useRef(onAdvance);
  useEffect(() => {
    latest.current = onAdvance;
  });
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== " " || event.repeat || !latest.current) return;
      if (typing(event.target) || (event.target instanceof HTMLElement && event.target.closest("button, [role=spinbutton], a"))) return;
      event.preventDefault();
      latest.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** Calls `onKey` for keys while mounted, unless the player is typing in a box. */
export function useKeys(onKey: (event: KeyboardEvent) => void, enabled = true) {
  const latest = useRef(onKey);
  useEffect(() => {
    latest.current = onKey;
  });
  useEffect(() => {
    if (!enabled) return;
    function listener(event: KeyboardEvent) {
      if (typing(event.target) || event.defaultPrevented) return;
      latest.current(event);
    }
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [enabled]);
}

/**
 * Esc on a screen of the game menu (the book, the stage door, records) goes
 * back to the game menu rather than to the Hall. Claimed, so the shell
 * leaves it alone.
 */
export function useEscBack(onBack: (() => void) | null) {
  const latest = useRef(onBack);
  useEffect(() => {
    latest.current = onBack;
  });
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!latest.current || event.key !== "Escape" || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector("[role=dialog]")) return;
      event.preventDefault();
      latest.current();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
