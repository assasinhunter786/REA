import { strFromU8, unzipSync } from 'fflate'

/** A song named in someone's own list, before a playable version is found. */
export interface WantedSong {
  title: string
  artist: string
  /** The song's page on Spotify, when the file names it. */
  link?: string
}

export interface ImportedList {
  name: string
  liked: boolean
  songs: WantedSong[]
}

const LIKED = 'Liked songs from Spotify'
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const list = (v: unknown): any[] => (Array.isArray(v) ? v : [])

function pageOf(uri: unknown): string | undefined {
  const id = text(uri).match(/^spotify:track:([A-Za-z0-9]+)$/)?.[1]
  return id && `https://open.spotify.com/track/${id}`
}

function toSong(title: unknown, artist: unknown, uri: unknown): WantedSong[] {
  const song = { title: text(title), artist: text(artist), link: pageOf(uri) }
  return song.title && song.artist ? [song] : []
}

function readJson(data: any): ImportedList[] {
  const playlists = list(data?.playlists).map((p) => ({
    name: text(p?.name) || 'Spotify playlist',
    liked: false,
    songs: list(p?.items).flatMap((item) => toSong(item?.track?.trackName, item?.track?.artistName, item?.track?.trackUri)),
  }))
  const liked = list(data?.tracks).flatMap((t) => toSong(t?.track, t?.artist, t?.uri))
  return [...playlists, ...(liked.length ? [{ name: LIKED, liked: true, songs: liked }] : [])]
}

/** Reads lines such as "Artist - Title". */
export function readText(content: string, name = 'Imported songs'): ImportedList[] {
  const songs = content.split(/\r?\n/).flatMap((line) => {
    const [artist, ...title] = line.replace(/^\s*\d+[.)]\s+/, '').split(/\s+[-–—]\s+/)
    return toSong(title.join(' - '), artist, undefined)
  })
  return songs.length ? [{ name, liked: false, songs }] : []
}

/** Reads the files of Spotify's account data download, or a plain text list. Throws a message to show. */
export async function readImport(files: File[]): Promise<ImportedList[]> {
  const found: ImportedList[] = []
  const read = (name: string, content: string) => {
    if (!/\.json$/i.test(name)) return found.push(...readText(content, name.replace(/^.*\/|\.[^.]*$/g, '')))
    try {
      found.push(...readJson(JSON.parse(content)))
    } catch {
      // The download holds other files too. One that can't be read must not stop the rest.
    }
  }
  for (const file of files) {
    if (!/\.zip$/i.test(file.name)) {
      read(file.name, await file.text())
      continue
    }
    try {
      const parts = unzipSync(new Uint8Array(await file.arrayBuffer()), {
        filter: (part) => /(^|\/)(Playlist\d*|YourLibrary)\.json$/i.test(part.name),
      })
      for (const [name, bytes] of Object.entries(parts)) read(name, strFromU8(bytes))
    } catch {
      throw new Error("That zip file couldn't be opened. Try downloading it from Spotify again.")
    }
  }
  const lists = found.filter((l) => l.songs.length)
  if (!lists.length) throw new Error('No playlists or liked songs were found in that file.')
  return lists
}
