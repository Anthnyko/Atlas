import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Logo from './Logo'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const handleLogout = async () => { await logout(); navigate('/login') }
  const linkClass = ({ isActive }: { isActive: boolean }) => `button-quiet px-3 ${isActive ? 'bg-raised text-ink' : ''}`

  return <header className="border-b bg-white">
    <nav className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-4 sm:px-6">
      <Link to="/" className="mr-3 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sea sm:mr-5"><Logo /></Link>
      <NavLink to="/" end className={linkClass}>Decks</NavLink>
      <NavLink to="/search" className={linkClass}>Search</NavLink>
      <div className="ml-auto flex min-w-0 items-center gap-3">
        <span className="hidden truncate text-sm text-ink-muted sm:block">{user?.email}</span>
        <button onClick={handleLogout} className="button-quiet -mr-2">Log out</button>
      </div>
    </nav>
  </header>
}
