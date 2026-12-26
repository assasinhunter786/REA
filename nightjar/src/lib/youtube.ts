const KEY = 'nightjar-youtube-key'

/** Each listener's own key. It stays in their browser and is sent only to Google. */
export const getYoutubeKey = () => localStorage.getItem(KEY) ?? ''

export function setYoutubeKey(key: string) {
  if (key.trim()) localStorage.setItem(KEY, key.trim())
  else localStorage.removeItem(KEY)
}

export interface Video {
  id: string
  title: string
  channel: string
  thumbnail: string
}

const decode = (html: string) => new DOMParser().parseFromString(html, 'text/html').body.textContent ?? ''

/** Finds videos whose owners allow them to be played on other sites. Throws a message to show. */
export async function searchVideos(query: string): Promise<Video[]> {
  const params = new URLSearchParams({
    part: 'snippet', type: 'video', videoEmbeddable: 'true', maxResults: '8', q: query, key: getYoutubeKey(),
  })
  let response: Response
  try {
    response = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, { signal: AbortSignal.timeout(20_000) })
  } catch {
    throw new Error("Couldn't reach YouTube. Check your connection and try again.")
  }
  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    const reason = String(body.error?.errors?.[0]?.reason ?? '')
    if (response.status === 429 || /quota|rateLimit/i.test(reason))
      throw new Error('Your YouTube key has used up its searches for today. It starts again tomorrow.')
    throw new Error("YouTube didn't accept your key. Check it in Settings.")
  }
  return (body.items ?? [])
    .filter((item: any) => /^[\w-]{11}$/.test(item.id?.videoId))
    .map((item: any) => ({
      id: item.id.videoId,
      title: decode(item.snippet.title),
      channel: decode(item.snippet.channelTitle),
      thumbnail: item.snippet.thumbnails?.medium?.url ?? '',
    }))
}

export const embedUrl = (id: string) => `https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1`
