import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

// Supabase를 부르는 곳은 src/api/ 폴더뿐이에요.
// 2단계(Spring)로 옮길 때 이 폴더 안만 바꾸면 화면은 그대로 써요.

const url = __SUPABASE_URL__ || undefined
const key = __SUPABASE_PUBLISHABLE_KEY__ || undefined

/** SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY를 넣었는지 (vite.config.ts 참고) */
export const isConfigured = Boolean(url && key)

export const supabase = createClient<Database>(url ?? 'http://localhost:54321', key ?? 'not-configured', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
