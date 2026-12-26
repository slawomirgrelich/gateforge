import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/gateforge/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      base: '/gateforge/',
      scope: '/gateforge/',
      includeAssets: ['icon.svg', 'manifest.json'],
      // Jedyny manifest: public/manifest.json (linkowany w index.html)
      manifest: false,
      workbox: {
        navigateFallback: 'index.html',
        globPatterns: ['**/*.{js,css,html,svg,json}', 'icon-*.png'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.pathname.startsWith('/gateforge/assets/') && /\.(png|jpe?g|mp3|ogg|wav)$/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'gf-assets', expiration: { maxEntries: 40 } },
          },
        ],
      },
    }),
  ],
});
