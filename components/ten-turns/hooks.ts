"use client";

import { useSyncExternalStore } from "react";

function subscribeTheme(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const readDark = () => document.documentElement.dataset.theme === "dark";

/** True while the collection wears its dark appearance (the pit by moonlight), live as the player switches it. */
export function useDarkAppearance() {
  return useSyncExternalStore(subscribeTheme, readDark, () => false);
}

/** The pause menu's way into the game settings, when the screen offers it: the pause menu closes and the settings open over the held game. */
export const settingsItem = (onSettings: (() => void) | undefined, unpause: () => void) =>
  onSettings
    ? [
        {
          label: "Game settings",
          onSelect: () => {
            unpause();
            onSettings();
          },
        },
      ]
    : [];
