const RETRIES = 3
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Fetches JSON. The services turn away quick bursts of requests, so a "too many" answer is tried again. */
export async function getJson(url: string): Promise<any> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(20_000) })
    if (response.ok) return response.json()
    if (response.status !== 429 || attempt === RETRIES) throw new Error(`${new URL(url).hostname} answered ${response.status}`)
    // The random part keeps requests that were refused together from returning together.
    await wait(700 * 2 ** attempt * (0.7 + Math.random() * 0.6))
  }
}
