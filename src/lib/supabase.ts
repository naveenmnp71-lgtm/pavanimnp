import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isConfigured = Boolean(url && anon && !url.includes('YOUR-PROJECT-ID'))

// Only the public "anon" key is used here. It is safe in a website because the
// database rules (Row Level Security in supabase/setup.sql) decide what is allowed.
export const supabase = createClient(
  isConfigured ? (url as string) : 'https://placeholder.supabase.co',
  isConfigured ? (anon as string) : 'placeholder-key'
)
