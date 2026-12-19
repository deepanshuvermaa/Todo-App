/**
 * Changes to merge into LIFE's existing vite.config (it already uses
 * vite-plugin-pwa). Only the marked parts are new; keep everything else.
 */
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      // ...your existing manifest and options stay as they are...
      workbox: {
        // NEW: Excalidraw's main chunk is ~1.8 MB; the default 2 MiB cap is too close.
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        // NEW: fonts are ~13 MB (mostly CJK). Don't precache them on install...
        globIgnores: ["**/excalidraw-assets/**"],
        // NEW: share links and the API must reach the network, never the SPA shell.
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            // NEW: ...cache each font the first time a canvas uses it (then offline is fine).
            urlPattern: ({ url }) => url.pathname.startsWith("/excalidraw-assets/"),
            handler: "CacheFirst",
            options: {
              cacheName: "excalidraw-assets",
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
});
