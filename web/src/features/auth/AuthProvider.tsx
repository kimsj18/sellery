import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { getMyProfile, getSession, onAuthChange, type Session } from '../../api/auth'
import { queryKeys } from '../../lib/queryKeys'
import { applyBackground } from '../../lib/theme'
import { AuthContext } from './useAuth'

/** 로그인 상태를 화면 전체에 나눠 줘요. 화면에서는 useAuth()로 읽어요. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const userIdRef = useRef<string | null | undefined>(undefined)

  useEffect(() => {
    let alive = true
    const apply = (s: Session | null) => {
      const nextId = s?.user.id ?? null
      // 다른 사람으로 바뀌거나 로그아웃하면 이전 사람의 장부를 화면에서 지워요.
      if (userIdRef.current !== undefined && userIdRef.current !== nextId) queryClient.clear()
      userIdRef.current = nextId
      setSession(s)
      setLoading(false)
    }
    getSession().then((s) => alive && apply(s))
    const stop = onAuthChange((s) => alive && apply(s))
    return () => {
      alive = false
      stop()
    }
  }, [queryClient])

  const { data: profile } = useQuery({
    queryKey: queryKeys.me(session?.user.id),
    queryFn: () => getMyProfile(session!),
    enabled: !!session,
    staleTime: Infinity,
  })

  // 계정에 저장한 배경색으로 칠해요(다른 기기에서 바꿨을 수 있어요).
  const bgColor = profile?.bgColor
  const hasProfile = !!profile
  useEffect(() => {
    if (hasProfile) applyBackground(bgColor)
  }, [hasProfile, bgColor])

  return <AuthContext.Provider value={{ loading, session, profile: profile ?? null }}>{children}</AuthContext.Provider>
}
