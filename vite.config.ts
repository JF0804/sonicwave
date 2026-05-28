import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['favicon.svg', 'favicon.ico', '*.png', '*.jpg'],
      manifest: {
        name: 'SonicVault — Web Music Player',
        short_name: 'SonicVault',
        description: 'A premium local music player. Play and manage your music library from your browser.',
        start_url: '/',
        display: 'standalone',
        background_color: '#0d0d0d',
        theme_color: '#7c3aed',
        orientation: 'portrait-primary',
        categories: ['music', 'entertainment'],
        icons: [
          {
            src: '/favicon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Library',
            url: '/library',
            description: 'Open your music library',
          },
          {
            name: 'Playlists',
            url: '/playlists',
            description: 'Open your playlists',
          },
        ],
      },
      workbox: {
        // Cache the entire app shell for offline use
        globPatterns: ['**/*.{js,css,html,ico,svg,png,jpg,woff2,woff}'],
        // Navigate fallback: serve index.html for all navigation requests (SPA routing)
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],
        // Cache strategy for runtime requests
        runtimeCaching: [
          {
            // Cache local music files accessed via File API — not network cached
            urlPattern: /^blob:/,
            handler: 'NetworkOnly',
          },
        ],
        cleanupOutdatedCaches: true,
      },
      devOptions: {
        // Enable SW in dev mode so you can test without building
        enabled: false,
      },
    }),
  ],
})

