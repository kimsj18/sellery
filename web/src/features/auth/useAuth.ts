import { createContext, useContext } from 'react'
import type { Session } from '../../api/auth'
import type { Profile } from '../../api/types'

export interface AuthState {
  /** 처음 세션을 확인하는 중 */
  loading: boolean
  session: Session | null
  profile: Profile | null
}

export const AuthContext = createContext<AuthState>({ loading: true, session: null, profile: null })

export function useAuth(): AuthState {
  return useContext(AuthContext)
}
