import api from './axios'

export interface User { id: number; email: string }
export interface Credentials { email: string; password: string }
interface LoginResponse { access_token?: string; token_type?: string; user?: User }

const TOKEN_KEY = 'atlas_token'
export const hasToken = () => localStorage.getItem(TOKEN_KEY) !== null
export const clearToken = () => localStorage.removeItem(TOKEN_KEY)

export const register = async (credentials: Credentials) =>
  (await api.post<User>('/auth/register', credentials)).data

export const login = async (credentials: Credentials) => {
  const { data } = await api.post<LoginResponse>('/auth/login', credentials)
  if (data.access_token) localStorage.setItem(TOKEN_KEY, data.access_token)
  return data.user ?? (await getCurrentUser())
}

export const getCurrentUser = async () => (await api.get<User>('/auth/me')).data

export const logout = async () => {
  try {
    await api.post('/auth/logout')
  } catch {
    // The token may have expired or the server may be down. Sign out here anyway.
  } finally {
    clearToken()
  }
}
