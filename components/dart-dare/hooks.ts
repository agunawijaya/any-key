"use client";

import { useEffect, useSyncExternalStore } from "react";

function subscribeTheme(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const readDark = () => document.documentElement.dataset.theme === "dark";

/** True while the collection wears its dark appearance, live as the player switches it. */
export function useDarkAppearance() {
  return useSyncExternalStore(subscribeTheme, readDark, () => false);
}

/**
 * Moves keyboard focus to the `[data-autofocus]` element inside `ref` when
 * `when` turns true, so a keyboard player can press Enter straight away.
 */
export function useAutofocus(ref: React.RefObject<HTMLElement | null>, when: unknown = true) {
  useEffect(() => {
    if (!when) return;
    const target = ref.current?.matches("[data-autofocus]") ? ref.current : ref.current?.querySelector<HTMLElement>("[data-autofocus]");
    target?.focus({ preventScroll: true });
  }, [ref, when]);
}
