import { useCallback, useEffect, useState } from 'react'

const FRESH_FOR = 5 * 60_000
const cache = new Map<string, { at: number; value: Promise<unknown> }>()

function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const held = cache.get(key)
  if (held && Date.now() - held.at < FRESH_FOR) return held.value as Promise<T>
  const value = load()
  cache.set(key, { at: Date.now(), value })
  value.catch(() => cache.get(key)?.value === value && cache.delete(key))
  return value
}

export interface Async<T> {
  data?: T
  error?: Error
  loading: boolean
  retry(): void
}

/** Loads data for `key` and keeps it for five minutes. A null key loads nothing. */
export function useAsync<T>(key: string | null, load: () => Promise<T>): Async<T> {
  const [result, setResult] = useState<{ key: string | null; data?: T; error?: Error }>({ key: null })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (key === null) return
    let active = true
    setResult((held) => (held.key === key && !held.error ? held : { key: null }))
    cached(key, load).then(
      (data) => active && setResult({ key, data }),
      (error) => active && setResult({ key, error }),
    )
    return () => {
      active = false
    }
    // `key` identifies the request, so a new `load` function alone must not repeat it.
  }, [key, attempt])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])
  const settled = result.key === key
  return {
    data: settled ? result.data : undefined,
    error: settled ? result.error : undefined,
    loading: key !== null && !settled,
    retry,
  }
}
