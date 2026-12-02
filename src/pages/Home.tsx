import { FormEvent, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchCategories, fetchProducts } from '../lib/data'
import { useAsync } from '../lib/useAsync'
import { useSeo } from '../lib/utils'
import { ProductGrid } from '../components/ProductCard'
import { Empty, ErrorBox, SkeletonGrid } from '../components/States'
import { isConfigured } from '../lib/supabase'
import type { Product } from '../lib/types'
import { LOGO_SRC } from '../components/Logo'

function Section({ eyebrow, title, to, products }: { eyebrow: string; title: string; to: string; products: Product[] }) {
  if (products.length === 0) return null
  return (
    <section className="container-x mt-20">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">{title}</h2>
        </div>
        <Link to={to} className="text-sm underline-offset-4 hover:text-goldDark hover:underline">View all →</Link>
      </div>
      <ProductGrid products={products} />
    </section>
  )
}

export default function Home() {
  useSeo('PAVANI MNP — Discover More. Choose Better.', 'A premium product discovery platform. Explore, compare and choose better. Some links are affiliate links.')
  const [q, setQ] = useState('')
  const navigate = useNavigate()

  const { data, error, loading } = useAsync(async () => {
    if (!isConfigured) return null
    const [categories, trending, deals, featured, newest, picks] = await Promise.all([
      fetchCategories(),
      fetchProducts({ trending: true, limit: 4 }),
      fetchProducts({ dealsOnly: true, sort: 'discount_desc', limit: 4 }),
      fetchProducts({ featured: true, limit: 4 }),
      fetchProducts({ limit: 8 }),
      fetchProducts({ todaysPick: true, limit: 4 }),
    ])
    return { categories, trending, deals, featured, newest, picks }
  }, [])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    navigate(`/products?q=${encodeURIComponent(q.trim())}`)
  }

  const noProducts = data && data.newest.length === 0

  return (
    <>
      <section className="relative overflow-hidden border-b border-ink/10">
        <div className="container-x grid items-center gap-10 py-16 sm:py-24 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="eyebrow">Curated Product Discovery</p>
            <h1 className="mt-5 text-5xl leading-[1.05] sm:text-6xl lg:text-7xl">
              Discover More.<br />
              <span className="italic text-goldDark">Choose Better.</span>
            </h1>
            <p className="mt-6 max-w-xl text-base text-ink/70 sm:text-lg">
              A refined place to explore, compare and choose products with clarity. Hand-picked, clearly presented, and always transparent about affiliate links.
            </p>
            <form onSubmit={submit} className="mt-10 flex max-w-xl" role="search">
              <label htmlFor="hero-search" className="sr-only">Search products</label>
              <input
                id="hero-search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by product, brand or keyword"
                className="input border-r-0"
              />
              <button className="btn-dark whitespace-nowrap">Search</button>
            </form>
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              <Link to="/trending" className="btn-outline btn-sm">Trending</Link>
              <Link to="/deals" className="btn-outline btn-sm">Best Deals</Link>
              <Link to="/todays-picks" className="btn-outline btn-sm">Today&apos;s Picks</Link>
            </div>
          </div>
          <div className="hidden lg:col-span-5 lg:block" aria-hidden="true">
            <div className="relative mx-auto max-w-sm">
              <img
                src={LOGO_SRC}
                alt="Pavani MNP — Sarees, Dresses, Fashion Designs"
                width={512}
                height={512}
                className="aspect-square w-full rounded-full object-cover shadow-xl ring-1 ring-gold/60"
              />
            </div>
          </div>
        </div>
      </section>

      {loading && <div className="container-x mt-16"><SkeletonGrid count={4} /></div>}
      {error && <div className="container-x mt-16"><ErrorBox message={error} /></div>}
      {!isConfigured && !loading && (
        <div className="container-x mt-16">
          <Empty title="Almost ready" text="Connect your Supabase database (see the README) and add your first product from /#/admin. Products you publish will appear here automatically." />
        </div>
      )}

      {data && data.categories.length > 0 && (
        <section className="container-x mt-20">
          <p className="eyebrow">Featured Categories</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">Shop by category</h2>
          <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
            {data.categories.filter((c) => !c.parent_id).slice(0, 8).map((c) => (
              <Link
                key={c.id}
                to={`/products?category=${c.slug}`}
                className="group relative flex aspect-[4/3] items-end overflow-hidden border border-ink/10 bg-white p-4 transition-colors hover:border-gold"
              >
                {c.image_url && <img src={c.image_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-80 transition-transform duration-700 group-hover:scale-105" />}
                <span className={`relative font-serif text-lg ${c.image_url ? 'bg-ivory/90 px-2 py-1' : ''}`}>{c.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {noProducts && (
        <div className="container-x mt-16">
          <Empty title="No products published yet" text="Log in to the admin area and publish your first product. It will show up here automatically." />
        </div>
      )}

      {data && (
        <>
          <Section eyebrow="Trending" title="Trending products" to="/trending" products={data.trending} />
          <Section eyebrow="Best Deals" title="Best deals right now" to="/deals" products={data.deals} />
          <Section eyebrow="Editor's Picks" title="Editor's picks" to="/products?featured=1" products={data.featured} />
          <Section eyebrow="Just In" title="New arrivals" to="/products" products={data.newest.slice(0, 4)} />
          <Section eyebrow="Recommended" title="Recommended for you" to="/todays-picks" products={data.picks} />

          {data.newest.length > 1 && (
            <section className="container-x mt-24">
              <div className="grid items-center gap-8 border border-ink/10 bg-white p-8 sm:p-12 md:grid-cols-2">
                <div>
                  <p className="eyebrow">Compare</p>
                  <h2 className="mt-2 text-3xl sm:text-4xl">Side by side, made simple</h2>
                  <p className="mt-4 text-ink/70">Select up to four products using the “+ Compare” button on any card and see price, brand and details in one clean view.</p>
                </div>
                <div className="md:text-right">
                  <Link to="/compare" className="btn-dark">Open comparison</Link>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </>
  )
}
