import { canvasConfig } from "./config";

declare global {
  interface Window {
    EXCALIDRAW_ASSET_PATH?: string | string[];
  }
}

/**
 * Excalidraw loads its fonts from `${EXCALIDRAW_ASSET_PATH}fonts/...` and falls
 * back to a public CDN. Serving them ourselves keeps the canvas working offline
 * in the PWA. Must run before the first Excalidraw render (the editor page
 * imports this module first).
 */
if (typeof window !== "undefined" && !window.EXCALIDRAW_ASSET_PATH) {
  window.EXCALIDRAW_ASSET_PATH = canvasConfig.assetPath;
}

export {};
