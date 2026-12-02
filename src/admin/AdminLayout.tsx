import { useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { Loading } from '../components/States'
import { useAuth } from './AuthContext'
import Login from './Login'

const LINKS = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/networks', label: 'Affiliate Networks' },
  { to: '/admin/settings', label: 'Settings' },
]

export default function AdminLayout() {
  const { session, isAdmin, loading, signOut } = useAuth()
  const [open, setOpen] = useState(false)

  if (loading) return <Loading label="Checking login…" />
  // Not logged in, or logged in but not an admin: show login only. No admin screen is rendered.
  if (!session || !isAdmin) return <Login />

  return (
    <div className="min-h-screen bg-ivory lg:flex">
      <aside className={`${open ? 'block' : 'hidden'} border-b border-ink/10 bg-white lg:block lg:min-h-screen lg:w-64 lg:flex-none lg:border-b-0 lg:border-r`}>
        <div className="hidden p-6 lg:block"><Logo /></div>
        <nav className="flex flex-col px-3 py-3 lg:py-0" aria-label="Admin">
          {LINKS.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `px-3 py-2.5 text-sm transition-colors ${isActive ? 'bg-ink text-ivory' : 'hover:bg-ink/5'}`}
            >
              {l.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-6 border-t border-ink/10 p-4 text-xs text-ink/60">
          <p className="truncate">{session.user.email}</p>
          <div className="mt-3 flex gap-3">
            <Link to="/" className="underline">View site</Link>
            <button onClick={signOut} className="underline">Log out</button>
          </div>
        </div>
      </aside>
      <div className="flex-1">
        <div className="flex items-center justify-between border-b border-ink/10 bg-white px-5 py-3 lg:hidden">
          <Logo />
          <button className="btn-outline btn-sm" onClick={() => setOpen(!open)} aria-expanded={open}>Menu</button>
        </div>
        <div className="mx-auto max-w-6xl p-5 sm:p-8"><Outlet /></div>
      </div>
    </div>
  )
}
