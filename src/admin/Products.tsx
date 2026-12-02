import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAsync } from '../lib/useAsync'
import { formatPrice } from '../lib/utils'
import { Empty, ErrorBox, Loading } from '../components/States'
import type { Category, Product } from '../lib/types'

export default function Products() {
  const [reload, setReload] = useState(0)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [cat, setCat] = useState('')
  const [sort, setSort] = useState('newest')
  const [msg, setMsg] = useState<string | null>(null)

  const { data, error, loading } = useAsync(async () => {
    const [p, c] = await Promise.all([
      supabase.from('products').select('*').order('created_at', { ascending: false }),
      supabase.from('categories').select('*').order('name'),
    ])
    if (p.error) throw new Error(p.error.message)
    if (c.error) throw new Error(c.error.message)
    return { products: (p.data ?? []) as Product[], cats: (c.data ?? []) as Category[] }
  }, [reload])

  const rows = useMemo(() => {
    if (!data) return []
    let r = data.products.filter((p) => {
      if (status && p.status !== status) return false
      if (cat && p.category_id !== cat) return false
      if (q.trim()) {
        const s = q.trim().toLowerCase()
        return p.name.toLowerCase().includes(s) || (p.brand ?? '').toLowerCase().includes(s)
      }
      return true
    })
    r = [...r].sort((a, b) => {
      switch (sort) {
        case 'name': return a.name.localeCompare(b.name)
        case 'price_asc': return (a.current_price ?? Infinity) - (b.current_price ?? Infinity)
        case 'price_desc': return (b.current_price ?? -1) - (a.current_price ?? -1)
        default: return +new Date(b.created_at) - +new Date(a.created_at)
      }
    })
    return r
  }, [data, q, status, cat, sort])

  const togglePublish = async (p: Product) => {
    const next = p.status === 'published' ? 'draft' : 'published'
    const patch: Partial<Product> = { status: next }
    if (next === 'published' && !p.publish_date) patch.publish_date = new Date().toISOString()
    const { error: e } = await supabase.from('products').update(patch).eq('id', p.id)
    setMsg(e ? `Could not update: ${e.message}` : next === 'published' ? `"${p.name}" is now live.` : `"${p.name}" moved to drafts.`)
    setReload((n) => n + 1)
  }

  const remove = async (p: Product) => {
    if (!window.confirm(`Delete "${p.name}" permanently? This cannot be undone.`)) return
    const { error: e } = await supabase.from('products').delete().eq('id', p.id)
    setMsg(e ? `Could not delete: ${e.message}` : `"${p.name}" deleted.`)
    setReload((n) => n + 1)
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="eyebrow">Manage</p><h1 className="mt-1 text-4xl">Products</h1></div>
        <Link to="/admin/products/new" className="btn-dark">+ Add product</Link>
      </div>

      {msg && <p className="mt-4 border border-gold bg-white px-4 py-3 text-sm" role="status">{msg}</p>}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div><label className="label" htmlFor="p-q">Search</label><input id="p-q" className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or brand" /></div>
        <div><label className="label" htmlFor="p-s">Status</label>
          <select id="p-s" className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option><option value="published">Published</option><option value="draft">Draft</option>
          </select></div>
        <div><label className="label" htmlFor="p-c">Category</label>
          <select id="p-c" className="input" value={cat} onChange={(e) => setCat(e.target.value)}>
            <option value="">All</option>{data?.cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div><label className="label" htmlFor="p-o">Sort</label>
          <select id="p-o" className="input" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest</option><option value="name">Name A–Z</option>
            <option value="price_asc">Price low–high</option><option value="price_desc">Price high–low</option>
          </select></div>
      </div>

      <div className="mt-6">
        {loading && <Loading />}
        {error && <ErrorBox message={error} />}
        {data && rows.length === 0 && (
          <Empty title={data.products.length === 0 ? 'No products yet' : 'No products match'} text={data.products.length === 0 ? 'Add your first product to get started.' : 'Try clearing a filter.'} action={data.products.length === 0 ? { to: '/admin/products/new', label: 'Add product' } : undefined} />
        )}
        {rows.length > 0 && (
          <div className="overflow-x-auto border border-ink/10 bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-ink/10 text-xs uppercase tracking-widest text-ink/50">
                <tr><th className="p-3">Product</th><th className="p-3">Price</th><th className="p-3">Status</th><th className="p-3">Flags</th><th className="p-3 text-right">Actions</th></tr>
              </thead>
              <tbody>
                {rows.map((p) => (
                  <tr key={p.id} className="border-b border-ink/5 last:border-0">
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-12 flex-none overflow-hidden bg-ink/5">{p.images?.[0] && <img src={p.images[0]} alt="" loading="lazy" className="h-full w-full object-cover" />}</div>
                        <div><p className="font-medium">{p.name}</p><p className="text-xs text-ink/50">{p.brand}</p></div>
                      </div>
                    </td>
                    <td className="p-3">{formatPrice(p.current_price, p.currency) || '—'}</td>
                    <td className="p-3"><span className={`px-2 py-1 text-xs ${p.status === 'published' ? 'bg-green-100 text-green-800' : 'bg-ink/10 text-ink/70'}`}>{p.status}</span></td>
                    <td className="p-3 text-xs text-ink/60">{[p.is_featured && 'Featured', p.is_trending && 'Trending', p.is_todays_pick && 'Pick'].filter(Boolean).join(', ') || '—'}</td>
                    <td className="p-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        <Link to={`/admin/products/${p.id}`} className="btn-outline btn-sm">Edit</Link>
                        <button onClick={() => togglePublish(p)} className="btn-outline btn-sm">{p.status === 'published' ? 'Unpublish' : 'Publish'}</button>
                        <button onClick={() => remove(p)} className="btn btn-sm border-red-300 text-red-700 hover:bg-red-50">Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
