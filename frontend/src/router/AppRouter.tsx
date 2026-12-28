import { ViewTransition } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import Navbar from '../components/Navbar'
import { useAuth } from '../context/AuthContext'
import Login from '../pages/Login'
import Register from '../pages/Register'
import Dashboard from '../pages/Dashboard'
import DeckView from '../pages/DeckView'
import CardEditor from '../pages/CardEditor'
import StudySession from '../pages/StudySession'
import PracticeSession from '../pages/PracticeSession'
import Search from '../pages/Search'

function ProtectedLayout() {
  const { user, loading, unreachable, retry } = useAuth(); const location = useLocation()
  if (loading) return <main className="flex min-h-screen items-center justify-center text-ink-soft">Loading…</main>
  if (unreachable) return <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center text-ink-soft">
    <p>Can’t reach the server. It may be waking up, which can take a minute.</p>
    <button className="button-primary" onClick={retry}>Try again</button>
  </main>
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  return <>
    <Navbar />
    <ViewTransition key={location.pathname} enter="page" exit="page" default="none"><Outlet /></ViewTransition>
  </>
}

export default function AppRouter() {
  return <Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route element={<ProtectedLayout />}>
      <Route path="/" element={<Dashboard />} />
      <Route path="/deck/:id" element={<DeckView />} />
      <Route path="/deck/:id/edit" element={<CardEditor />} />
      <Route path="/study/:id" element={<StudySession />} />
      <Route path="/practice/:id" element={<PracticeSession />} />
      <Route path="/search" element={<Search />} />
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
}
