import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function renameExcalidrawToLifeDrawPlugin() {
  return {
    name: 'rename-excalidraw-to-lifedraw',
    enforce: 'pre',
    transform(code, id) {
      const normalized = id.replace(/\\/g, '/')
      if (!normalized.includes('@excalidraw/excalidraw/dist/')) return null

      if (normalized.includes('/locales/')) {
        return {
          code: code.replace(/Excalidraw\+/g, 'LIFEDraw').replace(/Excalidraw/g, 'LIFEDraw'),
          map: null,
        }
      }

      const next = code
        .replace(/Excalidraw\+/g, 'LIFEDraw')
        .replace(/Made with Excalidraw/g, 'Made with LIFEDraw')
        .replace(/Excalidraw Library/g, 'LIFEDraw Library')
        .replace(/Install Excalidraw locally \(PWA\)/g, 'Install LIFEDraw locally (PWA)')
        .replace(/Mermaid to Excalidraw/g, 'Mermaid to LIFEDraw')
        .replace(/Excalidraw's servers/g, 'LIFEDraw servers')
        .replace(/Excalidraw server/g, 'LIFEDraw server')
        .replace(/valid Excalidraw JSON data/g, 'valid LIFEDraw JSON data')
        .replace(/rendered as image in Excalidraw\./g, 'rendered as image in LIFEDraw.')
        .replace(/encryption in Excalidraw/g, 'encryption in LIFEDraw')
        .replace(/Excalidraw library files/g, 'LIFEDraw library files')
        .replace(/Excalidraw library file/g, 'LIFEDraw library file')
        .replace(/Excalidraw files/g, 'LIFEDraw files')
        .replace(/Excalidraw file/g, 'LIFEDraw file')
        .replace(/Excalidraw Embedded Content/g, 'LIFEDraw Embedded Content')
        .replace(/Excalidraw links/g, 'LIFEDraw links')
        .replace(/extension:"excalidraw",description:"LIFEDraw file"/g, 'extension:"lifedraw",description:"LIFEDraw file"')
        .replace(/extension:"excalidrawlib",description:"LIFEDraw library file"/g, 'extension:"lifedrawlib",description:"LIFEDraw library file"')
        .replace(/e\?\.name\?\.endsWith\("\.excalidrawlib"\)/g, '(e?.name?.endsWith(".excalidrawlib")||e?.name?.endsWith(".lifedrawlib"))')
        .replace(/e\?\.name\?\.endsWith\("\.excalidraw"\)/g, '(e?.name?.endsWith(".excalidraw")||e?.name?.endsWith(".lifedraw"))')

      return next === code ? null : { code: next, map: null }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  base: '/',
  plugins: [
    renameExcalidrawToLifeDrawPlugin(),
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'favicon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'LIFE - Personal Operating System',
        short_name: 'LIFE',
        description: 'Calm personal operating system with tasks, schedule timeline, LIFEDraw boards, notes, habits, expenses OCR & Google sync',
        theme_color: '#225BFF',
        background_color: '#111112',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        icons: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ],
        share_target: {
          action: '/links',
          method: 'GET',
          params: {
            title: 'title',
            text: 'text',
            url: 'url'
          }
        }
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        // Canvas: LIFEDraw's main chunk is ~1.8 MB, over the default 2 MiB-ish margin.
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        // Drawing fonts are ~13 MB; cache each on first use instead of on install.
        globIgnores: ['**/excalidraw-assets/**'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/excalidraw-assets/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'excalidraw-assets',
              expiration: { maxEntries: 300, maxAgeSeconds: 60 * 60 * 24 * 365 }
            }
          },
          {
            urlPattern: /^https:\/\/sheets\.googleapis\.com/,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'google-sheets-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 1 week
              }
            }
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 1 month
              }
            }
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src')
    }
  }
})
