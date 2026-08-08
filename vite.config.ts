import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

// Static hosts differ in where the app lives: Cloudflare Pages / Netlify / a custom domain
// serve from the root, while a GitHub Pages *project* site serves from /<repo>/. Everything
// (asset URLs, the manifest, the service worker scope) has to agree, so it comes from one
// env var. Deploy workflows set it; local dev and root deployments need nothing.
const base = process.env.VITE_BASE ?? '/';

export default defineConfig(() => {
  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // Elderly users will never tap an "update available" prompt, so updates apply silently.
        registerType: 'autoUpdate',
        manifest: {
          name: 'AgeCall - Easy Family Phone',
          short_name: 'AgeCall',
          description: 'One-tap WhatsApp calling launcher for elderly family members.',
          // Relative so the manifest stays correct under a repo subpath.
          start_url: '.',
          scope: '.',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#F8FAFC',
          theme_color: '#16A34A',
          icons: [
            {src: 'icon-192.png', sizes: '192x192', type: 'image/png'},
            {src: 'icon-512.png', sizes: '512x512', type: 'image/png'},
            {
              src: 'icon-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Precache the real built output. The previous hand-written service worker listed
          // dev-only paths (/src/main.tsx), so nothing usable was ever cached.
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webmanifest}'],
          // Contact photos live in localStorage, not here; the bundled demo portraits are
          // fetched on demand instead of bloating the install-time precache.
          runtimeCaching: [
            {
              urlPattern: ({request}) => request.destination === 'image',
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'agecall-images',
                expiration: {maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 30},
              },
            },
          ],
          cleanupOutdatedCaches: true,
        },
        devOptions: {
          // Keep the service worker out of the way while developing.
          enabled: false,
        },
      }),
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
