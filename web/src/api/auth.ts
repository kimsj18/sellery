import type { Session } from '@supabase/supabase-js'
import { supabase } from './client'
import { AppError, check, toAppError, toOAuthError } from './errors'
import type { LoginProvider, Profile, SocialProvider } from './types'

export type { Session }

/**
 * 카카오·구글 로그인 화면으로 넘어가요. 처음 로그인하면 가입이 돼요.
 * 마치면 /login으로 돌아오고, supabase-js가 주소에서 세션을 꺼내 저장해요.
 * 돌아올 주소는 Supabase 대시보드 Redirect URLs에 있어야 해요.
 */
export async function signInWithProvider(provider: SocialProvider): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${window.location.origin}/login` },
  })
  if (error) throw toAppError(error)
}

/** 소셜 로그인에서 돌아온 주소에 에러가 있으면 한국어 에러로 돌려줘요. 없으면 null. */
export function readLoginRedirectError(): AppError | null {
  const hash = new URLSearchParams(window.location.hash.slice(1))
  const query = new URLSearchParams(window.location.search)
  const params = hash.has('error') || hash.has('error_description') ? hash : query
  const error = params.get('error')
  const description = params.get('error_description')
  if (!error && !description) return null
  return toOAuthError({ error, code: params.get('error_code'), description })
}

/** 주소에 남은 소셜 로그인 에러를 지워요. (새로고침해도 다시 안 뜨게) */
export function clearLoginRedirectError(): void {
  window.history.replaceState(window.history.state, '', window.location.pathname)
}

export async function signOut(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  if (error) throw toAppError(error)
}

export async function getSession(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession()
  return data.session
}

/** 로그인 상태가 바뀔 때마다 불려요. 반환한 함수를 부르면 그만 들어요. */
export function onAuthChange(callback: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session))
  return () => data.subscription.unsubscribe()
}

export async function getMyProfile(session: Session): Promise<Profile> {
  const row = check(
    await supabase
      .from('users')
      .select('user_id, nickname, publisher_name, bg_color')
      .eq('auth_id', session.user.id)
      .single(),
  )
  return {
    userId: row.user_id,
    nickname: row.nickname,
    publisherName: row.publisher_name,
    email: session.user.email || null,
    provider: toLoginProvider(session.user.app_metadata.provider),
    bgColor: row.bg_color,
  }
}

/** 배경색 저장 (null = 기본 셀러리색) */
export async function updateMyBgColor(userId: number, bgColor: string | null): Promise<void> {
  const rows = check(await supabase.from('users').update({ bg_color: bgColor }).eq('user_id', userId).select('user_id'))
  if (rows.length === 0) throw new AppError('배경색을 저장하지 못했어요. 다시 로그인해 주세요.')
}

function toLoginProvider(value: unknown): LoginProvider {
  return value === 'kakao' || value === 'google' ? value : 'email'
}
