import { FormEvent, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAsync } from '../lib/useAsync'
import { slugify } from '../lib/utils'
import { ErrorBox, Loading } from '../components/States'
import type { Category } from '../lib/types'

export default function Categories() {
  const [reload, setReload] = useState(0)
  const [name, setName] = useState('')
  const [parent, setParent] = useState('')
  const [desc, setDesc] = useState('')
  const [editing, setEditing] = useState<Category | null>(null)
  const [msg, setMsg] = useState<string | null>(null)

  const { data, error, loading } = useAsync(async () => {
    const { data: d, error: e } = await supabase.from('categories').select('*').order('sort_order').order('name')
    if (e) throw new Error(e.message)
    return (d ?? []) as Category[]
  }, [reload])

  const reset = () => { setName(''); setParent(''); setDesc(''); setEditing(null) }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const row = { name: name.trim(), slug: slugify(name), parent_id: parent || null, description: desc.trim() || null }
    const { error: e2 } = editing
      ? await supabase.from('categories').update(row).eq('id', editing.id)
      : await supabase.from('categories').insert(row)
    if (e2) { setMsg(e2.code === '23505' ? 'A category with that name already exists.' : e2.message); return }
    setMsg(editing ? 'Category updated.' : 'Category added.')
    reset(); setReload((n) => n + 1)
  }

  const edit = (c: Category) => { setEditing(c); setName(c.name); setParent(c.parent_id ?? ''); setDesc(c.description ?? ''); window.scrollTo(0, 0) }

  const remove = async (c: Category) => {
    if (!window.confirm(`Delete category "${c.name}"? Products in it will become uncategorised.`)) return
    const { error: e } = await supabase.from('categories').delete().eq('id', c.id)
    setMsg(e ? e.message : 'Category deleted.')
    setReload((n) => n + 1)
  }

  return (
    <div>
      <p className="eyebrow">Manage</p><h1 className="mt-1 text-4xl">Categories</h1>
      {msg && <p className="mt-4 border border-gold bg-white px-4 py-3 text-sm" role="status">{msg}</p>}

      <form onSubmit={submit} className="card mt-6 grid gap-4 p-6 sm:grid-cols-3">
        <div><label className="label" htmlFor="c-name">Name *</label><input id="c-name" required className="input" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div><label className="label" htmlFor="c-par">Parent (for subcategory)</label>
          <select id="c-par" className="input" value={parent} onChange={(e) => setParent(e.target.value)}>
            <option value="">— top level —</option>{data?.filter((c) => !c.parent_id && c.id !== editing?.id).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select></div>
        <div><label className="label" htmlFor="c-desc">Description</label><input id="c-desc" className="input" value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
        <div className="flex gap-2 sm:col-span-3">
          <button className="btn-dark btn-sm">{editing ? 'Save changes' : 'Add category'}</button>
          {editing && <button type="button" onClick={reset} className="btn-outline btn-sm">Cancel</button>}
        </div>
      </form>

      <div className="mt-6">
        {loading && <Loading />}
        {error && <ErrorBox message={error} />}
        {data && data.length === 0 && <p className="text-sm text-ink/60">No categories yet. Add your first one above.</p>}
        {data && data.length > 0 && (
          <ul className="divide-y divide-ink/10 border border-ink/10 bg-white">
            {data.map((c) => (
              <li key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div><p className={c.parent_id ? 'pl-5 text-sm' : 'font-medium'}>{c.parent_id && '↳ '}{c.name}</p>{c.description && <p className="text-xs text-ink/50">{c.description}</p>}</div>
                <div className="flex gap-2">
                  <button onClick={() => edit(c)} className="btn-outline btn-sm">Edit</button>
                  <button onClick={() => remove(c)} className="btn btn-sm border-red-300 text-red-700 hover:bg-red-50">Delete</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
