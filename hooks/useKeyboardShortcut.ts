import { useEffect } from "react";

export type KeyCombo = {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
};

export function useKeyboardShortcut(
  combo: KeyCombo | string,
  callback: (e: KeyboardEvent) => void,
  enabled: boolean = true
) {
  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (typeof combo === "string") {
        if (e.key.toLowerCase() === combo.toLowerCase()) {
          callback(e);
        }
        return;
      }

      const keyMatches = e.key.toLowerCase() === combo.key.toLowerCase();
      const ctrlOrMeta = combo.ctrlKey ? e.ctrlKey || e.metaKey : true;
      const shiftMatches = combo.shiftKey ? e.shiftKey : true;
      const altMatches = combo.altKey ? e.altKey : true;

      if (keyMatches && ctrlOrMeta && shiftMatches && altMatches) {
        callback(e);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [combo, callback, enabled]);
}

export function useGlobalShortcuts({
  onCmdK,
  onEscape
}: {
  onCmdK?: () => void;
  onEscape?: () => void;
}) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        if (onCmdK) {
          e.preventDefault();
          onCmdK();
        }
      } else if (e.key === "Escape") {
        if (onEscape) {
          e.preventDefault();
          onEscape();
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onCmdK, onEscape]);
}
