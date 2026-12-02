import { useCallback, useEffect, useState } from 'react'

const KEY = 'pavani-compare'
const MAX = 4

function read(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]')
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAX) : []
  } catch {
    return []
  }
}

// Remembers which products a visitor picked for comparison (stored only in their own browser).
export function useCompare() {
  const [ids, setIds] = useState<string[]>(read)

  useEffect(() => {
    const sync = () => setIds(read())
    window.addEventListener('pavani-compare-changed', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('pavani-compare-changed', sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  const toggle = useCallback((id: string) => {
    const cur = read()
    const next = cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= MAX ? cur : [...cur, id]
    try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage blocked */ }
    window.dispatchEvent(new Event('pavani-compare-changed'))
  }, [])

  const clear = useCallback(() => {
    try { localStorage.removeItem(KEY) } catch { /* ignore */ }
    window.dispatchEvent(new Event('pavani-compare-changed'))
  }, [])

  return { ids, toggle, clear, max: MAX }
}
