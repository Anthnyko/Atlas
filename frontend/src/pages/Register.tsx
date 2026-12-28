import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { errorMessage } from '../api/errors'
import AuthLayout from '../components/AuthLayout'
import { register } from '../api/auth'

export default function Register() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await register({ email, password })
      navigate('/login', { state: { notice: 'Account created. Please sign in.' } })
    } catch (err) {
      setError(errorMessage(err, 'Unable to create account.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout>
      <form className="space-y-5" onSubmit={submit}>
        <h1>Create your account</h1>
        {error && <p className="alert">{error}</p>}
        <label className="label">
          <span>Email</span>
          <input
            className="field"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>
        <label className="label">
          <span>Password</span>
          <input
            className="field"
            type="password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="new-password"
          />
        </label>
        <button className="button-primary h-11 w-full" disabled={submitting}>
          {submitting ? 'Creating…' : 'Create account'}
        </button>
        <p className="text-sm text-ink-soft">
          Already registered?{' '}
          <Link className="link font-medium text-sea hover:text-sea-deep" to="/login">Sign in</Link>
        </p>
      </form>
    </AuthLayout>
  )
}
