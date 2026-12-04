import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// https://vite.dev/config/
export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  // 로컬은 5174 고정이에요. 5173은 다른 프로젝트가 써요.
  // 5174가 이미 쓰이고 있으면 다른 번호로 넘어가지 않고 멈춰요. (소셜 로그인 돌아올 주소가 바뀌면 안 돼서)
  server: { port: 5174, strictPort: true },
  preview: { port: 5174, strictPort: true },
  plugins: [
    react(),
    VitePWA({
      // 새 버전은 자동으로 바꾸지 않고 "새 버전이 있어요" 안내만 띄워요.
      registerType: 'prompt',
      includeAssets: ['logo.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
      manifest: {
        name: 'sellery.',
        short_name: 'sellery',
        description: '만들고 파는 사람들을 위한 셀러리',
        lang: 'ko',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#E8EFDA',
        theme_color: '#E8EFDA',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 앱 화면(껍데기)만 저장해요. 장부 데이터(Supabase 응답)는 저장하지 않아요.
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
        navigateFallback: '/index.html',
        runtimeCaching: [
          {
            urlPattern: ({ url }) =>
              url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com',
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 30, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
