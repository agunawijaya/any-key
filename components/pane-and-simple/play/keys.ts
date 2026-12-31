"use client";

import { useEffect, useEffectEvent } from "react";
import { hasModifier, isTypingTarget } from "@/lib/kit/keys";

/** Hears keys while `live`; the handler says whether it used one, and the shell then leaves it alone. */
export function useKeys(live: boolean, onDown: (event: KeyboardEvent) => boolean | void, onUp?: (event: KeyboardEvent) => void) {
  const down = useEffectEvent((event: KeyboardEvent) => {
    if (hasModifier(event) || isTypingTarget(event.target)) return;
    if (onDown(event)) event.preventDefault();
  });
  const up = useEffectEvent((event: KeyboardEvent) => onUp?.(event));
  useEffect(() => {
    if (!live) return;
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [live]);
}

/** Space on a focused button presses that button, not the game. */
export const onButton = (event: KeyboardEvent) => event.target instanceof HTMLButtonElement;
