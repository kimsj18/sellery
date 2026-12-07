import { useState } from 'react'
import { useNavigate } from 'react-router'
import { signOut } from '../../api/auth'
import { toAppError } from '../../api/errors'
import type { LoginProvider } from '../../api/types'
import { InstallButton } from '../../components/InstallButton'
import { Logo } from '../../components/Logo'
import { PageHeader } from '../../components/PageHeader'
import { useAuth } from '../auth/useAuth'
import { BackgroundPicker } from './BackgroundPicker'
import { DeleteAccount } from './DeleteAccount'

const PROVIDER_LABEL: Record<LoginProvider, string | null> = {
  email: null,
  kakao: '카카오로 로그인',
  google: 'Google로 로그인',
}

export function MePage() {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const account = profile ? [profile.email, PROVIDER_LABEL[profile.provider]].filter(Boolean).join(' · ') : ''
  const [error, setError] = useState<string | null>(null)

  async function logout() {
    setError(null)
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (err) {
      setError(toAppError(err).message)
    }
  }

  return (
    <div className="page">
      <PageHeader title="나" />

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <span className="muted" style={{ fontSize: 13 }}>
          닉네임
        </span>
        <span style={{ fontSize: 20, fontWeight: 700 }}>{profile?.nickname ?? '…'}</span>
        <span className="muted" style={{ fontSize: 14 }}>
          {account}
        </span>
      </section>

      <BackgroundPicker />

      <InstallButton />

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="btn btn-outline btn-block" onClick={logout}>
        로그아웃
      </button>

      <DeleteAccount />

      <footer style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 24 }}>
        <Logo height={24} />
        <span className="muted num" style={{ fontSize: 12 }}>
          v{__APP_VERSION__}
        </span>
      </footer>
    </div>
  )
}
