import { useEffect } from "react";

/**
 * Excalidraw uses single-letter tool keys (R, O, A, T, …) and Ctrl/Cmd+K
 * (add link). LIFE's global shortcut hook listens on `window` for Ctrl+K,
 * Ctrl+Shift+K, Escape, Ctrl/Alt combos and plain letters, so both would fire.
 *
 * Excalidraw itself also listens on `window`, so the editor cannot simply stop
 * propagation. Instead it raises a flag while open, and the app's shortcut
 * handler skips when it is set (MERGE.md, step 5):
 *
 *   if (isCanvasEditorActive()) return;
 */
const ATTR = "data-life-canvas-active";
let activeEditors = 0;

export function isCanvasEditorActive(): boolean {
  return typeof document !== "undefined" && document.documentElement.hasAttribute(ATTR);
}

export function useCanvasKeyboardFlag(): void {
  useEffect(() => {
    activeEditors++;
    document.documentElement.setAttribute(ATTR, "");
    return () => {
      activeEditors--;
      if (activeEditors === 0) document.documentElement.removeAttribute(ATTR);
    };
  }, []);
}
