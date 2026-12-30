import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: '/yatzy/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Yatzy for to',
        short_name: 'Yatzy',
        description: 'Spill Yatzy for to på samme enhet, også uten nett.',
        theme_color: '#dcc8ff',
        background_color: '#dcc8ff',
        display: 'standalone',
        start_url: '/yatzy/',
        scope: '/yatzy/',
        lang: 'nb',
        icons: [
          {
            src: 'pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            src: 'pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webmanifest,woff2,txt}'],
        navigateFallback: '/yatzy/index.html',
      },
    }),
  ],
  test: {
    environment: 'node',
  },
})
