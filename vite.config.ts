import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'manifest.json'],
      // Jedyny manifest: public/manifest.json (linkowany w index.html)
      manifest: false,
      workbox: { globPatterns: ['**/*.{js,css,html,svg,json}', 'icon-*.png'] },
    }),
  ],
});
