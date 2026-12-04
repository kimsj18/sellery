/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

/** package.json의 version (vite.config.ts에서 넣어요) */
declare const __APP_VERSION__: string

/** Supabase 주소·공개 키. 변수 SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY에서 vite.config.ts가 넣어요. 없으면 빈 문자열. */
declare const __SUPABASE_URL__: string
declare const __SUPABASE_PUBLISHABLE_KEY__: string
