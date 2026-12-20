import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

const isCapacitor = process.env.VITE_CAPACITOR === 'true';
const base = isCapacitor ? './' : process.env.VITE_BASE_PATH || './';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    ...(!isCapacitor
      ? [
          VitePWA({
            registerType: 'autoUpdate',
            injectRegister: 'auto',
            includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon-180x180.png'],
            manifest: {
              name: 'Stash — Dota 2 Build Companion',
              short_name: 'Stash',
              description:
                'Fast offline-first Dota 2 hero builds, item progression, skill orders, and matchup notes.',
              display: 'standalone',
              orientation: 'portrait',
              background_color: '#090607',
              theme_color: '#090607',
              start_url: './',
              scope: './',
              icons: [
                {
                  src: 'icons/pwa-192x192.png',
                  sizes: '192x192',
                  type: 'image/png',
                },
                {
                  src: 'icons/pwa-512x512.png',
                  sizes: '512x512',
                  type: 'image/png',
                },
                {
                  src: 'icons/maskable-icon-512x512.png',
                  sizes: '512x512',
                  type: 'image/png',
                  purpose: 'maskable',
                },
                {
                  src: 'icons/icon.svg',
                  sizes: 'any',
                  type: 'image/svg+xml',
                },
              ],
            },
            workbox: {
              globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
              globIgnores: ['**/data/builds.json', '**/data/tips-fa.json'],
              cleanupOutdatedCaches: true,
              clientsClaim: true,
              skipWaiting: true,
              runtimeCaching: [
                {
                  urlPattern: /data\/(builds|tips-fa)\.json(\?.*)?$/i,
                  handler: 'NetworkFirst',
                  options: {
                    cacheName: 'stash-builds-data',
                    networkTimeoutSeconds: 3,
                    expiration: {
                      maxEntries: 6,
                      maxAgeSeconds: 60 * 60 * 24 * 30,
                    },
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                  },
                },
                {
                  urlPattern:
                    /^https:\/\/cdn\.cloudflare\.steamstatic\.com\/apps\/dota2\/images\/dota_react\/.*/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'stash-valve-cdn-images',
                    expiration: {
                      maxEntries: 1500,
                      maxAgeSeconds: 60 * 60 * 24 * 90,
                    },
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                  },
                },
                {
                  urlPattern: /^https:\/\/wsrv\.nl\/\?.*/i,
                  handler: 'CacheFirst',
                  options: {
                    cacheName: 'stash-poster-proxy-images',
                    expiration: {
                      maxEntries: 600,
                      maxAgeSeconds: 60 * 60 * 24 * 30,
                    },
                    cacheableResponse: {
                      statuses: [0, 200],
                    },
                  },
                },
              ],
            },
          }),
        ]
      : []),
  ],
});
