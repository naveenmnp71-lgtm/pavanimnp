export type Category = {
  id: string
  name: string
  slug: string
  parent_id: string | null
  description: string | null
  image_url: string | null
  sort_order: number
}

export type AffiliateNetwork = {
  id: string
  name: string
  slug: string
  is_active: boolean
}

export type Product = {
  id: string
  name: string
  slug: string
  description: string | null
  images: string[]
  category_id: string | null
  subcategory: string | null
  brand: string | null
  original_price: number | null
  current_price: number | null
  currency: string
  discount_percent: number | null
  countries: string[]
  affiliate_network_id: string | null
  affiliate_url: string | null
  destination_url: string | null
  status: 'draft' | 'published'
  is_featured: boolean
  is_trending: boolean
  is_todays_pick: boolean
  tags: string[]
  seo_title: string | null
  seo_description: string | null
  publish_date: string | null
  created_at: string
  updated_at: string
}

export type ClickRow = {
  id: string
  product_id: string | null
  product_name: string | null
  category_id: string | null
  affiliate_network: string | null
  link_identifier: string | null
  country: string | null
  clicked_at: string
}
