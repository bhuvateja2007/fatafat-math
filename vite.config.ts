import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: null,
        includeAssets: [],
        manifest: {
          id: '/',
          name: 'Fatafat Math — Think Fast. Think Clear.',
          short_name: 'FatafatMath',
          description:
            'High-speed mental math trainer with 300 sets and 6,000 timed arithmetic challenges across Easy (10s), Normal (15s), and Hard (5s).',
          theme_color: '#090909',
          background_color: '#090909',
          display: 'standalone',
          orientation: 'any',
          start_url: '/',
          scope: '/',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          skipWaiting: true,
          clientsClaim: true,
          cleanupOutdatedCaches: true,
          navigateFallback: '/index.html',
          navigateFallbackDenylist: [/^\/api\//],
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          globIgnores: ['**/social-preview.png'],
          runtimeCaching: [
            {
              urlPattern: ({ url, request }) =>
                url.origin === self.location.origin &&
                (request.destination === 'script' ||
                  request.destination === 'style'),
              handler: 'CacheFirst',
              options: {
                cacheName: 'app-static-assets',
                expiration: {
                  maxEntries: 60,
                  maxAgeSeconds: 60 * 60 * 24 * 30,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        // Keep production PWA (sw.js + manifest.webmanifest) fully enabled while
        // disabling the dev-only SW bridge that invokes import.meta.hot.send()
        // when HMR WebSockets are disabled or proxied.
        devOptions: {
          enabled: false,
        },
      }),
      // Dev-only hardening:
      // 1. Guards Vite 8 @vite/client's ws.send() when HMR WebSocket fails behind a proxy.
      // 2. Neutralizes any stale cached requests to /@vite-plugin-pwa/pwa-entry-point-loaded.
      // 3. Serves a self-unregistering SW for stale /dev-sw.js or /sw.js registrations in dev.
      // Has zero effect on production builds (apply: 'serve').
      {
        name: 'dev-safe-hmr-and-pwa-cleanup',
        apply: 'serve',
        transform(code, id) {
          if (
            (id.includes('/vite/dist/client/client.mjs') ||
              id.includes('@vite/client')) &&
            code.includes('ws.send(JSON.stringify(data));')
          ) {
            return {
              code: code.replace(
                'ws.send(JSON.stringify(data));',
                'if (ws && ws.readyState === 1) ws.send(JSON.stringify(data));',
              ),
              map: null,
            };
          }
          return null;
        },
        configureServer(server) {
          server.middlewares.use((req, res, next) => {
            const url = req.url || '';
            if (url.startsWith('/@vite-plugin-pwa/pwa-entry-point-loaded')) {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
              res.end('export default function registerDevSW() {}\n');
              return;
            }
            if (url.startsWith('/dev-sw.js') || url === '/sw.js' || url.startsWith('/sw.js?')) {
              res.statusCode = 200;
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
              res.setHeader('Clear-Site-Data', '"cache"');
              res.end(
                "self.addEventListener('install', () => self.skipWaiting());\n" +
                  "self.addEventListener('activate', (event) => {\n" +
                  '  event.waitUntil(\n' +
                  '    caches.keys()\n' +
                  '      .then((keys) => Promise.all(keys.map((k) => caches.delete(k))))\n' +
                  '      .then(() => self.registration.unregister())\n' +
                  '  );\n' +
                  '});\n',
              );
              return;
            }
            next();
          });
        },
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
