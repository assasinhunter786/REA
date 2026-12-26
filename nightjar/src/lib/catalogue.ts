import { getJson } from './http'
import { plain } from './match'

/** A commercially released song. Nightjar can't stream these, only point to where they play. */
export interface ReleasedSong {
  id: string
  title: string
  artist: string
  appleUrl: string
}

/** Looks a song or artist up in Apple's public catalogue, which also copes with misspelled names. */
export async function searchCatalogue(term: string): Promise<ReleasedSong[]> {
  const params = new URLSearchParams({ term, media: 'music', entity: 'song', limit: '25' })
  const { results } = await getJson(`https://itunes.apple.com/search?${params}`)
  const seen = new Set<string>()
  return (results as any[])
    .filter((r) => r.trackId && r.trackName && r.artistName && String(r.trackViewUrl).startsWith('https://'))
    .map((r) => ({ id: String(r.trackId), title: r.trackName, artist: r.artistName, appleUrl: r.trackViewUrl }))
    .filter((s) => {
      const key = plain(`${s.title} ${s.artist}`)
      return !seen.has(key) && seen.add(key)
    })
}

function distance(a: string, b: string): number {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    row = next
  }
  return row[b.length]
}

/** Whether the search names an artist of released songs whom the free sources don't have. */
export function isMissingArtist(query: string, songs: ReleasedSong[], freeArtists: string[]): boolean {
  const name = plain(suggestArtist(query, songs) ?? query)
  return songs.some((s) => artistsOf(s).some((a) => plain(a) === name)) && !freeArtists.some((a) => plain(a) === name)
}

const artistsOf = (song: ReleasedSong) => song.artist.split(/,\s*|\s+&\s+/)

/** The artist the listener probably meant, when their spelling is close to one but not the same. */
export function suggestArtist(query: string, songs: ReleasedSong[]): string | undefined {
  const typed = plain(query)
  const counts = new Map<string, number>()
  for (const song of songs)
    for (const name of artistsOf(song)) counts.set(name, (counts.get(name) ?? 0) + 1)
  if ([...counts.keys()].some((name) => plain(name) === typed)) return undefined
  return [...counts]
    .filter(([name, n]) => n > 1 && distance(typed, plain(name)) <= Math.floor(typed.length / 4))
    .sort((a, b) => b[1] - a[1])[0]?.[0]
}
