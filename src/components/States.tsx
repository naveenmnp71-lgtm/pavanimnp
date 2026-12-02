import { Link } from 'react-router-dom'
import { isConfigured } from '../lib/supabase'

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-sm text-ink/60" role="status" aria-live="polite">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-gold border-t-transparent" />
      {label}
    </div>
  )
}

export function SkeletonGrid({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3 lg:grid-cols-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="animate-pulse">
          <div className="aspect-[4/5] bg-ink/5" />
          <div className="mt-3 h-3 w-1/3 bg-ink/5" />
          <div className="mt-2 h-4 w-4/5 bg-ink/5" />
        </div>
      ))}
    </div>
  )
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: { to: string; label: string } }) {
  return (
    <div className="border border-dashed border-ink/20 px-6 py-16 text-center">
      <p className="font-serif text-2xl">{title}</p>
      {text && <p className="mx-auto mt-2 max-w-md text-sm text-ink/60">{text}</p>}
      {action && (
        <Link to={action.to} className="btn-outline btn-sm mt-6">
          {action.label}
        </Link>
      )}
    </div>
  )
}

export function ErrorBox({ message }: { message: string }) {
  return (
    <div className="border border-red-300 bg-red-50 px-5 py-4 text-sm text-red-800" role="alert">
      <p className="font-medium">Something went wrong</p>
      <p className="mt-1">{message}</p>
    </div>
  )
}

export function SetupNotice() {
  if (isConfigured) return null
  return (
    <div className="bg-ink px-5 py-3 text-center text-xs text-ivory" role="alert">
      Database not connected yet. Follow the README steps to add your Supabase keys — the site will then show your products.
    </div>
  )
}
