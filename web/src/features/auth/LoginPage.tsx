import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { clearLoginRedirectError, readLoginRedirectError, signIn } from '../../api/auth'
import { isConfigured } from '../../api/client'
import { toAppError } from '../../api/errors'
import { Field } from '../../components/Field'
import { AuthBrand } from './AuthBrand'
import { SocialButtons } from './SocialButtons'

export function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // 카카오·구글 로그인에 실패하고 돌아오면 주소에 에러가 붙어 와요.
  const [redirectError] = useState(() => readLoginRedirectError()?.message ?? null)

  useEffect(() => {
    if (redirectError) clearLoginRedirectError()
  }, [redirectError])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      await signIn(email.trim(), password)
      navigate('/books', { replace: true })
    } catch (err) {
      setError(toAppError(err).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth">
      <AuthBrand />

      {!isConfigured && (
        <p className="form-error">Supabase 연결 설정이 없어요. web/.env.local을 채운 뒤 다시 켜 주세요.</p>
      )}

      <form className="card form" onSubmit={onSubmit} style={{ padding: '22px 20px 20px' }}>
        <div className="card-meta" style={{ marginBottom: 0 }}>
          <span style={{ fontFamily: 'var(--f-body)', fontSize: 16, fontWeight: 700, color: 'var(--ink)' }}>로그인</span>
        </div>
        <SocialButtons initialError={redirectError} />
        <div className="divider">또는 이메일로</div>
        <Field label="이메일">
          {(id) => (
            <input
              id={id}
              className="input"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>
        <Field label="비밀번호">
          {(id) => (
            <input
              id={id}
              className="input"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          )}
        </Field>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
          {busy ? '로그인 중…' : '로그인'}
        </button>
      </form>

      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <span className="muted" style={{ fontSize: 14 }}>
          처음 오셨어요?
        </span>
        <Link to="/signup" className="btn btn-outline btn-block">
          가입하기
        </Link>
      </div>
    </main>
  )
}
