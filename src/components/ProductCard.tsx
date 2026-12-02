import { Link } from 'react-router-dom'
import type { Product } from '../lib/types'
import { effectiveDiscount, formatPrice } from '../lib/utils'
import { useCompare } from '../lib/compare'

export function ProductCard({ product }: { product: Product }) {
  const { ids, toggle, max } = useCompare()
  const picked = ids.includes(product.id)
  const discount = effectiveDiscount(product)
  const image = product.images?.[0]

  return (
    <article className="group page-fade">
      <Link to={`/product/${product.slug}`} className="block" aria-label={product.name}>
        <div className="relative aspect-[4/5] overflow-hidden bg-ink/5">
          {image ? (
            <img
              src={image}
              alt={product.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center font-serif text-sm tracking-widest text-ink/30">PAVANI MNP</div>
          )}
          {discount !== null && (
            <span className="absolute left-3 top-3 bg-ink px-2 py-1 text-[11px] font-medium tracking-wider text-gold">-{discount}%</span>
          )}
          {product.is_trending && (
            <span className="absolute right-3 top-3 border border-gold bg-ivory/90 px-2 py-1 text-[11px] uppercase tracking-wider text-goldDark">Trending</span>
          )}
        </div>
        <div className="mt-3">
          {product.brand && <p className="text-[11px] uppercase tracking-[0.2em] text-ink/50">{product.brand}</p>}
          <h3 className="mt-1 line-clamp-2 font-serif text-base leading-snug sm:text-lg">{product.name}</h3>
          {product.current_price !== null && (
            <p className="mt-1 text-sm">
              <span className="font-medium">{formatPrice(product.current_price, product.currency)}</span>
              {product.original_price !== null && product.original_price > (product.current_price ?? 0) && (
                <span className="ml-2 text-ink/40 line-through">{formatPrice(product.original_price, product.currency)}</span>
              )}
            </p>
          )}
        </div>
      </Link>
      <button
        type="button"
        onClick={() => toggle(product.id)}
        disabled={!picked && ids.length >= max}
        aria-pressed={picked}
        className="mt-2 text-xs uppercase tracking-widest text-goldDark underline-offset-4 hover:underline disabled:cursor-not-allowed disabled:opacity-40"
      >
        {picked ? '✓ Added to compare' : '+ Compare'}
      </button>
    </article>
  )
}

export function ProductGrid({ products }: { products: Product[] }) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p) => (
        <ProductCard key={p.id} product={p} />
      ))}
    </div>
  )
}
