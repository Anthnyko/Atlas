import { Link } from 'react-router-dom'

export default function BackLink({ to, children }: { to: string; children: string }) {
  return <Link to={to} className="link group">
    <span className="inline-block transition-transform duration-150 group-hover:-translate-x-0.5">←</span> {children}
  </Link>
}
