const RETRIES = 3
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// Asking for much at once is what gets requests turned away, so only a few per service run together.
const AT_ONCE = 3
const running = new Map<string, number>()
const queued = new Map<string, (() => void)[]>()

async function inTurn<T>(host: string, work: () => Promise<T>): Promise<T> {
  const busy = running.get(host) ?? 0
  if (busy >= AT_ONCE) await new Promise<void>((start) => queued.set(host, [...(queued.get(host) ?? []), start]))
  else running.set(host, busy + 1)
  try {
    return await work()
  } finally {
    // Hand the place straight to the next request, or give it up.
    const next = queued.get(host)?.shift()
    if (next) next()
    else running.set(host, running.get(host)! - 1)
  }
}

export const getJson = (url: string): Promise<any> => inTurn(new URL(url).hostname, () => request(url))

/** Fetches JSON. The services turn away quick bursts of requests, so a "too many" answer is tried again. */
async function request(url: string): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
    if (response.ok) return response.json()
    if (response.status !== 429 || attempt === RETRIES) throw new Error(`${new URL(url).hostname} answered ${response.status}`)
    // The random part keeps requests that were refused together from returning together.
    await wait(700 * 2 ** attempt * (0.7 + Math.random() * 0.6))
  }
}
