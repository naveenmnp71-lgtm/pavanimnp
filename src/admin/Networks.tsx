import { FormEvent, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAsync } from '../lib/useAsync'
import { slugify } from '../lib/utils'
import { ErrorBox, Loading } from '../components/States'
import type { AffiliateNetwork } from '../lib/types'

export default function Networks() {
  const [reload, setReload] = useState(0)
  const [name, setName] = useState('')
  const [msg, setMsg] = useState<string | null>(null)

  const { data, error, loading } = useAsync(async () => {
    const { data: d, error: e } = await supabase.from('affiliate_networks').select('*').order('name')
    if (e) throw new Error(e.message)
    return (d ?? []) as AffiliateNetwork[]
  }, [reload])

  const add = async (e: FormEvent) => {
    e.preventDefault()
    const { error: e2 } = await supabase.from('affiliate_networks').insert({ name: name.trim(), slug: slugify(name) })
    setMsg(e2 ? (e2.code === '23505' ? 'That network already exists.' : e2.message) : 'Network added.')
    if (!e2) setName('')
    setReload((n) => n + 1)
  }

  const toggle = async (n: AffiliateNetwork) => {
    await supabase.from('affiliate_networks').update({ is_active: !n.is_active }).eq('id', n.id)
    setReload((x) => x + 1)
  }

  const remove = async (n: AffiliateNetwork) => {
    if (!window.confirm(`Delete "${n.name}"? Products using it will show no network.`)) return
    const { error: e } = await supabase.from('affiliate_networks').delete().eq('id', n.id)
    setMsg(e ? e.message : 'Network deleted.')
    setReload((x) => x + 1)
  }

  return (
    <div>
      <p className="eyebrow">Manage</p><h1 className="mt-1 text-4xl">Affiliate networks</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink/60">Each product keeps its own affiliate link (set on the product page). Here you manage the list of networks you can pick from.</p>
      {msg && <p className="mt-4 border border-gold bg-white px-4 py-3 text-sm" role="status">{msg}</p>}

      <form onSubmit={add} className="card mt-6 flex flex-wrap items-end gap-3 p-6">
        <div className="min-w-[220px] flex-1"><label className="label" htmlFor="n-name">New network name</label><input id="n-name" required className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <button className="btn-dark">Add network</button>
      </form>

      <div className="mt-6">
        {loading && <Loading />}
        {error && <ErrorBox message={error} />}
        {data && (
          <ul className="divide-y divide-ink/10 border border-ink/10 bg-white">
            {data.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <p className={n.is_active ? '' : 'text-ink/40 line-through'}>{n.name}</p>
                <div className="flex gap-2">
                  <button onClick={() => toggle(n)} className="btn-outline btn-sm">{n.is_active ? 'Disable' : 'Enable'}</button>
                  <button onClick={() => remove(n)} className="btn btn-sm border-red-300 text-red-700 hover:bg-red-50">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
