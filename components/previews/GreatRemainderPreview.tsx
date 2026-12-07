"use client";

import { useSyncExternalStore } from "react";
import { HallDemo } from "@/components/great-remainder/demo/HallDemo";
import styles from "./GreatRemainderPreview.module.css";

const subscribe = (notify: () => void) => {
  const watcher = new MutationObserver(notify);
  watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => watcher.disconnect();
};

/** The gear machine turning behind the magician's silhouette, silently, in the Hall's appearance. */
export function GreatRemainderPreview() {
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.theme === "dark",
    () => false,
  );
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  return <div className={styles.preview}>{hydrated && <HallDemo dark={dark} />}</div>;
}
