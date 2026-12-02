import { FormEvent, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Logo } from './Logo'
import { SetupNotice } from './States'
import { useCompare } from '../lib/compare'
import { supabase, isConfigured } from '../lib/supabase'
import { fetchSettings } from '../lib/data'
import { useAsync } from '../lib/useAsync'

const NAV = [
  { to: '/products', label: 'All Products' },
  { to: '/categories', label: 'Categories' },
  { to: '/trending', label: 'Trending' },
  { to: '/deals', label: 'Best Deals' },
  { to: '/todays-picks', label: "Today's Picks" },
  { to: '/compare', label: 'Compare' },
]

function Header() {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { ids } = useCompare()

  useEffect(() => setOpen(false), [pathname])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(`/products?q=${encodeURIComponent(q.trim())}`)
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-ivory/95 backdrop-blur">
      <div className="container-x flex h-16 items-center justify-between gap-6">
        <Logo />
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `relative text-sm tracking-wide transition-colors hover:text-goldDark ${isActive ? 'text-goldDark' : 'text-ink'}`
              }
            >
              {n.label}
              {n.to === '/compare' && ids.length > 0 && (
                <span className="ml-1 rounded-full bg-gold px-1.5 text-[10px] text-ink">{ids.length}</span>
              )}
            </NavLink>
          ))}
        </nav>
        <form onSubmit={submit} className="hidden items-center md:flex" role="search">
          <label htmlFor="site-search" className="sr-only">Search products</label>
          <input
            id="site-search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search products"
            className="w-44 border-b border-ink/30 bg-transparent py-1 text-sm outline-none transition-all focus:w-60 focus:border-goldDark"
          />
        </form>
        <button
          type="button"
          className="lg:hidden"
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <span className="block h-0.5 w-6 bg-ink" />
          <span className="mt-1.5 block h-0.5 w-6 bg-ink" />
          <span className="mt-1.5 block h-0.5 w-6 bg-ink" />
        </button>
      </div>
      {open && (
        <div className="border-t border-ink/10 bg-ivory lg:hidden">
          <form onSubmit={submit} className="container-x pt-4" role="search">
            <label htmlFor="m-search" className="sr-only">Search products</label>
            <input id="m-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="input" />
          </form>
          <nav className="container-x flex flex-col py-4" aria-label="Mobile">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className="border-b border-ink/10 py-3 text-base">
                {n.label}
              </NavLink>
            ))}
          </nav>
        </div>
      )}
    </header>
  )
}

function Newsletter() {
  const [email, setEmail] = useState('')
  const [consent, setConsent] = useState(false)
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle')
  const [msg, setMsg] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!consent) return
    setState('busy')
    const { error } = await supabase.from('newsletter_subscribers').insert({ email: email.trim().toLowerCase(), consent: true })
    if (error) {
      if (error.code === '23505') { setState('done'); setMsg('You are already subscribed. Thank you!') }
      else { setState('error'); setMsg('Could not subscribe right now. Please check the email and try again.') }
      return
    }
    setState('done')
    setMsg('Thank you for subscribing.')
  }

  if (state === 'done') return <p className="text-sm text-gold" role="status">{msg}</p>

  return (
    <form onSubmit={submit} className="max-w-md">
      <label htmlFor="nl-email" className="sr-only">Email address</label>
      <div className="flex">
        <input
          id="nl-email"
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          className="w-full border border-ivory/30 bg-transparent px-4 py-3 text-sm text-ivory outline-none placeholder:text-ivory/40 focus:border-gold"
        />
        <button className="btn-gold" disabled={!consent || state === 'busy'}>Subscribe</button>
      </div>
      <label className="mt-3 flex items-start gap-2 text-xs text-ivory/60">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5" />
        I agree to receive occasional emails from PAVANI MNP and understand I can unsubscribe at any time.
      </label>
      {state === 'error' && <p className="mt-2 text-xs text-red-300" role="alert">{msg}</p>}
    </form>
  )
}

function Footer() {
  const { data: settings } = useAsync(() => (isConfigured ? fetchSettings() : Promise.resolve({} as Record<string, string>)), [])
  const newsletterOn = settings?.newsletter_enabled === 'true'
  return (
    <footer className="mt-24 bg-ink text-ivory">
      <div className="container-x grid gap-12 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm text-ivory/60">Discover More. Choose Better. A curated product discovery platform.</p>
          {newsletterOn && (
            <div className="mt-8">
              <p className="eyebrow mb-3">Newsletter</p>
              <Newsletter />
            </div>
          )}
        </div>
        <div>
          <p className="eyebrow mb-4">Explore</p>
          <ul className="space-y-2 text-sm text-ivory/70">
            {NAV.map((n) => (
              <li key={n.to}><Link className="hover:text-gold" to={n.to}>{n.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <p className="eyebrow mb-4">Company</p>
          <ul className="space-y-2 text-sm text-ivory/70">
            <li><Link className="hover:text-gold" to="/about">About Us</Link></li>
            <li><Link className="hover:text-gold" to="/contact">Contact Us</Link></li>
            <li><Link className="hover:text-gold" to="/privacy-policy">Privacy Policy</Link></li>
            <li><Link className="hover:text-gold" to="/terms">Terms &amp; Conditions</Link></li>
            <li><Link className="hover:text-gold" to="/affiliate-disclosure">Affiliate Disclosure</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-ivory/10">
        <p className="container-x py-5 text-xs text-ivory/50">
          © {new Date().getFullYear()} PAVANI MNP. As an affiliate, we may earn a commission when you buy through links on this site, at no extra cost to you.
        </p>
      </div>
    </footer>
  )
}

function CompareBar() {
  const { ids, clear } = useCompare()
  const { pathname } = useLocation()
  if (ids.length === 0 || pathname === '/compare') return null
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gold bg-ink px-5 py-3 text-ivory">
      <div className="container-x flex items-center justify-between gap-4 text-sm">
        <span>{ids.length} product{ids.length > 1 ? 's' : ''} selected for comparison</span>
        <span className="flex gap-3">
          <button onClick={clear} className="text-ivory/60 underline-offset-4 hover:underline">Clear</button>
          <Link to="/compare" className="btn-gold btn-sm">Compare now</Link>
        </span>
      </div>
    </div>
  )
}

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => window.scrollTo(0, 0), [pathname])
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:bg-gold focus:px-3 focus:py-2">Skip to content</a>
      <SetupNotice />
      <Header />
      <main id="main" className="flex-1 page-fade">
        <Outlet />
      </main>
      <Footer />
      <CompareBar />
    </div>
  )
}
