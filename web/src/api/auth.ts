import type { Session } from '@supabase/supabase-js'
import { supabase } from './client'
import { AppError, check, toAppError, toOAuthError } from './errors'
import { removeAllMyPhotos } from './photos'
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

/**
 * 회원 탈퇴. 되돌릴 수 없어요.
 * 1) 올린 사진을 지우고 2) DB가 내 장부·팀 정리·로그인 계정을 한 번에 지운 뒤(delete_my_account)
 * 3) 이 기기의 로그인을 지워요. 계정이 없어져서 서버 로그아웃은 안 해요.
 */
export async function deleteMyAccount(): Promise<void> {
  const { data } = await supabase.auth.getSession()
  const authId = data.session?.user.id
  if (!authId) throw new AppError('로그인이 풀렸어요. 다시 로그인한 뒤 탈퇴해 주세요.')

  await removeAllMyPhotos(authId)
  const { error } = await supabase.rpc('delete_my_account')
  if (error) throw toAppError(error)

  // 로그인 화면에서 "탈퇴했어요"를 한 번 보여 줘요.
  try {
    sessionStorage.setItem(NOTICE_KEY, '탈퇴했어요. 기록은 모두 지웠어요. 그동안 써 주셔서 고마워요.')
  } catch {
    // 못 남겨도 탈퇴는 끝났어요.
  }
  await supabase.auth.signOut({ scope: 'local' })
}

const NOTICE_KEY = 'sellery.notice'

/** 로그인 화면에 한 번만 보여 줄 안내 (탈퇴 뒤). 읽으면 지워요. */
export function takeLoginNotice(): string | null {
  try {
    const notice = sessionStorage.getItem(NOTICE_KEY)
    sessionStorage.removeItem(NOTICE_KEY)
    return notice
  } catch {
    return null
  }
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

/** 닉네임(작가명) 저장. 팀원 화면·페어 판매 기록·팀 초대에 이 이름이 보여요. */
export async function updateMyNickname(userId: number, nickname: string): Promise<void> {
  const { data, error } = await supabase.from('users').update({ nickname }).eq('user_id', userId).select('user_id')
  if (error?.code === '23505') throw new AppError('이미 쓰는 닉네임이에요. 다른 이름으로 해 주세요.')
  if (error?.code === '23514') throw new AppError('닉네임을 적어 주세요.')
  if (error) throw toAppError(error)
  if (!data?.length) throw new AppError('닉네임을 저장하지 못했어요. 다시 로그인해 주세요.')
}

function toLoginProvider(value: unknown): LoginProvider {
  return value === 'kakao' || value === 'google' ? value : 'email'
}
