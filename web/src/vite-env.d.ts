/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/react" />

/** package.json의 version (vite.config.ts에서 넣어요) */
declare const __APP_VERSION__: string

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
}
