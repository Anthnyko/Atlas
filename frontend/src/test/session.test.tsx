import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, type AxiosResponse } from 'axios'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import api from '../api/axios'
import { AuthProvider } from '../context/AuthContext'
import AppRouter from '../router/AppRouter'

const alice = { id: 1, email: 'alice@example.com' }
const networkError = new AxiosError('Network Error', 'ERR_NETWORK')
const httpError = (status: number, detail: unknown) =>
  new AxiosError('failed', 'ERR', undefined, undefined, { status, data: { detail } } as AxiosResponse)

const renderApp = (path = '/') =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider><AppRouter /></AuthProvider>
    </MemoryRouter>,
  )

const signedInApi = async (url: string) => ({ data: url === '/auth/me' ? alice : [] })

describe('session', () => {
  const saved = new Map<string, string>()

  beforeEach(() => {
    vi.restoreAllMocks()
    saved.clear()
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
      removeItem: (key: string) => saved.delete(key),
    })
  })

  it('stays signed in when the server is unreachable, and recovers on retry', async () => {
    saved.set('atlas_token', 'valid')
    const get = vi.spyOn(api, 'get').mockRejectedValue(networkError)
    renderApp()

    const retry = await screen.findByRole('button', { name: 'Try again' })
    expect(saved.get('atlas_token')).toBe('valid')

    get.mockImplementation(signedInApi as never)
    await userEvent.click(retry)
    expect(await screen.findByText('Your decks')).toBeInTheDocument()
  })

  it('signs out when the server rejects the token', async () => {
    saved.set('atlas_token', 'expired')
    vi.spyOn(api, 'get').mockRejectedValue(httpError(401, 'Invalid or expired token.'))
    renderApp()

    expect(await screen.findByText('Sign in to Atlas')).toBeInTheDocument()
    expect(saved.has('atlas_token')).toBe(false)
  })

  it('shows the login page without calling the API when there is no token', async () => {
    const get = vi.spyOn(api, 'get')
    renderApp()

    expect(await screen.findByText('Sign in to Atlas')).toBeInTheDocument()
    expect(get).not.toHaveBeenCalled()
  })

  it('logs out even if the logout request fails', async () => {
    saved.set('atlas_token', 'valid')
    vi.spyOn(api, 'get').mockImplementation(signedInApi as never)
    vi.spyOn(api, 'post').mockRejectedValue(networkError)
    renderApp()

    await userEvent.click(await screen.findByRole('button', { name: 'Log out' }))
    expect(await screen.findByText('Sign in to Atlas')).toBeInTheDocument()
    expect(saved.has('atlas_token')).toBe(false)
  })

  it.each([
    ['/register', 'Create account'],
    ['/login', 'Sign in'],
  ])('shows validation errors on %s instead of a blank page', async (path, button) => {
    vi.spyOn(api, 'post').mockRejectedValue(
      httpError(422, [{ loc: ['body', 'email'], msg: 'value is not a valid email address' }]),
    )
    renderApp(path)

    await userEvent.type(screen.getByLabelText('Email'), 'a@b')
    await userEvent.type(screen.getByLabelText('Password'), 'password1')
    await userEvent.click(screen.getByRole('button', { name: button }))

    await waitFor(() =>
      expect(screen.getByText('value is not a valid email address')).toBeInTheDocument(),
    )
  })
})
