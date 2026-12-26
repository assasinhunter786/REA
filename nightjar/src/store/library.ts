import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { move } from '../lib/queue'
import type { WantedSong } from '../lib/spotifyImport'
import type { Collection, Track } from '../lib/types'

export interface Playlist {
  id: string
  name: string
  description: string
  tracks: Track[]
  createdAt: number
  /** Imported songs that have no playable version yet. */
  missing?: WantedSong[]
}

interface LibraryData {
  liked: Track[]
  playlists: Playlist[]
  saved: Collection[]
  history: Track[]
}

interface Library extends LibraryData {
  toggleLike(track: Track): boolean
  toggleSaved(collection: Collection): boolean
  createPlaylist(name: string, tracks?: Track[]): string
  editPlaylist(id: string, changes: Partial<Pick<Playlist, 'name' | 'description'>>): void
  deletePlaylist(id: string): void
  restorePlaylist(playlist: Playlist): void
  /** Adds the tracks that are not in the playlist yet, and returns how many that was. */
  addToPlaylist(id: string, tracks: Track[]): number
  removeFromPlaylist(id: string, trackId: string): void
  moveInPlaylist(id: string, from: number, to: number): void
  importPlaylist(name: string, songs: WantedSong[]): string
  /** Moves the songs that were found from the missing list into the playlist. */
  fillMissing(id: string, found: Map<WantedSong, Track>): void
  dropMissing(id: string, song: WantedSong): void
  addLiked(tracks: Track[]): void
  remember(track: Track): void
  clearHistory(): void
  merge(data: LibraryData): void
}

const HISTORY_LIMIT = 100

function without<T extends { id: string }>(items: T[], known: { id: string }[]): T[] {
  const ids = new Set(known.map((item) => item.id))
  return items.filter((item) => !ids.has(item.id) && ids.add(item.id))
}

export const useLibrary = create<Library>()(
  persist(
    (set, get) => {
      const update = (id: string, change: (p: Playlist) => Playlist) =>
        set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? change(p) : p)) }))

      return {
        liked: [],
        playlists: [],
        saved: [],
        history: [],

        toggleLike(track) {
          const has = get().liked.some((t) => t.id === track.id)
          set((s) => ({ liked: has ? s.liked.filter((t) => t.id !== track.id) : [track, ...s.liked] }))
          return !has
        },
        toggleSaved({ id, kind, title, by, byId, artwork, license, pagePath, releasedAt }) {
          const has = get().saved.some((c) => c.id === id)
          const item = { id, kind, title, by, byId, artwork, license, pagePath, releasedAt }
          set((s) => ({ saved: has ? s.saved.filter((c) => c.id !== id) : [item, ...s.saved] }))
          return !has
        },
        createPlaylist(name, tracks = []) {
          const id = crypto.randomUUID()
          const playlist = { id, name, description: '', tracks, createdAt: Date.now() }
          set((s) => ({ playlists: [playlist, ...s.playlists] }))
          return id
        },
        editPlaylist: (id, changes) => update(id, (p) => ({ ...p, ...changes })),
        deletePlaylist: (id) => set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),
        restorePlaylist: (playlist) => set((s) => ({ playlists: [playlist, ...s.playlists] })),
        addToPlaylist(id, tracks) {
          const playlist = get().playlists.find((p) => p.id === id)
          const added = playlist ? without(tracks, playlist.tracks) : []
          if (added.length) update(id, (p) => ({ ...p, tracks: [...p.tracks, ...added] }))
          return added.length
        },
        removeFromPlaylist: (id, trackId) =>
          update(id, (p) => ({ ...p, tracks: p.tracks.filter((t) => t.id !== trackId) })),
        moveInPlaylist: (id, from, to) => update(id, (p) => ({ ...p, tracks: move(p.tracks, from, to) })),
        importPlaylist(name, songs) {
          const id = crypto.randomUUID()
          const playlist = { id, name, description: '', tracks: [], createdAt: Date.now(), missing: songs }
          set((s) => ({ playlists: [playlist, ...s.playlists] }))
          return id
        },
        fillMissing: (id, found) =>
          update(id, (p) => ({
            ...p,
            tracks: [...p.tracks, ...without([...found.values()], p.tracks)],
            missing: p.missing?.filter((song) => !found.has(song)),
          })),
        dropMissing: (id, song) => update(id, (p) => ({ ...p, missing: p.missing?.filter((m) => m !== song) })),
        addLiked: (tracks) => set((s) => ({ liked: [...s.liked, ...without(tracks, s.liked)] })),
        remember: (track) =>
          set((s) => ({ history: [track, ...s.history.filter((t) => t.id !== track.id)].slice(0, HISTORY_LIMIT) })),
        clearHistory: () => set({ history: [] }),
        merge: (data) =>
          set((s) => ({
            liked: [...s.liked, ...without(data.liked, s.liked)],
            playlists: [...s.playlists, ...without(data.playlists, s.playlists)],
            saved: [...s.saved, ...without(data.saved, s.saved)],
            history: [...s.history, ...without(data.history, s.history)].slice(0, HISTORY_LIMIT),
          })),
      }
    },
    { name: 'nightjar-library', version: 1 },
  ),
)

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const hasText = (v: unknown, ...keys: string[]) => isRecord(v) && keys.every((k) => typeof v[k] === 'string')
const isItem = (v: unknown) => hasText(v, 'id') && /^(audius|archive):./.test((v as { id: string }).id)
const isTrack = (v: unknown) => isItem(v) && hasText(v, 'title', 'artist') && typeof (v as Track).duration === 'number'

export function exportLibrary(): string {
  const { liked, playlists, saved, history } = useLibrary.getState()
  return JSON.stringify({ app: 'nightjar', version: 1, liked, playlists, saved, history }, null, 2)
}

/** Reads a backup file, dropping anything in it that isn't a valid entry. */
export function parseBackup(text: string): LibraryData {
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    data = undefined
  }
  if (!isRecord(data) || data.app !== 'nightjar') throw new Error('That file is not a Nightjar backup.')
  const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
  const tracks = (v: unknown) => list(v).filter(isTrack) as Track[]
  return {
    liked: tracks(data.liked),
    history: tracks(data.history),
    saved: list(data.saved).filter((c) => isItem(c) && hasText(c, 'title', 'by', 'kind')) as Collection[],
    playlists: list(data.playlists)
      .filter((p) => hasText(p, 'id', 'name'))
      .map((p) => {
        const raw = p as Record<string, unknown>
        return {
          id: raw.id as string,
          name: raw.name as string,
          description: typeof raw.description === 'string' ? raw.description : '',
          tracks: tracks(raw.tracks),
          createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : Date.now(),
          missing: (list(raw.missing).filter((m) => hasText(m, 'title', 'artist')) as WantedSong[]).map((m) => ({
            title: m.title,
            artist: m.artist,
            link: String(m.link).startsWith('https://open.spotify.com/track/') ? m.link : undefined,
          })),
        }
      }),
  }
}
