import { FormEvent, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAsync } from '../lib/useAsync'
import { effectiveDiscount, formatPrice, isSafeHttpUrl, slugify } from '../lib/utils'
import { ErrorBox, Loading } from '../components/States'
import type { AffiliateNetwork, Category, Product } from '../lib/types'

type Form = {
  name: string; slug: string; description: string; images: string[]
  category_id: string; subcategory: string; brand: string
  original_price: string; current_price: string; currency: string; discount_percent: string
  countries: string; affiliate_network_id: string; affiliate_url: string; destination_url: string
  status: 'draft' | 'published'; is_featured: boolean; is_trending: boolean; is_todays_pick: boolean
  tags: string; seo_title: string; seo_description: string; publish_date: string
}

const EMPTY: Form = {
  name: '', slug: '', description: '', images: [], category_id: '', subcategory: '', brand: '',
  original_price: '', current_price: '', currency: 'INR', discount_percent: '',
  countries: '', affiliate_network_id: '', affiliate_url: '', destination_url: '',
  status: 'draft', is_featured: false, is_trending: false, is_todays_pick: false,
  tags: '', seo_title: '', seo_description: '', publish_date: '',
}

const num = (s: string) => (s.trim() === '' ? null : Number(s))
const toLocalInput = (iso: string | null) => {
  if (!iso) return ''
  const d = new Date(iso)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

function fromProduct(p: Product): Form {
  return {
    name: p.name, slug: p.slug, description: p.description ?? '', images: p.images ?? [],
    category_id: p.category_id ?? '', subcategory: p.subcategory ?? '', brand: p.brand ?? '',
    original_price: p.original_price?.toString() ?? '', current_price: p.current_price?.toString() ?? '',
    currency: p.currency, discount_percent: p.discount_percent?.toString() ?? '',
    countries: p.countries.join(', '), affiliate_network_id: p.affiliate_network_id ?? '',
    affiliate_url: p.affiliate_url ?? '', destination_url: p.destination_url ?? '',
    status: p.status, is_featured: p.is_featured, is_trending: p.is_trending, is_todays_pick: p.is_todays_pick,
    tags: p.tags.join(', '), seo_title: p.seo_title ?? '', seo_description: p.seo_description ?? '',
    publish_date: toLocalInput(p.publish_date),
  }
}

export default function ProductForm() {
  const { id } = useParams()
  const isNew = !id || id === 'new'
  const navigate = useNavigate()
  const [f, setF] = useState<Form>(EMPTY)
  const [slugTouched, setSlugTouched] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)
  const [preview, setPreview] = useState(false)
  const [aiBusy, setAiBusy] = useState(false)
  const [aiMsg, setAiMsg] = useState<string | null>(null)

  const { data, error, loading } = useAsync(async () => {
    const [c, n] = await Promise.all([
      supabase.from('categories').select('*').order('name'),
      supabase.from('affiliate_networks').select('*').order('name'),
    ])
    let product: Product | null = null
    if (!isNew) {
      const { data: p, error: e } = await supabase.from('products').select('*').eq('id', id).maybeSingle()
      if (e) throw new Error(e.message)
      product = p as Product | null
    }
    return { cats: (c.data ?? []) as Category[], networks: (n.data ?? []) as AffiliateNetwork[], product }
  }, [id])

  useEffect(() => { if (data?.product) { setF(fromProduct(data.product)); setSlugTouched(true) } }, [data?.product])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((s) => ({ ...s, [k]: v }))

  const onName = (v: string) => setF((s) => ({ ...s, name: v, slug: slugTouched ? s.slug : slugify(v) }))

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true); setMsg(null)
    const urls: string[] = []
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) { setMsg({ kind: 'err', text: `${file.name} is not an image.` }); continue }
      if (file.size > 5 * 1024 * 1024) { setMsg({ kind: 'err', text: `${file.name} is larger than 5 MB.` }); continue }
      const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg'
      const path = `${new Date().getFullYear()}/${crypto.randomUUID()}.${ext}`
      const { error: e } = await supabase.storage.from('product-images').upload(path, file, { cacheControl: '31536000', contentType: file.type })
      if (e) { setMsg({ kind: 'err', text: `Upload failed: ${e.message}` }); continue }
      urls.push(supabase.storage.from('product-images').getPublicUrl(path).data.publicUrl)
    }
    setF((s) => ({ ...s, images: [...s.images, ...urls] }))
    setUploading(false)
  }

  const moveImage = (i: number, dir: -1 | 1) => setF((s) => {
    const imgs = [...s.images]; const j = i + dir
    if (j < 0 || j >= imgs.length) return s
    ;[imgs[i], imgs[j]] = [imgs[j], imgs[i]]
    return { ...s, images: imgs }
  })

  const removeImage = async (url: string) => {
    setF((s) => ({ ...s, images: s.images.filter((u) => u !== url) }))
    const marker = '/product-images/'
    const idx = url.indexOf(marker)
    if (idx >= 0) await supabase.storage.from('product-images').remove([url.slice(idx + marker.length)])
  }

  const ai = async (task: string) => {
    setAiBusy(true); setAiMsg(null)
    const categories = data?.cats.map((c) => c.name) ?? []
    const { data: res, error: e } = await supabase.functions.invoke('ai-assist', {
      body: { task, name: f.name, brand: f.brand, description: f.description, categories },
    })
    setAiBusy(false)
    if (e || !res || res.error) {
      const code = res?.error
      setAiMsg(
        code === 'not_configured'
          ? 'AI is not set up yet. Follow the "AI assistant" section in the README, or just type the text yourself.'
          : 'The AI assistant is not available right now (it may not be deployed yet). You can still fill everything in manually.'
      )
      return
    }
    if (res.description) set('description', res.description)
    if (res.seo_title) set('seo_title', res.seo_title)
    if (res.seo_description) set('seo_description', res.seo_description)
    if (res.tags) set('tags', (res.tags as string[]).join(', '))
    if (res.category) {
      const m = data?.cats.find((c) => c.name.toLowerCase() === String(res.category).toLowerCase())
      if (m) set('category_id', m.id)
      else setAiMsg(`Suggested category: "${res.category}" (not in your list yet — add it under Categories).`)
    }
  }

  const validate = (): string | null => {
    if (!f.name.trim()) return 'Product name is required.'
    if (!f.slug.trim()) return 'Web address (slug) is required.'
    for (const [label, v] of [['Affiliate URL', f.affiliate_url], ['Destination URL', f.destination_url]] as const) {
      if (v.trim() && !isSafeHttpUrl(v.trim())) return `${label} must start with http:// or https://`
    }
    for (const [label, v] of [['Original price', f.original_price], ['Current price', f.current_price], ['Discount', f.discount_percent]] as const) {
      if (v.trim() && (Number.isNaN(Number(v)) || Number(v) < 0)) return `${label} must be a positive number.`
    }
    if (f.discount_percent.trim() && Number(f.discount_percent) > 100) return 'Discount cannot be more than 100%.'
    if (f.status === 'published' && !f.affiliate_url.trim() && !f.destination_url.trim()) return 'Add an affiliate URL (or destination URL) before publishing, so Buy Now works.'
    return null
  }

  const save = async (e: FormEvent, forceStatus?: 'draft' | 'published') => {
    e.preventDefault()
    const status = forceStatus ?? f.status
    const err = validate()
    if (err) { setMsg({ kind: 'err', text: err }); window.scrollTo(0, 0); return }
    setSaving(true); setMsg(null)
    const row = {
      name: f.name.trim(), slug: slugify(f.slug), description: f.description.trim() || null, images: f.images,
      category_id: f.category_id || null, subcategory: f.subcategory.trim() || null, brand: f.brand.trim() || null,
      original_price: num(f.original_price), current_price: num(f.current_price), currency: f.currency.trim() || 'INR',
      discount_percent: num(f.discount_percent),
      countries: f.countries.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean),
      affiliate_network_id: f.affiliate_network_id || null,
      affiliate_url: f.affiliate_url.trim() || null, destination_url: f.destination_url.trim() || null,
      status, is_featured: f.is_featured, is_trending: f.is_trending, is_todays_pick: f.is_todays_pick,
      tags: f.tags.split(',').map((s) => s.trim()).filter(Boolean),
      seo_title: f.seo_title.trim() || null, seo_description: f.seo_description.trim() || null,
      publish_date: f.publish_date ? new Date(f.publish_date).toISOString() : status === 'published' ? new Date().toISOString() : null,
    }
    const { error: e2 } = isNew
      ? await supabase.from('products').insert(row)
      : await supabase.from('products').update(row).eq('id', id)
    setSaving(false)
    if (e2) {
      setMsg({ kind: 'err', text: e2.code === '23505' ? 'That web address (slug) is already used by another product. Please change it.' : `Could not save: ${e2.message}` })
      window.scrollTo(0, 0)
      return
    }
    navigate('/admin/products')
  }

  if (loading) return <Loading />
  if (error) return <ErrorBox message={error} />
  if (!isNew && !data?.product) return <ErrorBox message="Product not found." />

  const discount = effectiveDiscount({ original_price: num(f.original_price), current_price: num(f.current_price), discount_percent: num(f.discount_percent) })

  return (
    <form onSubmit={(e) => save(e)} className="pb-24">
      <p className="eyebrow">{isNew ? 'New' : 'Editing'}</p>
      <h1 className="mt-1 text-4xl">{isNew ? 'Add product' : f.name || 'Edit product'}</h1>
      {msg && <p className={`mt-4 border px-4 py-3 text-sm ${msg.kind === 'ok' ? 'border-gold bg-white' : 'border-red-300 bg-red-50 text-red-800'}`} role="alert">{msg.text}</p>}

      <section className="card mt-8 space-y-4 p-6">
        <h2 className="text-xl">Basics</h2>
        <div><label className="label" htmlFor="f-name">Product name *</label><input id="f-name" className="input" value={f.name} onChange={(e) => onName(e.target.value)} required /></div>
        <div><label className="label" htmlFor="f-slug">Web address (slug) *</label><input id="f-slug" className="input" value={f.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value) }} required />
          <p className="mt-1 text-xs text-ink/50">Made automatically from the name. Shows in the product page address.</p></div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="f-brand">Brand</label><input id="f-brand" className="input" value={f.brand} onChange={(e) => set('brand', e.target.value)} /></div>
          <div><label className="label" htmlFor="f-cat">Category</label>
            <select id="f-cat" className="input" value={f.category_id} onChange={(e) => set('category_id', e.target.value)}>
              <option value="">— none —</option>{data?.cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select></div>
          <div><label className="label" htmlFor="f-sub">Subcategory</label><input id="f-sub" className="input" value={f.subcategory} onChange={(e) => set('subcategory', e.target.value)} /></div>
          <div><label className="label" htmlFor="f-tags">Tags (comma separated)</label><input id="f-tags" className="input" value={f.tags} onChange={(e) => set('tags', e.target.value)} /></div>
        </div>
        <div><label className="label" htmlFor="f-desc">Description</label><textarea id="f-desc" rows={6} className="input" value={f.description} onChange={(e) => set('description', e.target.value)} /></div>

        <div className="border border-gold/50 bg-ivory p-4">
          <p className="label">AI assistant</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={aiBusy || !f.name.trim()} onClick={() => ai('describe')} className="btn-outline btn-sm">Write description</button>
            <button type="button" disabled={aiBusy || !f.description.trim()} onClick={() => ai('rewrite')} className="btn-outline btn-sm">Rewrite professionally</button>
            <button type="button" disabled={aiBusy || !f.name.trim()} onClick={() => ai('seo')} className="btn-outline btn-sm">SEO title + meta</button>
            <button type="button" disabled={aiBusy || !f.name.trim()} onClick={() => ai('tags')} className="btn-outline btn-sm">Suggest tags</button>
            <button type="button" disabled={aiBusy || !f.name.trim()} onClick={() => ai('category')} className="btn-outline btn-sm">Suggest category</button>
          </div>
          {aiBusy && <p className="mt-2 text-xs text-ink/60" role="status">Thinking…</p>}
          {aiMsg && <p className="mt-2 text-xs text-ink/70" role="status">{aiMsg}</p>}
          <p className="mt-2 text-xs text-ink/50">The AI only writes from the details you typed. Please check the text and correct any facts before publishing.</p>
        </div>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="text-xl">Images</h2>
        <input type="file" accept="image/*" multiple onChange={(e) => { void upload(e.target.files); e.target.value = '' }} className="mt-4 block text-sm" aria-label="Upload images" />
        <p className="mt-1 text-xs text-ink/50">JPG, PNG or WebP, up to 5 MB each. The first image is the main one.</p>
        {uploading && <p className="mt-2 text-sm" role="status">Uploading…</p>}
        {f.images.length > 0 && (
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {f.images.map((u, i) => (
              <li key={u} className="border border-ink/10 p-2">
                <div className="aspect-square overflow-hidden bg-ink/5"><img src={u} alt="" loading="lazy" className="h-full w-full object-cover" /></div>
                <div className="mt-2 flex justify-between text-xs">
                  <button type="button" onClick={() => moveImage(i, -1)} disabled={i === 0} className="disabled:opacity-30" aria-label="Move earlier">←</button>
                  <button type="button" onClick={() => removeImage(u)} className="text-red-700 underline">Remove</button>
                  <button type="button" onClick={() => moveImage(i, 1)} disabled={i === f.images.length - 1} className="disabled:opacity-30" aria-label="Move later">→</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card mt-6 p-6">
        <h2 className="text-xl">Price</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-4">
          <div><label className="label" htmlFor="f-orig">Original price</label><input id="f-orig" inputMode="decimal" className="input" value={f.original_price} onChange={(e) => set('original_price', e.target.value)} /></div>
          <div><label className="label" htmlFor="f-cur">Current price</label><input id="f-cur" inputMode="decimal" className="input" value={f.current_price} onChange={(e) => set('current_price', e.target.value)} /></div>
          <div><label className="label" htmlFor="f-disc">Discount % (optional)</label><input id="f-disc" inputMode="decimal" className="input" value={f.discount_percent} onChange={(e) => set('discount_percent', e.target.value)} /></div>
          <div><label className="label" htmlFor="f-curr">Currency</label><input id="f-curr" className="input" value={f.currency} onChange={(e) => set('currency', e.target.value.toUpperCase())} maxLength={3} /></div>
        </div>
        <p className="mt-2 text-xs text-ink/50">Only enter real prices from the retailer. {discount !== null && `Shown discount: ${discount}%.`}</p>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="text-xl">Affiliate link</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="f-net">Affiliate network</label>
            <select id="f-net" className="input" value={f.affiliate_network_id} onChange={(e) => set('affiliate_network_id', e.target.value)}>
              <option value="">— none —</option>{data?.networks.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
            </select></div>
          <div><label className="label" htmlFor="f-ctry">Available in countries (codes)</label><input id="f-ctry" className="input" placeholder="IN, US" value={f.countries} onChange={(e) => set('countries', e.target.value)} />
            <p className="mt-1 text-xs text-ink/50">Leave empty for all countries.</p></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="f-aff">Your affiliate URL</label><input id="f-aff" type="url" className="input" placeholder="https://…" value={f.affiliate_url} onChange={(e) => set('affiliate_url', e.target.value)} />
            <p className="mt-1 text-xs text-ink/50">Paste the link you get from your affiliate account. Buy Now opens this link.</p></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="f-dest">Product destination URL (optional)</label><input id="f-dest" type="url" className="input" placeholder="https://…" value={f.destination_url} onChange={(e) => set('destination_url', e.target.value)} />
            <p className="mt-1 text-xs text-ink/50">Plain product page. Used only if no affiliate URL is entered.</p></div>
        </div>
      </section>

      <section className="card mt-6 p-6">
        <h2 className="text-xl">Visibility &amp; SEO</h2>
        <div className="mt-4 flex flex-wrap gap-6 text-sm">
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_featured} onChange={(e) => set('is_featured', e.target.checked)} /> Featured (Editor&apos;s pick)</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_trending} onChange={(e) => set('is_trending', e.target.checked)} /> Trending</label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={f.is_todays_pick} onChange={(e) => set('is_todays_pick', e.target.checked)} /> Today&apos;s pick</label>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div><label className="label" htmlFor="f-st">Status</label>
            <select id="f-st" className="input" value={f.status} onChange={(e) => set('status', e.target.value as 'draft' | 'published')}>
              <option value="draft">Draft (hidden)</option><option value="published">Published (visible)</option>
            </select></div>
          <div><label className="label" htmlFor="f-pd">Publish date</label><input id="f-pd" type="datetime-local" className="input" value={f.publish_date} onChange={(e) => set('publish_date', e.target.value)} />
            <p className="mt-1 text-xs text-ink/50">A future date keeps it hidden until then. Empty = now.</p></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="f-seot">SEO title</label><input id="f-seot" className="input" maxLength={70} value={f.seo_title} onChange={(e) => set('seo_title', e.target.value)} /></div>
          <div className="sm:col-span-2"><label className="label" htmlFor="f-seod">SEO description</label><textarea id="f-seod" rows={2} maxLength={170} className="input" value={f.seo_description} onChange={(e) => set('seo_description', e.target.value)} /></div>
        </div>
      </section>

      {preview && (
        <section className="card mt-6 p-6" aria-label="Preview">
          <p className="eyebrow">Preview (how visitors will see it)</p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2">
            <div className="aspect-square overflow-hidden bg-ink/5">{f.images[0] && <img src={f.images[0]} alt="" className="h-full w-full object-cover" />}</div>
            <div>
              {f.brand && <p className="eyebrow">{f.brand}</p>}
              <h3 className="mt-1 text-3xl">{f.name || 'Product name'}</h3>
              {f.current_price && <p className="mt-3 text-xl">{formatPrice(num(f.current_price), f.currency)} {discount !== null && <span className="ml-2 bg-ink px-2 py-0.5 text-xs text-gold">-{discount}%</span>}</p>}
              <p className="mt-3 whitespace-pre-line text-sm text-ink/80">{f.description}</p>
              <p className="mt-4 text-xs text-ink/50">Buy Now → {isSafeHttpUrl(f.affiliate_url) ? f.affiliate_url : isSafeHttpUrl(f.destination_url) ? f.destination_url : 'no link yet'}</p>
            </div>
          </div>
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink/10 bg-white/95 px-5 py-3 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <button type="button" onClick={() => navigate('/admin/products')} className="text-sm underline">Cancel</button>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setPreview(!preview)} className="btn-outline btn-sm">{preview ? 'Hide preview' : 'Preview'}</button>
            <button type="button" disabled={saving} onClick={(e) => save(e as unknown as FormEvent, 'draft')} className="btn-outline btn-sm">Save as draft</button>
            <button type="button" disabled={saving || uploading} onClick={(e) => save(e as unknown as FormEvent, 'published')} className="btn-dark btn-sm">{saving ? 'Saving…' : 'Save & publish'}</button>
          </div>
        </div>
      </div>
    </form>
  )
}
