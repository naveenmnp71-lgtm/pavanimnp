import { createClient } from '@supabase/supabase-js'

const rawUrl = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? '').trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '')
const rawKey = ((import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '').trim().replace(/^["']|["']$/g, '')

function check(): string | null {
  if (!rawUrl || !rawKey) return 'Supabase URL or key is missing. Add both secrets in GitHub (Settings → Secrets and variables → Actions) and run the deploy again.'
  if (rawUrl.includes('YOUR-PROJECT-ID')) return 'Supabase URL is still the placeholder value.'
  try {
    const u = new URL(rawUrl)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('bad protocol')
  } catch {
    return 'VITE_SUPABASE_URL is not a valid address. It must look like https://abcdxyz.supabase.co (starting with https://).'
  }
  return null
}

export const configProblem = check()
export const isConfigured = configProblem === null

// Only the public "anon" key is used here. It is safe in a website because the
// database rules (Row Level Security in supabase/setup.sql) decide what is allowed.
export const supabase = createClient(
  isConfigured ? rawUrl : 'https://placeholder.supabase.co',
  isConfigured ? rawKey : 'placeholder-key'
)
