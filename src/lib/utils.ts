import { useEffect } from 'react'
import type { Product } from './types'

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
}

export function formatPrice(value: number | null | undefined, currency = 'INR'): string {
  if (value === null || value === undefined) return ''
  try {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value)
  } catch {
    return `${currency} ${value}`
  }
}

// Discount shown only when it can be derived from real prices the admin entered.
export function effectiveDiscount(p: Pick<Product, 'original_price' | 'current_price' | 'discount_percent'>): number | null {
  if (p.discount_percent && p.discount_percent > 0) return Math.round(p.discount_percent)
  if (p.original_price && p.current_price && p.original_price > p.current_price) {
    return Math.round(((p.original_price - p.current_price) / p.original_price) * 100)
  }
  return null
}

export function isSafeHttpUrl(url: string | null | undefined): url is string {
  if (!url) return false
  try {
    const u = new URL(url)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

export function useSeo(title: string, description?: string) {
  useEffect(() => {
    document.title = title
    const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector)
      if (!el) {
        el = document.createElement('meta')
        el.setAttribute(attr, key)
        document.head.appendChild(el)
      }
      el.setAttribute('content', content)
    }
    if (description) {
      setMeta('meta[name="description"]', 'name', 'description', description)
      setMeta('meta[property="og:description"]', 'property', 'og:description', description)
    }
    setMeta('meta[property="og:title"]', 'property', 'og:title', title)
  }, [title, description])
}

export function useJsonLd(data: object | null) {
  useEffect(() => {
    if (!data) return
    const el = document.createElement('script')
    el.type = 'application/ld+json'
    el.text = JSON.stringify(data)
    document.head.appendChild(el)
    return () => {
      document.head.removeChild(el)
    }
  }, [JSON.stringify(data)])
}
