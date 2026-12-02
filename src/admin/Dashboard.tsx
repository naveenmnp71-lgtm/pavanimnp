import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAsync } from '../lib/useAsync'
import { ErrorBox, Loading } from '../components/States'
import type { Category, ClickRow } from '../lib/types'

const DAY = 86400000

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="card p-5">
      <p className="label">{label}</p>
      <p className="mt-2 font-serif text-4xl">{value}</p>
    </div>
  )
}

function Bars({ rows }: { rows: { label: string; value: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  if (rows.length === 0) return <p className="text-sm text-ink/50">No clicks recorded yet.</p>
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="text-sm">
          <div className="flex justify-between gap-3"><span className="truncate">{r.label}</span><span className="text-ink/60">{r.value}</span></div>
          <div className="mt-1 h-1.5 bg-ink/5"><div className="h-full bg-gold" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </li>
      ))}
    </ul>
  )
}

export default function Dashboard() {
  const { data, error, loading } = useAsync(async () => {
    const count = async (filter?: (q: any) => any) => {
      let q: any = supabase.from('products').select('id', { count: 'exact', head: true })
      if (filter) q = filter(q)
      const { count: c, error: e } = await q
      if (e) throw new Error(e.message)
      return c ?? 0
    }
    const [total, published, draft] = await Promise.all([
      count(),
      count((q) => q.eq('status', 'published')),
      count((q) => q.eq('status', 'draft')),
    ])
    const { count: clickTotal, error: ce } = await supabase.from('affiliate_clicks').select('id', { count: 'exact', head: true })
    if (ce) throw new Error(ce.message)
    // Most recent 5000 clicks are enough for the trend and ranking charts.
    const { data: clicks, error: e2 } = await supabase
      .from('affiliate_clicks').select('*').order('clicked_at', { ascending: false }).limit(5000)
    if (e2) throw new Error(e2.message)
    const { data: cats } = await supabase.from('categories').select('*')
    return { total, published, draft, clickTotal: clickTotal ?? 0, clicks: (clicks ?? []) as ClickRow[], cats: (cats ?? []) as Category[] }
  }, [])

  const stats = useMemo(() => {
    if (!data) return null
    const byProduct = new Map<string, number>()
    const byCat = new Map<string, number>()
    for (const c of data.clicks) {
      const pn = c.product_name || 'Deleted product'
      byProduct.set(pn, (byProduct.get(pn) ?? 0) + 1)
      const cn = data.cats.find((x) => x.id === c.category_id)?.name || 'Uncategorised'
      byCat.set(cn, (byCat.get(cn) ?? 0) + 1)
    }
    const top = (m: Map<string, number>) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([label, value]) => ({ label, value }))

    const now = Date.now()
    const daily: { label: string; value: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const start = new Date(now - i * DAY); start.setHours(0, 0, 0, 0)
      const end = start.getTime() + DAY
      daily.push({
        label: start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        value: data.clicks.filter((c) => { const t = new Date(c.clicked_at).getTime(); return t >= start.getTime() && t < end }).length,
      })
    }
    const monthly = new Map<string, number>()
    for (const c of data.clicks) {
      const k = new Date(c.clicked_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })
      monthly.set(k, (monthly.get(k) ?? 0) + 1)
    }
    return { products: top(byProduct), cats: top(byCat), daily, monthly: [...monthly.entries()].slice(0, 6).map(([label, value]) => ({ label, value })).reverse() }
  }, [data])

  if (loading) return <Loading />
  if (error) return <ErrorBox message={error} />
  if (!data || !stats) return null

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Overview</p>
          <h1 className="mt-1 text-4xl">Dashboard</h1>
        </div>
        <Link to="/admin/products/new" className="btn-dark">+ Add product</Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Total products" value={data.total} />
        <Stat label="Published" value={data.published} />
        <Stat label="Drafts" value={data.draft} />
        <Stat label="Affiliate clicks" value={data.clickTotal} />
      </div>
      <p className="mt-3 text-xs text-ink/50">These are button clicks recorded on this site. Sales and commission are only visible inside your affiliate network accounts.</p>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section className="card p-6"><h2 className="mb-4 text-xl">Most clicked products</h2><Bars rows={stats.products} /></section>
        <section className="card p-6"><h2 className="mb-4 text-xl">Clicks by category</h2><Bars rows={stats.cats} /></section>
        <section className="card p-6"><h2 className="mb-4 text-xl">Last 14 days</h2><Bars rows={stats.daily} /></section>
        <section className="card p-6"><h2 className="mb-4 text-xl">By month</h2><Bars rows={stats.monthly} /></section>
      </div>
    </div>
  )
}
