import { useEffect, useState } from 'react'
import { clearLoginRedirectError, readLoginRedirectError, takeLoginNotice } from '../../api/auth'
import { isConfigured } from '../../api/client'
import { AuthBrand } from './AuthBrand'
import { SocialButtons } from './SocialButtons'

/**
 * 로그인(/login): 카카오·구글만. 처음 로그인하면 바로 가입돼요.
 * 2026-12-07 사용자 결정으로 이메일 로그인·가입하기는 뺐어요.
 */
export function LoginPage() {
  // 카카오·구글 로그인에 실패하고 돌아오면 주소에 에러가 붙어 와요.
  const [redirectError] = useState(() => readLoginRedirectError()?.message ?? null)
  // 탈퇴하고 넘어왔을 때 한 번 보여 주는 안내
  const [notice] = useState(() => takeLoginNotice())

  useEffect(() => {
    if (redirectError) clearLoginRedirectError()
  }, [redirectError])

  return (
    <main className="auth">
      <AuthBrand />

      {!isConfigured && (
        <p className="form-error">Supabase 연결 설정이 없어요. web/.env.local을 채운 뒤 다시 켜 주세요.</p>
      )}

      {notice && (
        <p className="card muted" role="status" style={{ fontSize: 14, textAlign: 'center' }}>
          {notice}
        </p>
      )}

      <section className="card form" style={{ padding: '22px 20px 20px' }}>
        <div className="card-meta" style={{ marginBottom: 0 }}>
          <span style={{ fontFamily: 'var(--f-body)', fontSize: 16, fontWeight: 700, color: 'var(--ink)' }}>로그인</span>
        </div>
        <SocialButtons initialError={redirectError} />
        <p className="muted" style={{ fontSize: 13, textAlign: 'center' }}>
          처음이면 로그인하면서 바로 가입돼요.
        </p>
      </section>
    </main>
  )
}
