import { Link } from 'react-router-dom'
import { useSeo } from '../lib/utils'

export default function NotFound() {
  useSeo('Page not found — PAVANI MNP')
  return (
    <div className="container-x py-28 text-center">
      <p className="eyebrow">Error 404</p>
      <h1 className="mt-4 text-5xl sm:text-6xl">Page not found</h1>
      <p className="mx-auto mt-4 max-w-md text-ink/60">The page you are looking for does not exist, or the product is no longer published.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link to="/" className="btn-dark">Go home</Link>
        <Link to="/products" className="btn-outline">Browse products</Link>
      </div>
    </div>
  )
}
