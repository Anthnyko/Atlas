import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Logo from './Logo'

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const tab = ['/', '/search'].indexOf(useLocation().pathname)
  const handleLogout = async () => { await logout(); navigate('/login') }

  const tabClass = ({ isActive }: { isActive: boolean }) => `button-quiet relative w-[72px] hover:bg-transparent ${isActive ? 'text-ink' : ''}`

  return <header className="border-b bg-white">
    <nav className="mx-auto flex h-14 max-w-6xl items-center gap-1 px-4 sm:px-6">
      <Link to="/" className="mr-3 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sea sm:mr-5"><Logo /></Link>
      <div className="relative flex">
        {/* Slides behind the current tab. Both tabs are the same width, so it only has to move by its own. */}
        <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-[72px] rounded-lg bg-raised transition-[transform,opacity] duration-300 ${tab === 1 ? 'translate-x-full' : ''} ${tab < 0 ? 'opacity-0' : ''}`} />
        <NavLink to="/" end className={tabClass}>Decks</NavLink>
        <NavLink to="/search" className={tabClass}>Search</NavLink>
      </div>
      <div className="ml-auto flex min-w-0 items-center gap-3">
        <span className="hidden truncate text-sm text-ink-muted sm:block">{user?.email}</span>
        <button onClick={handleLogout} className="button-quiet -mr-2">Log out</button>
      </div>
    </nav>
  </header>
}
