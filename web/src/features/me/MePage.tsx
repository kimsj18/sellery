import { useState } from 'react'
import { useNavigate } from 'react-router'
import { signOut } from '../../api/auth'
import { toAppError } from '../../api/errors'
import { InstallButton } from '../../components/InstallButton'
import { Logo } from '../../components/Logo'
import { PageHeader } from '../../components/PageHeader'
import { BackgroundPicker } from './BackgroundPicker'
import { DeleteAccount } from './DeleteAccount'
import { NicknameCard } from './NicknameCard'

export function MePage() {
  const navigate = useNavigate()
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

      <NicknameCard />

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
