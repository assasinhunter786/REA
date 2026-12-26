import { getJson } from './http'
import { APP_NAME, AUDIUS_API } from './links'
import type { Artist, Artwork, Collection, CollectionWithTracks, Track } from './types'

type Params = Record<string, string | number | undefined>

async function get(path: string, params: Params = {}): Promise<any> {
  const query = new URLSearchParams({ app_name: APP_NAME })
  for (const [key, value] of Object.entries(params)) if (value !== undefined) query.set(key, String(value))
  return (await getJson(`${AUDIUS_API}${path}?${query}`)).data
}

function toArtwork(raw: any): Artwork | undefined {
  const small = raw?.['480x480'] ?? raw?.['150x150']
  if (!small) return undefined
  const large = raw['1000x1000'] ?? small
  const onHost = (url: string, host: string) => host.replace(/\/$/, '') + new URL(url).pathname
  return {
    small,
    large,
    mirrors: (raw.mirrors ?? []).map((host: string) => ({ small: onHost(small, host), large: onHost(large, host) })),
  }
}

export function toTrack(raw: any): Track {
  return {
    id: `audius:${raw.id}`,
    title: raw.title,
    artist: raw.user?.name ?? 'Unknown artist',
    artistId: raw.user?.id,
    artwork: toArtwork(raw.artwork),
    duration: raw.duration ?? 0,
    genre: raw.genre || undefined,
    releasedAt: raw.release_date || undefined,
    plays: raw.play_count,
    license: raw.license || undefined,
    canDownload: allowsDownload(raw),
    pagePath: raw.permalink,
  }
}

/** The artist switched downloads on, without a price or condition, or chose a Creative Commons licence. */
function allowsDownload(raw: any): boolean {
  const open = raw.is_downloadable && !raw.is_download_gated && raw.access?.download !== false
  return Boolean(open || /\bCC (BY|0)/.test(raw.license ?? ''))
}

/** Leaves out tracks that are paid, private, deleted or not out yet. */
export function isPlayable(raw: any, now = Date.now()): boolean {
  return Boolean(
    raw?.id &&
      raw.is_streamable !== false &&
      raw.access?.stream !== false &&
      !raw.is_stream_gated &&
      !raw.is_delete &&
      !raw.is_unlisted &&
      !(raw.release_date && Date.parse(raw.release_date) > now),
  )
}

const toTracks = (raw: any[] | null): Track[] => (raw ?? []).filter((t) => isPlayable(t)).map(toTrack)

function toCollection(raw: any): Collection {
  return {
    id: `audius:${raw.id}`,
    kind: raw.is_album ? 'album' : 'playlist',
    title: raw.playlist_name,
    by: raw.user?.name ?? 'Unknown artist',
    byId: raw.user?.id,
    artwork: toArtwork(raw.artwork),
    description: raw.description || undefined,
    releasedAt: raw.release_date || undefined,
    pagePath: raw.permalink,
  }
}

const toCollections = (raw: any[] | null): Collection[] =>
  (raw ?? []).filter((c) => c?.id && !c.is_private && !c.is_delete && !c.is_stream_gated).map(toCollection)

function toArtist(raw: any): Artist {
  return {
    id: raw.id,
    name: raw.name,
    artwork: toArtwork(raw.profile_picture),
    bio: raw.bio || undefined,
    trackCount: raw.track_count,
    pagePath: raw.handle ? `/${raw.handle}` : undefined,
  }
}

const toArtists = (raw: any[] | null): Artist[] =>
  (raw ?? []).filter((u) => u?.id && !u.is_deactivated && u.track_count > 0).map(toArtist)

/** Keeps song-length uploads and stops one busy uploader from filling the list. */
export function tidyNewReleases(tracks: Track[], perArtist = 2): Track[] {
  const seen = new Map<string, number>()
  return tracks.filter((track) => {
    if (track.duration < 60 || track.duration > 900) return false
    const key = track.artistId ?? track.artist
    const already = seen.get(key) ?? 0
    seen.set(key, already + 1)
    return already < perArtist
  })
}

export async function trending(options: { genre?: string; time?: 'week' | 'month' | 'allTime'; limit?: number } = {}) {
  const { genre, time = 'week', limit = 50 } = options
  return toTracks(await get('/tracks/trending', { genre, time, limit }))
}

export async function latest(genre?: string, limit = 100): Promise<Track[]> {
  return tidyNewReleases(toTracks(await get('/tracks/search', { query: '', sort_method: 'recent', genre, limit })))
}

/** New songs that people are already playing: this week's chart, limited to recent releases. */
export async function risingNew(days = 30): Promise<Track[]> {
  const since = Date.now() - days * 86_400_000
  const chart = await trending({ limit: 100 })
  return tidyNewReleases(chart.filter((t) => t.releasedAt && Date.parse(t.releasedAt) >= since))
}

/** The service can't filter by this, so look through its charts for songs that allow it. */
export async function downloadable(): Promise<Track[]> {
  const times = ['week', 'month', 'allTime'] as const
  const charts = await Promise.allSettled(times.map((time) => trending({ time, limit: 100 })))
  const loaded = charts.flatMap((c) => (c.status === 'fulfilled' ? [c.value] : []))
  if (!loaded.length) throw (charts[0] as PromiseRejectedResult).reason
  const seen = new Set<string>()
  return loaded.flat().filter((t) => t.canDownload && !seen.has(t.id) && seen.add(t.id))
}

export async function searchTracks(query: string, sort: 'relevant' | 'popular' | 'recent' = 'relevant', limit = 50) {
  return toTracks(await get('/tracks/search', { query, sort_method: sort, limit }))
}

export async function searchAll(query: string) {
  const data = await get('/search/full', { query, limit: 30 })
  return {
    tracks: toTracks(data.tracks),
    artists: toArtists(data.users),
    albums: toCollections(data.albums),
    playlists: toCollections(data.playlists),
  }
}

export async function trendingCollections(type: 'album' | 'playlist', limit = 20) {
  return toCollections(await get('/playlists/trending', { type, limit }))
}

export async function topArtists(genre: string, limit = 16) {
  return toArtists(await get('/users/genre/top', { genre, limit }))
}

export async function collection(id: string): Promise<CollectionWithTracks> {
  const path = `/playlists/${encodeURIComponent(id)}`
  const [info, tracks] = await Promise.all([get(path), get(`${path}/tracks`)])
  const raw = Array.isArray(info) ? info[0] : info
  if (!raw) throw new Error('This collection is no longer available')
  return { ...toCollection(raw), tracks: toTracks(tracks) }
}

export async function artistPage(id: string) {
  const path = `/users/${encodeURIComponent(id)}`
  const [user, tracks, albums, playlists] = await Promise.all([
    get(path),
    get(`${path}/tracks`, { limit: 100, sort: 'date' }),
    get(`${path}/albums`, { limit: 30 }),
    get(`${path}/playlists`, { limit: 30 }),
  ])
  const raw = Array.isArray(user) ? user[0] : user
  if (!raw) throw new Error('This artist is no longer available')
  return {
    artist: toArtist(raw),
    tracks: toTracks(tracks),
    albums: toCollections(albums),
    playlists: toCollections(playlists),
  }
}
