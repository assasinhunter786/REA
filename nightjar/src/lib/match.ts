import type { WantedSong } from './spotifyImport'
import type { Track } from './types'

export const plain = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

/** A title without the parts that don't change which recording it is, such as "(feat. …)". */
function baseTitle(title: string): string {
  return plain(
    title
      .replace(/[([](feat|ft|featuring|with|prod)\b[^)\]]*[)\]]/gi, ' ')
      .replace(/\s(feat|ft|featuring)\.?\s.*$/i, ' ')
      .replace(/\s-\s(\d{4}\s)?remaster(ed)?(\s\d{4})?$|[([](\d{4}\s)?remaster(ed)?(\s\d{4})?[)\]]/gi, ' '),
  )
}

/**
 * Finds the artist's own upload of a song. Covers and remixes don't count, because
 * they are other recordings: the title and the uploading artist both have to agree.
 */
export function findMatch(song: WantedSong, candidates: Track[]): Track | undefined {
  const artist = plain(song.artist)
  const title = baseTitle(song.title)
  if (!artist || !title) return undefined
  return candidates.find((c) => {
    if (plain(c.artist) !== artist) return false
    const theirs = baseTitle(c.title)
    return theirs === title || theirs === `${artist} ${title}` || theirs === `${title} ${artist}`
  })
}
