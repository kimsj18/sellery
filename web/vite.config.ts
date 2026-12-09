import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

/**
 * 아이콘 주소 뒤에 붙이는 버전(?v=). 아이콘을 바꾸면 올려요(index.html의 ?v=도 같이).
 * 주소가 같으면 폰 홈 화면·브라우저·서비스 워커가 예전 아이콘을 계속 써요.
 * 2: 2026-12-10 새 sellery 로고
 */
const ICON_VERSION = 2

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Supabase 주소·공개 키는 SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY 두 이름만 골라서 화면 코드에 넣어요.
  // (SUPABASE_로 시작하는 변수를 통째로 열면, 나중에 넣을지 모르는 service_role 키까지 사이트에 공개돼요.)
  // 로컬은 web/의 env 파일에서, Vercel은 프로젝트 Environment Variables에서 읽어요.
  const env = loadEnv(mode, process.cwd(), 'SUPABASE_')

  return {
    define: {
      __APP_VERSION__: JSON.stringify(pkg.version),
      __SUPABASE_URL__: JSON.stringify(env.SUPABASE_URL ?? ''),
      __SUPABASE_PUBLISHABLE_KEY__: JSON.stringify(env.SUPABASE_PUBLISHABLE_KEY ?? ''),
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
        // 아이콘은 npm run icons로 로고 그림에서 만들어요 (scripts/icons.mjs)
        includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png'],
        manifest: {
          name: 'sellery',
          short_name: 'sellery',
          description: '만들고 파는 사람들을 위한 셀러리',
          lang: 'ko',
          start_url: '/',
          scope: '/',
          display: 'standalone',
          background_color: '#E8EFDA',
          theme_color: '#E8EFDA',
          icons: [
            { src: `pwa-64x64.png?v=${ICON_VERSION}`, sizes: '64x64', type: 'image/png' },
            { src: `pwa-192x192.png?v=${ICON_VERSION}`, sizes: '192x192', type: 'image/png' },
            { src: `pwa-512x512.png?v=${ICON_VERSION}`, sizes: '512x512', type: 'image/png' },
            {
              src: `maskable-icon-512x512.png?v=${ICON_VERSION}`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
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
  }
})
