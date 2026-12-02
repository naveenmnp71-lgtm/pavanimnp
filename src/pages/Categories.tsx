import { Link } from 'react-router-dom'
import { fetchCategories } from '../lib/data'
import { useAsync } from '../lib/useAsync'
import { useSeo } from '../lib/utils'
import { Empty, ErrorBox, Loading } from '../components/States'
import { isConfigured } from '../lib/supabase'

export default function Categories() {
  useSeo('Categories — PAVANI MNP', 'Browse all product categories.')
  const { data, error, loading } = useAsync(() => (isConfigured ? fetchCategories() : Promise.resolve([])), [])

  return (
    <div className="container-x py-12 sm:py-16">
      <p className="eyebrow">Browse</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">Categories</h1>

      <div className="mt-10">
        {loading && <Loading />}
        {error && <ErrorBox message={error} />}
        {!loading && !error && data && data.length === 0 && (
          <Empty title="No categories yet" text="Categories you create in the admin area will appear here." />
        )}
        {data && data.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.filter((c) => !c.parent_id).map((c) => {
              const subs = data.filter((s) => s.parent_id === c.id)
              return (
                <div key={c.id} className="card p-6 transition-colors hover:border-gold">
                  <Link to={`/products?category=${c.slug}`} className="font-serif text-2xl hover:text-goldDark">{c.name}</Link>
                  {c.description && <p className="mt-2 text-sm text-ink/60">{c.description}</p>}
                  {subs.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-2">
                      {subs.map((s) => (
                        <li key={s.id}>
                          <Link to={`/products?category=${s.slug}`} className="border border-ink/15 px-3 py-1 text-xs hover:border-gold hover:text-goldDark">{s.name}</Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
