import { getJson } from './http'
import type { Collection, CollectionWithTracks, Track } from './types'

// Only items that carry a Creative Commons licence, from the Archive's collection of net labels.
const LICENSED = 'collection:netlabels AND mediatype:audio AND licenseurl:*creativecommons*'
const FIELDS = ['identifier', 'title', 'creator', 'licenseurl', 'date']

const first = (value: unknown): string | undefined => {
  const v = Array.isArray(value) ? value[0] : value
  return v == null || v === '' ? undefined : String(v)
}

export function licenseName(url?: string): string | undefined {
  const match = url?.match(/creativecommons\.org\/(licenses|publicdomain)\/([a-z-]+)\/([\d.]+)/i)
  if (!match) return undefined
  if (match[1].toLowerCase() === 'publicdomain') return 'Public domain'
  return `CC ${match[2].toUpperCase()} ${match[3]}`
}

/** Accepts the Archive's two notations: seconds ("340.49") and clock time ("5:40"). */
export function parseLength(value: unknown): number {
  const parts = String(value ?? '').split(':').map(Number)
  return parts.some(Number.isNaN) ? 0 : Math.round(parts.reduce((total, part) => total * 60 + part, 0))
}

function artwork(identifier: string) {
  const image = `https://archive.org/services/img/${encodeURIComponent(identifier)}`
  return { small: image, large: image }
}

function toCollection(doc: any): Collection {
  return {
    id: `archive:${doc.identifier}`,
    kind: 'album',
    title: first(doc.title) ?? doc.identifier,
    by: first(doc.creator) ?? 'Various artists',
    artwork: artwork(doc.identifier),
    releasedAt: first(doc.date),
    license: licenseName(first(doc.licenseurl)),
  }
}

async function query(q: string, sort: string | undefined, rows: number): Promise<Collection[]> {
  const params = new URLSearchParams({ q, rows: String(rows), output: 'json' })
  for (const field of FIELDS) params.append('fl[]', field)
  if (sort) params.append('sort[]', sort)
  const { response } = await getJson(`https://archive.org/advancedsearch.php?${params}`)
  return response.docs.map(toCollection)
}

export const popularAlbums = (rows = 18) => query(LICENSED, 'week desc', rows)

export function searchAlbums(text: string, rows = 24) {
  // Keep only words, so that typed punctuation can't change the meaning of the query.
  const words = text.match(/[\p{L}\p{M}\p{N}]+/gu) ?? []
  if (!words.length) return Promise.resolve([])
  const terms = words.map((word) => `"${word}"`).join(' AND ')
  return query(`${LICENSED} AND (title:(${terms}) OR creator:(${terms}))`, undefined, rows)
}

export function toTracks(item: any): Track[] {
  const { metadata, files } = item
  const identifier: string = metadata.identifier
  // An item often holds each song at several bitrates. Keep one MP3 per original.
  const best = new Map<string, any>()
  for (const file of files ?? []) {
    if (!/mp3/i.test(file.format ?? '') || /sample/i.test(file.format)) continue
    const song = (file.source === 'derivative' && file.original) || file.name
    const held = best.get(song)
    if (!held || /vbr/i.test(file.format)) best.set(song, file)
  }
  const originals = new Map<string, any>((files ?? []).map((f: any) => [f.name, f]))
  return [...best.entries()]
    .map(([song, file]) => ({ file, info: { ...originals.get(song), ...file } }))
    .sort(
      (a, b) =>
        (parseInt(a.info.track, 10) || 999) - (parseInt(b.info.track, 10) || 999) ||
        a.file.name.localeCompare(b.file.name, undefined, { numeric: true }),
    )
    .map(({ file, info }) => ({
      id: `archive:${identifier}/${file.name}`,
      title: info.title ?? file.name.replace(/^.*\//, '').replace(/\.mp3$/i, ''),
      artist: info.artist ?? info.creator ?? first(metadata.creator) ?? 'Various artists',
      artwork: artwork(identifier),
      duration: parseLength(file.length ?? info.length),
      releasedAt: first(metadata.date),
      license: licenseName(first(metadata.licenseurl)),
    }))
}

export async function collection(identifier: string): Promise<CollectionWithTracks> {
  const item = await getJson(`https://archive.org/metadata/${encodeURIComponent(identifier)}`)
  if (!item.metadata || item.is_dark) throw new Error('This album is no longer available')
  const html = first(item.metadata.description)
  const description = html && new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim()
  return { ...toCollection(item.metadata), description: description || undefined, tracks: toTracks(item) }
}
