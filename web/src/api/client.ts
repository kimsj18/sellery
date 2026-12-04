import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

// Supabase를 부르는 곳은 src/api/ 폴더뿐이에요.
// 2단계(Spring)로 옮길 때 이 폴더 안만 바꾸면 화면은 그대로 써요.

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

/** .env.local에 Supabase 주소와 키를 넣었는지 */
export const isConfigured = Boolean(url && key)

export const supabase = createClient<Database>(url ?? 'http://localhost:54321', key ?? 'not-configured', {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
})
