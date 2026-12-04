import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { CeleryMark } from '../components/Logo'
import { useAuth } from '../features/auth/useAuth'

function Splash() {
  return (
    <div className="splash" aria-label="불러오는 중">
      <CeleryMark size={56} />
    </div>
  )
}

/** 로그인해야 볼 수 있는 화면 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { loading, session } = useAuth()
  if (loading) return <Splash />
  if (!session) return <Navigate to="/login" replace />
  return children
}

/** 로그인했으면 안 보여 주는 화면 (로그인, 가입) */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { loading, session } = useAuth()
  if (loading) return <Splash />
  if (session) return <Navigate to="/books" replace />
  return children
}
