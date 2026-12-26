import { create } from 'zustand'
import { searchTracks } from '../lib/audius'
import { count } from '../lib/format'
import { findMatch } from '../lib/match'
import type { ImportedList, WantedSong } from '../lib/spotifyImport'
import type { Track } from '../lib/types'
import { useLibrary } from './library'
import { toast } from './ui'

/** Progress of the search for playable versions of imported songs. */
export const useMatching = create<{ playlistId: string | null; done: number; total: number }>()(() => ({
  playlistId: null,
  done: 0,
  total: 0,
}))

const PAUSE = 250
const waiting: { id: string; like: boolean }[] = []
let working = false
let stopped = false

async function matchPlaylist(id: string, like: boolean): Promise<number> {
  const wanted = useLibrary.getState().playlists.find((p) => p.id === id)?.missing ?? []
  const found = new Map<WantedSong, Track>()
  useMatching.setState({ playlistId: id, total: wanted.length, done: 0 })
  let failures = 0
  for (const song of wanted) {
    if (stopped) break
    try {
      const track = findMatch(song, await searchTracks(`${song.title} ${song.artist}`, 'relevant', 10))
      if (track) found.set(song, track)
      failures = 0
    } catch {
      if (++failures === 5) {
        stopped = true
        toast('The search for songs stopped. Check your connection, then press “Look again” in the playlist.')
      }
    }
    useMatching.setState((s) => ({ done: s.done + 1 }))
    await new Promise((resolve) => setTimeout(resolve, PAUSE))
  }
  const library = useLibrary.getState()
  library.fillMissing(id, found)
  if (like) library.addLiked([...found.values()])
  return found.size
}

async function work() {
  if (working) return
  working = true
  stopped = false
  let matched = 0
  for (let next = waiting.shift(); next && !stopped; next = waiting.shift()) matched += await matchPlaylist(next.id, next.like)
  waiting.length = 0
  working = false
  useMatching.setState({ playlistId: null, done: 0, total: 0 })
  if (!stopped) toast(matched ? `Found ${count(matched, 'song')} you can play here` : 'None of these songs are on the free sources yet.')
}

export function lookAgain(id: string) {
  waiting.push({ id, like: false })
  void work()
}

export function stopMatching() {
  stopped = true
}

/** Adds the lists to the library straight away, then looks for songs that can be played. */
export function importLists(lists: ImportedList[]): string {
  const { importPlaylist } = useLibrary.getState()
  // Added last to first, so that the library shows them in the file's order.
  const ids = [...lists].reverse().map((l) => ({ id: importPlaylist(l.name, l.songs), like: l.liked })).reverse()
  waiting.push(...ids)
  void work()
  return ids[0].id
}
