import { isConfigured } from './client'

// Supabase 에러를 화면에 보여 줄 한국어 문장으로 바꿔요.

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: '이메일이나 비밀번호가 맞지 않아요.',
  email_not_confirmed: '메일함에서 가입 확인 메일의 링크를 먼저 눌러 주세요.',
  user_already_exists: '이미 가입한 이메일이에요. 로그인해 주세요.',
  email_exists: '이미 가입한 이메일이에요. 로그인해 주세요.',
  weak_password: '비밀번호가 너무 쉬워요. 8자 이상으로 정해 주세요.',
  over_email_send_rate_limit: '메일을 너무 자주 보냈어요. 잠시 뒤에 다시 해 주세요.',
  over_request_rate_limit: '요청이 너무 많아요. 잠시 뒤에 다시 해 주세요.',
  validation_failed: '이메일 형식을 확인해 주세요.',
}

export class AppError extends Error {}

export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error
  if (!isConfigured) return new AppError('Supabase 연결 설정이 아직 없어요. web/.env.local을 채워 주세요.')

  const e = error as { code?: string; message?: string; status?: number }

  if (e.code && AUTH_MESSAGES[e.code]) return new AppError(AUTH_MESSAGES[e.code])

  // 가입 트리거가 실패하면 (거의 닉네임 중복) 이 문장이 와요.
  if (e.message?.includes('Database error saving new user')) {
    return new AppError('이미 쓰는 닉네임이에요. 다른 닉네임으로 해 주세요.')
  }

  // PostgreSQL 에러 코드
  if (e.code === '23505') return new AppError('이미 같은 이름으로 등록돼 있어요.')
  if (e.code === '23503') return new AppError('다른 기록에 쓰이고 있어서 지울 수 없어요.')
  if (e.code === '23514') return new AppError('입력한 값을 다시 확인해 주세요.')
  if (e.code === '42501') return new AppError('이 기록을 바꿀 권한이 없어요.')

  if (e.message === 'Failed to fetch' || e.message?.includes('NetworkError')) {
    return new AppError('인터넷 연결을 확인해 주세요.')
  }

  return new AppError(e.message ?? '알 수 없는 문제가 생겼어요.')
}

/** 카카오·구글 로그인에서 돌아온 주소의 에러(error, error_code, error_description)를 한국어 문장으로 바꿔요. */
export function toOAuthError(p: { error: string | null; code: string | null; description: string | null }): AppError {
  if (p.error === 'access_denied') return new AppError('로그인을 취소했어요.')
  if (p.code && AUTH_MESSAGES[p.code]) return new AppError(AUTH_MESSAGES[p.code])
  if (p.description?.includes('Database error saving new user')) {
    return new AppError('가입하지 못했어요. 잠시 뒤에 다시 해 주세요.')
  }
  if (p.description?.includes('email from external provider')) {
    return new AppError('로그인한 계정에서 이메일을 받지 못했어요.')
  }
  return new AppError(`로그인하지 못했어요. 다시 해 주세요.${p.description ? ` (${p.description})` : ''}`)
}

/** Supabase 응답의 error가 있으면 던지고, 없으면 data를 돌려줘요. (error가 없으면 data가 있어요) */
export function check<T>(res: { data: T; error: unknown }): NonNullable<T> {
  if (res.error) throw toAppError(res.error)
  return res.data as NonNullable<T>
}
