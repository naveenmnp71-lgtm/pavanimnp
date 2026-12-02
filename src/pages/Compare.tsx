import { Link } from 'react-router-dom'
import { fetchCategories, fetchNetworks, fetchProductsByIds, openAffiliate } from '../lib/data'
import { useAsync } from '../lib/useAsync'
import { effectiveDiscount, formatPrice, isSafeHttpUrl, useSeo } from '../lib/utils'
import { useCompare } from '../lib/compare'
import { Empty, ErrorBox, Loading } from '../components/States'
import { isConfigured } from '../lib/supabase'

export default function Compare() {
  useSeo('Compare Products — PAVANI MNP', 'Compare products side by side.')
  const { ids, toggle, clear } = useCompare()
  const key = ids.join(',')

  const { data, error, loading } = useAsync(async () => {
    if (!isConfigured || ids.length === 0) return { products: [], categories: [], networks: [] }
    const [products, categories, networks] = await Promise.all([fetchProductsByIds(ids), fetchCategories(), fetchNetworks()])
    // keep the order the visitor chose
    products.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id))
    return { products, categories, networks }
  }, [key])

  const rows: { label: string; render: (i: number) => React.ReactNode }[] = data
    ? [
        { label: 'Brand', render: (i) => data.products[i].brand || '—' },
        { label: 'Category', render: (i) => data.categories.find((c) => c.id === data.products[i].category_id)?.name || '—' },
        { label: 'Price', render: (i) => formatPrice(data.products[i].current_price, data.products[i].currency) || '—' },
        { label: 'Original price', render: (i) => formatPrice(data.products[i].original_price, data.products[i].currency) || '—' },
        { label: 'Discount', render: (i) => { const d = effectiveDiscount(data.products[i]); return d ? `${d}%` : '—' } },
        { label: 'Available in', render: (i) => data.products[i].countries.join(', ') || '—' },
        { label: 'Tags', render: (i) => data.products[i].tags.join(', ') || '—' },
      ]
    : []

  return (
    <div className="container-x py-12 sm:py-16">
      <p className="eyebrow">Compare</p>
      <h1 className="mt-2 text-4xl sm:text-5xl">Product comparison</h1>
      <p className="mt-3 text-sm text-ink/60">Details shown are those entered by PAVANI MNP. Always confirm price and availability with the retailer.</p>

      <div className="mt-10">
        {loading && <Loading />}
        {error && <ErrorBox message={error} />}
        {!loading && data && data.products.length === 0 && (
          <Empty title="Nothing to compare yet" text="Use the “+ Compare” button on any product card to add up to four products." action={{ to: '/products', label: 'Browse products' }} />
        )}
        {data && data.products.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr>
                    <th className="w-36 p-3" />
                    {data.products.map((p) => (
                      <th key={p.id} className="p-3 align-top font-normal">
                        <Link to={`/product/${p.slug}`} className="block">
                          <div className="aspect-square w-full max-w-[200px] overflow-hidden bg-ink/5">
                            {p.images?.[0] && <img src={p.images[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover" />}
                          </div>
                          <span className="mt-2 block font-serif text-lg hover:text-goldDark">{p.name}</span>
                        </Link>
                        <button onClick={() => toggle(p.id)} className="mt-1 text-xs text-ink/50 underline underline-offset-2 hover:text-ink">Remove</button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.label} className="border-t border-ink/10">
                      <th scope="row" className="p-3 text-xs font-medium uppercase tracking-widest text-ink/50">{r.label}</th>
                      {data.products.map((p, i) => <td key={p.id} className="p-3">{r.render(i)}</td>)}
                    </tr>
                  ))}
                  <tr className="border-t border-ink/10">
                    <th className="p-3" />
                    {data.products.map((p) => (
                      <td key={p.id} className="p-3">
                        {isSafeHttpUrl(p.affiliate_url) || isSafeHttpUrl(p.destination_url) ? (
                          <button className="btn-dark btn-sm" onClick={() => openAffiliate(p, data.networks)}>Buy Now ↗</button>
                        ) : <span className="text-xs text-ink/50">Link coming soon</span>}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="mt-6 text-xs text-ink/50">Buy Now buttons are affiliate links. We may earn a commission at no extra cost to you.</p>
            <button onClick={clear} className="btn-outline btn-sm mt-4">Clear comparison</button>
          </>
        )}
      </div>
    </div>
  )
}
