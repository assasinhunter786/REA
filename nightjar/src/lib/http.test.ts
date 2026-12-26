import { afterEach, expect, it, vi } from 'vitest'
import { getJson } from './http'

afterEach(() => vi.unstubAllGlobals())

it('asks a service for a few things at a time, and still finishes all of them after a failure', async () => {
  let open = 0
  let most = 0
  vi.stubGlobal('fetch', async (url: string) => {
    most = Math.max(most, ++open)
    await new Promise((r) => setTimeout(r, 2))
    open--
    return new Response(JSON.stringify(url), { status: url.endsWith('/2') ? 500 : 200 })
  })
  const results = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => getJson(`https://a.test/${i}`)))
  expect(most).toBe(3)
  expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(9)
})
