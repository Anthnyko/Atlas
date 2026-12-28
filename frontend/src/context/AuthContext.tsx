import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import axios from 'axios'
import * as authApi from '../api/auth'
import type { Credentials, User } from '../api/auth'

interface AuthContextValue { user: User | null; loading: boolean; unreachable: boolean; retry: () => void; login: (credentials: Credentials) => Promise<void>; logout: () => Promise<void> }
const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(authApi.hasToken)
  const [unreachable, setUnreachable] = useState(false)

  const restoreSession = useCallback(() => {
    if (!authApi.hasToken()) return
    authApi.getCurrentUser()
      .then((restored) => { setUser(restored); setUnreachable(false) })
      .catch((error) => {
        // Only a 401 means the token is bad. Anything else is the server
        // being down or still waking up, so keep the user signed in.
        const rejected = axios.isAxiosError(error) && error.response?.status === 401
        if (rejected) authApi.clearToken()
        setUnreachable(!rejected)
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(restoreSession, [restoreSession])

  const retry = useCallback(() => { setLoading(true); restoreSession() }, [restoreSession])
  const login = useCallback(async (credentials: Credentials) => { setUser(await authApi.login(credentials)); setUnreachable(false) }, [])
  const logout = useCallback(async () => { await authApi.logout(); setUser(null) }, [])
  const value = useMemo(() => ({ user, loading, unreachable, retry, login, logout }), [user, loading, unreachable, retry, login, logout])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}
