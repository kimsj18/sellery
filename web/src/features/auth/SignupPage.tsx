import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { signUp } from '../../api/auth'
import { toAppError } from '../../api/errors'
import { Field } from '../../components/Field'
import { AuthBrand } from './AuthBrand'
import { SocialButtons } from './SocialButtons'

export function SignupPage() {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError('비밀번호는 8자 이상으로 정해 주세요.')
      return
    }
    setBusy(true)
    try {
      const { needsEmailConfirm } = await signUp({ email: email.trim(), password, nickname: nickname.trim() })
      if (needsEmailConfirm) setSentTo(email.trim())
      else navigate('/books', { replace: true })
    } catch (err) {
      setError(toAppError(err).message)
    } finally {
      setBusy(false)
    }
  }

  if (sentTo) {
    return (
      <main className="auth">
        <AuthBrand />
        <div className="card form">
          <p className="form-notice">
            <strong>{sentTo}</strong>로 가입 확인 메일을 보냈어요. 메일의 링크를 누르면 바로 시작할 수 있어요.
          </p>
          <Link to="/login" className="btn btn-primary btn-block">
            로그인 화면으로
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="auth">
      <AuthBrand />

      <form className="card form" onSubmit={onSubmit} style={{ padding: '22px 20px 20px' }}>
        <div className="card-meta" style={{ marginBottom: 0 }}>
          <span style={{ fontFamily: 'var(--f-body)', fontSize: 16, fontWeight: 700, color: 'var(--ink)' }}>가입하기</span>
        </div>
        <SocialButtons />
        <div className="divider">또는 이메일로 가입</div>
        <Field label="닉네임" required hint="다른 제작자에게 보이는 이름이에요. 나중에 바꿀 수 있어요.">
          {(id) => (
            <input
              id={id}
              className="input"
              autoComplete="nickname"
              required
              maxLength={50}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
            />
          )}
        </Field>
        <Field label="이메일" required>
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
        <Field label="비밀번호" required hint="8자 이상">
          {(id) => (
            <input
              id={id}
              className="input"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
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
          {busy ? '가입하는 중…' : '가입하기'}
        </button>
      </form>

      <p className="muted" style={{ textAlign: 'center', fontSize: 14, marginTop: 'auto' }}>
        이미 가입했어요? <Link to="/login">로그인</Link>
      </p>
    </main>
  )
}
