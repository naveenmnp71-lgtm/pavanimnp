import { supabase } from './supabase'
import type { Category, Product, AffiliateNetwork } from './types'
import { isSafeHttpUrl } from './utils'

export type ProductQuery = {
  search?: string
  categoryId?: string
  country?: string
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'discount_desc'
  featured?: boolean
  trending?: boolean
  todaysPick?: boolean
  dealsOnly?: boolean
  limit?: number
}

// Public queries always ask for published products only.
export async function fetchProducts(q: ProductQuery = {}): Promise<Product[]> {
  let query = supabase.from('products').select('*').eq('status', 'published')
  if (q.categoryId) query = query.eq('category_id', q.categoryId)
  if (q.featured) query = query.eq('is_featured', true)
  if (q.trending) query = query.eq('is_trending', true)
  if (q.todaysPick) query = query.eq('is_todays_pick', true)
  if (q.country) query = query.or(`countries.cs.{${q.country}},countries.eq.{}`)
  if (q.dealsOnly) query = query.gt('discount_percent', 0)
  if (q.search && q.search.trim()) {
    const s = q.search.trim().replace(/[%,()]/g, ' ')
    query = query.or(`name.ilike.%${s}%,brand.ilike.%${s}%,description.ilike.%${s}%`)
  }
  switch (q.sort) {
    case 'price_asc': query = query.order('current_price', { ascending: true, nullsFirst: false }); break
    case 'price_desc': query = query.order('current_price', { ascending: false, nullsFirst: false }); break
    case 'discount_desc': query = query.order('discount_percent', { ascending: false, nullsFirst: false }); break
    default: query = query.order('publish_date', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false })
  }
  if (q.limit) query = query.limit(q.limit)
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return (data ?? []) as Product[]
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  const { data, error } = await supabase.from('products').select('*').eq('slug', slug).eq('status', 'published').maybeSingle()
  if (error) throw new Error(error.message)
  return (data as Product) ?? null
}

export async function fetchProductsByIds(ids: string[]): Promise<Product[]> {
  if (ids.length === 0) return []
  const { data, error } = await supabase.from('products').select('*').in('id', ids).eq('status', 'published')
  if (error) throw new Error(error.message)
  return (data ?? []) as Product[]
}

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase.from('categories').select('*').order('sort_order').order('name')
  if (error) throw new Error(error.message)
  return (data ?? []) as Category[]
}

export async function fetchNetworks(): Promise<AffiliateNetwork[]> {
  const { data, error } = await supabase.from('affiliate_networks').select('*').order('name')
  if (error) throw new Error(error.message)
  return (data ?? []) as AffiliateNetwork[]
}

export async function fetchSettings(): Promise<Record<string, string>> {
  const { data, error } = await supabase.from('website_settings').select('key,value')
  if (error) throw new Error(error.message)
  const out: Record<string, string> = {}
  for (const r of data ?? []) out[r.key as string] = (r.value as string) ?? ''
  return out
}

// Records the click, then opens the affiliate link in a new tab with safe link handling.
// The click is recorded in the background so a tracking problem never blocks the visitor.
export function openAffiliate(product: Product, networks: AffiliateNetwork[]) {
  const target = isSafeHttpUrl(product.affiliate_url) ? product.affiliate_url : isSafeHttpUrl(product.destination_url) ? product.destination_url : null
  if (!target) return false
  const network = networks.find((n) => n.id === product.affiliate_network_id)
  let host = ''
  try { host = new URL(target).hostname } catch { /* ignore */ }
  const country = (navigator.language || '').split('-')[1] || null
  void supabase
    .from('affiliate_clicks')
    .insert({
      product_id: product.id,
      product_name: product.name,
      category_id: product.category_id,
      affiliate_network: network?.name ?? null,
      link_identifier: host,
      country,
    })
    .then(() => undefined)
  const w = window.open(target, '_blank', 'noopener,noreferrer')
  if (w) w.opener = null
  return true
}
