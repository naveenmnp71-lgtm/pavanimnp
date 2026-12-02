import { FormEvent, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { fetchSettings } from '../lib/data'
import { useAsync } from '../lib/useAsync'
import { ErrorBox, Loading } from '../components/States'

export default function Settings() {
  const { data, error, loading } = useAsync(fetchSettings, [])
  const [siteName, setSiteName] = useState('')
  const [tagline, setTagline] = useState('')
  const [email, setEmail] = useState('')
  const [newsletter, setNewsletter] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!data) return
    setSiteName(data.site_name ?? ''); setTagline(data.tagline ?? ''); setEmail(data.contact_email ?? ''); setNewsletter(data.newsletter_enabled === 'true')
  }, [data])

  const save = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true)
    const rows = [
      { key: 'site_name', value: siteName.trim() }, { key: 'tagline', value: tagline.trim() },
      { key: 'contact_email', value: email.trim() }, { key: 'newsletter_enabled', value: String(newsletter) },
    ].map((r) => ({ ...r, updated_at: new Date().toISOString() }))
    const { error: e2 } = await supabase.from('website_settings').upsert(rows)
    setBusy(false)
    setMsg(e2 ? `Could not save: ${e2.message}` : 'Settings saved.')
  }

  if (loading) return <Loading />
  if (error) return <ErrorBox message={error} />

  return (
    <div>
      <p className="eyebrow">Manage</p><h1 className="mt-1 text-4xl">Website settings</h1>
      {msg && <p className="mt-4 border border-gold bg-white px-4 py-3 text-sm" role="status">{msg}</p>}
      <form onSubmit={save} className="card mt-6 max-w-xl space-y-4 p-6">
        <div><label className="label" htmlFor="s-name">Site name</label><input id="s-name" className="input" value={siteName} onChange={(e) => setSiteName(e.target.value)} /></div>
        <div><label className="label" htmlFor="s-tag">Tagline</label><input id="s-tag" className="input" value={tagline} onChange={(e) => setTagline(e.target.value)} /></div>
        <div><label className="label" htmlFor="s-mail">Contact email (shown on Contact page)</label><input id="s-mail" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={newsletter} onChange={(e) => setNewsletter(e.target.checked)} /> Show newsletter sign-up in the footer (visitors must tick a consent box)</label>
        <button className="btn-dark" disabled={busy}>{busy ? 'Saving…' : 'Save settings'}</button>
      </form>
    </div>
  )
}
