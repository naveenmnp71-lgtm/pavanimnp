import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchCategories, fetchProducts, type ProductQuery } from '../lib/data'
import { useAsync } from '../lib/useAsync'
import { useSeo } from '../lib/utils'
import { ProductGrid } from '../components/ProductCard'
import { Empty, ErrorBox, SkeletonGrid } from '../components/States'
import { isConfigured } from '../lib/supabase'

type Mode = 'all' | 'trending' | 'deals' | 'picks'

const COPY: Record<Mode, { title: string; eyebrow: string; blurb: string; emptyTitle: string }> = {
  all: { title: 'All Products', eyebrow: 'Collection', blurb: 'Browse everything we have published.', emptyTitle: 'No products match your filters' },
  trending: { title: 'Trending Products', eyebrow: 'Trending', blurb: 'Products we are currently highlighting.', emptyTitle: 'No trending products yet' },
  deals: { title: 'Best Deals', eyebrow: 'Deals', blurb: 'Products with a listed discount. Prices and availability are set by the retailer and can change.', emptyTitle: 'No deals right now' },
  picks: { title: "Today's Picks", eyebrow: 'Handpicked', blurb: 'Our picks for today.', emptyTitle: "No picks selected today" },
}

export default function Listing({ mode = 'all' }: { mode?: Mode }) {
  const copy = COPY[mode]
  useSeo(`${copy.title} — PAVANI MNP`, copy.blurb)
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const categorySlug = params.get('category') ?? ''
  const country = params.get('country') ?? ''
  const featured = params.get('featured') === '1'
  const sort = (params.get('sort') as ProductQuery['sort']) || (mode === 'deals' ? 'discount_desc' : 'newest')

  const { data: categories } = useAsync(() => (isConfigured ? fetchCategories() : Promise.resolve([])), [])
  const categoryId = useMemo(() => categories?.find((c) => c.slug === categorySlug)?.id, [categories, categorySlug])

  const { data, error, loading } = useAsync(async () => {
    if (!isConfigured) return []
    if (categorySlug && !categories) return []
    return fetchProducts({
      search: q,
      categoryId: categorySlug ? categoryId ?? '00000000-0000-0000-0000-000000000000' : undefined,
      country: country || undefined,
      sort,
      featured: featured || undefined,
      trending: mode === 'trending' || undefined,
      todaysPick: mode === 'picks' || undefined,
      dealsOnly: mode === 'deals' || undefined,
    })
  }, [q, categorySlug, categoryId, country, sort, featured, mode, categories])

  const set = (key: string, value: string) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    setParams(next, { replace: true })
  }

  return (
    <div className="container-x py-12 sm:py-16">
      <p className="eyebrow">{copy.eyebrow}</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">{copy.title}</h1>
      <p className="mt-3 max-w-2xl text-ink/70">{copy.blurb}</p>
      <p className="mt-2 text-xs text-ink/50">Some links on this site are affiliate links.</p>

      <div className="mt-8 grid gap-3 border-y border-ink/10 py-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="label" htmlFor="f-q">Search</label>
          <input id="f-q" className="input" value={q} onChange={(e) => set('q', e.target.value)} placeholder="Name, brand…" />
        </div>
        <div>
          <label className="label" htmlFor="f-cat">Category</label>
          <select id="f-cat" className="input" value={categorySlug} onChange={(e) => set('category', e.target.value)}>
            <option value="">All categories</option>
            {categories?.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-country">Country</label>
          <select id="f-country" className="input" value={country} onChange={(e) => set('country', e.target.value)}>
            <option value="">Any country</option>
            {['IN', 'US', 'GB', 'CA', 'AU', 'AE', 'SG', 'DE'].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-sort">Sort by</label>
          <select id="f-sort" className="input" value={sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="newest">Newest</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
            <option value="discount_desc">Biggest discount</option>
          </select>
        </div>
      </div>

      <div className="mt-10">
        {loading && <SkeletonGrid />}
        {error && <ErrorBox message={error} />}
        {!loading && !error && data && data.length === 0 && (
          <Empty
            title={isConfigured ? copy.emptyTitle : 'Database not connected yet'}
            text={isConfigured ? 'Try clearing a filter, or check back soon.' : 'Follow the README to connect Supabase.'}
          />
        )}
        {!loading && data && data.length > 0 && (
          <>
            <p className="mb-6 text-sm text-ink/60">{data.length} product{data.length > 1 ? 's' : ''}</p>
            <ProductGrid products={data} />
          </>
        )}
      </div>
    </div>
  )
}
