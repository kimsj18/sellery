import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { Logo } from '../components/Logo'
import { useAuth } from '../features/auth/useAuth'

function Splash() {
  return (
    <div className="splash" aria-label="불러오는 중">
      <Logo height={64} />
    </div>
  )
}

/**
 * 로그인 전에 열려던 주소. 카카오·구글 로그인은 다른 사이트에 다녀오니까 sessionStorage(이 탭에서만)에 둬요.
 * 메일의 [초대 수락하기]처럼 로그인 안 된 채로 연 주소로, 로그인 뒤 돌아가려고요.
 * 앱을 처음 열 때의 주소(location.key가 'default')만 기억해요. 앱 안에서 로그아웃할 때 그 화면을 기억하지 않게요.
 */
const AFTER_LOGIN_KEY = 'sellery.afterLogin'

/** 우리 화면 주소만 받아요 ("//다른사이트" 같은 건 버려요) */
function savedPath(): string | null {
  const path = sessionStorage.getItem(AFTER_LOGIN_KEY)
  return path && path.startsWith('/') && !path.startsWith('//') ? path : null
}

/** 로그인해야 볼 수 있는 화면 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { loading, session } = useAuth()
  const location = useLocation()
  if (loading) return <Splash />
  if (!session) {
    if (location.key === 'default' && location.pathname !== '/') {
      sessionStorage.setItem(AFTER_LOGIN_KEY, location.pathname + location.search)
    }
    return <Navigate to="/login" replace />
  }
  // 돌아왔으면 지워요
  sessionStorage.removeItem(AFTER_LOGIN_KEY)
  return children
}

/** 로그인했으면 안 보여 주는 화면 (로그인, 가입). 로그인하면 열려던 주소나 내 책으로 가요. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { loading, session } = useAuth()
  if (loading) return <Splash />
  if (session) return <Navigate to={savedPath() ?? '/books'} replace />
  return children
}
