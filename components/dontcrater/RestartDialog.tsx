"use client";

import { useEffect } from "react";
import { Dialog } from "@/components/kit/Dialog";
import { hasModifier } from "@/lib/kit/keys";
import styles from "./RestartDialog.module.css";

type Props = {
  onRestart: () => void;
  onKeepFlying: () => void;
};

/**
 * The kit asks before leaving a round but has no "restart" destination, so
 * a restart mid-flight asks the same way here. Esc closes it (the kit's
 * Dialog claims that key, so the pause menu stays shut behind it).
 */
export function RestartDialog({ onRestart, onKeepFlying }: Props) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "r" || hasModifier(event) || event.repeat) return;
      event.preventDefault();
      onRestart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onRestart]);

  return (
    <Dialog title="Restart this flight?" size="confirm" role="alertdialog" onClose={onKeepFlying}>
      <p className={styles.text}>You will lose this descent and start again from the top.</p>
      <div className={styles.actions}>
        <button type="button" className={styles.keep} data-autofocus onClick={onKeepFlying}>
          Keep flying
        </button>
        <button type="button" className={styles.restart} onClick={onRestart}>
          Restart <kbd>R</kbd>
        </button>
      </div>
    </Dialog>
  );
}
