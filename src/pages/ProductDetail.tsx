import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchNetworks, fetchProductBySlug, fetchProducts, openAffiliate } from '../lib/data'
import { useAsync } from '../lib/useAsync'
import { effectiveDiscount, formatPrice, isSafeHttpUrl, useJsonLd, useSeo } from '../lib/utils'
import { ProductGrid } from '../components/ProductCard'
import { ErrorBox, Loading } from '../components/States'
import { useCompare } from '../lib/compare'
import NotFound from './NotFound'
import { isConfigured } from '../lib/supabase'

export default function ProductDetail() {
  const { slug = '' } = useParams()
  const [imgIndex, setImgIndex] = useState(0)
  const { ids, toggle, max } = useCompare()

  const { data, error, loading } = useAsync(async () => {
    if (!isConfigured) return null
    const product = await fetchProductBySlug(slug)
    if (!product) return { product: null, related: [], networks: [] }
    const [related, networks] = await Promise.all([
      fetchProducts({ categoryId: product.category_id ?? undefined, limit: 5 }),
      fetchNetworks(),
    ])
    return { product, related: related.filter((r) => r.id !== product.id).slice(0, 4), networks }
  }, [slug])

  const product = data?.product ?? null
  useSeo(
    product ? product.seo_title || `${product.name} — PAVANI MNP` : 'Product — PAVANI MNP',
    product ? product.seo_description || product.description?.slice(0, 155) || undefined : undefined
  )

  // Structured data uses only real values the admin entered. No ratings or reviews are invented.
  useJsonLd(
    product
      ? {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.description ?? undefined,
          image: product.images?.length ? product.images : undefined,
          brand: product.brand ? { '@type': 'Brand', name: product.brand } : undefined,
        }
      : null
  )

  if (loading) return <Loading />
  if (error) return <div className="container-x py-12"><ErrorBox message={error} /></div>
  if (!product) return <NotFound />

  const discount = effectiveDiscount(product)
  const canBuy = isSafeHttpUrl(product.affiliate_url) || isSafeHttpUrl(product.destination_url)
  const picked = ids.includes(product.id)
  const network = data?.networks.find((n) => n.id === product.affiliate_network_id)

  return (
    <div className="container-x py-10 sm:py-16">
      <nav className="mb-8 text-xs uppercase tracking-widest text-ink/50" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-goldDark">Home</Link> / <Link to="/products" className="hover:text-goldDark">Products</Link>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <div className="aspect-square overflow-hidden bg-ink/5">
            {product.images?.[imgIndex] ? (
              <img src={product.images[imgIndex]} alt={product.name} className="h-full w-full object-cover" decoding="async" />
            ) : (
              <div className="flex h-full items-center justify-center font-serif tracking-widest text-ink/30">PAVANI MNP</div>
            )}
          </div>
          {product.images && product.images.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto">
              {product.images.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setImgIndex(i)}
                  aria-label={`Show image ${i + 1}`}
                  className={`h-20 w-20 flex-none overflow-hidden border ${i === imgIndex ? 'border-gold' : 'border-ink/10'}`}
                >
                  <img src={src} alt="" loading="lazy" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div>
          {product.brand && <p className="eyebrow">{product.brand}</p>}
          <h1 className="mt-2 text-4xl leading-tight sm:text-5xl">{product.name}</h1>

          {product.current_price !== null && (
            <p className="mt-6 flex flex-wrap items-baseline gap-3">
              <span className="font-serif text-3xl">{formatPrice(product.current_price, product.currency)}</span>
              {product.original_price !== null && product.original_price > product.current_price && (
                <span className="text-lg text-ink/40 line-through">{formatPrice(product.original_price, product.currency)}</span>
              )}
              {discount !== null && <span className="bg-ink px-2 py-1 text-xs tracking-wider text-gold">-{discount}%</span>}
            </p>
          )}
          <p className="mt-1 text-xs text-ink/50">Price shown was entered by PAVANI MNP and may change on the retailer&apos;s site. Please confirm the final price and availability there.</p>

          {product.description && <p className="mt-6 whitespace-pre-line leading-relaxed text-ink/80">{product.description}</p>}

          {product.countries.length > 0 && (
            <p className="mt-6 text-sm"><span className="label inline">Available in</span> {product.countries.join(', ')}</p>
          )}
          {product.tags.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {product.tags.map((t) => <li key={t} className="border border-ink/15 px-3 py-1 text-xs">{t}</li>)}
            </ul>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            {canBuy ? (
              <button type="button" onClick={() => openAffiliate(product, data?.networks ?? [])} className="btn-dark">
                Buy Now{network ? ` on ${network.name.replace(' Associates', '').replace(' Affiliate', '').replace(' Partner Network', '')}` : ''} ↗
              </button>
            ) : (
              <span className="text-sm text-ink/50">Link coming soon.</span>
            )}
            <button type="button" onClick={() => toggle(product.id)} disabled={!picked && ids.length >= max} className="btn-outline">
              {picked ? '✓ In comparison' : '+ Add to compare'}
            </button>
          </div>

          <p className="mt-6 border-l-2 border-gold pl-4 text-xs text-ink/60">
            Affiliate disclosure: this button is an affiliate link. If you buy through it we may earn a commission at no extra cost to you.{' '}
            <Link to="/affiliate-disclosure" className="underline underline-offset-2">Learn more</Link>.
          </p>
        </div>
      </div>

      {data && data.related.length > 0 && (
        <section className="mt-24">
          <p className="eyebrow">You may also like</p>
          <h2 className="mb-8 mt-2 text-3xl">Related products</h2>
          <ProductGrid products={data.related} />
        </section>
      )}
    </div>
  )
}
