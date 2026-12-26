import type { Collection, Source, Track } from './types'

export const AUDIUS_API = 'https://api.audius.co/v1'
export const APP_NAME = 'Nightjar'

const encodePath = (path: string) => path.split('/').map(encodeURIComponent).join('/')

export function splitId(id: string): { source: Source; key: string } {
  const at = id.indexOf(':')
  return { source: id.slice(0, at) as Source, key: id.slice(at + 1) }
}

export function streamUrl(track: Pick<Track, 'id'>): string {
  const { source, key } = splitId(track.id)
  return source === 'archive'
    ? `https://archive.org/download/${encodePath(key)}`
    : `${AUDIUS_API}/tracks/${encodeURIComponent(key)}/stream?app_name=${APP_NAME}`
}

export function sourceName(id: string): string {
  return splitId(id).source === 'archive' ? 'Internet Archive' : 'Audius'
}

/** The page on the source site that credits the artist and shows the licence. */
export function sourceUrl(item: Pick<Track | Collection, 'id' | 'pagePath'>): string {
  const { source, key } = splitId(item.id)
  if (source === 'archive') return `https://archive.org/details/${encodeURIComponent(key.split('/')[0])}`
  return `https://audius.co${item.pagePath?.startsWith('/') ? encodePath(item.pagePath) : ''}`
}

export const collectionPath = (c: Pick<Collection, 'id'>) => `/collection/${encodeURIComponent(c.id)}`
export const artistPath = (id: string) => `/artist/${encodeURIComponent(id)}`

export const youtubeSearchUrl = (query: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`
