import { splitId } from './links'
import type { Track } from './types'

/** Whether the artist or the licence lets listeners keep a copy of a song. */
export function mayDownload(track: Pick<Track, 'id' | 'canDownload' | 'license'>): boolean {
  // Everything listed from the Internet Archive carries a Creative Commons licence, and all of those allow copying.
  if (splitId(track.id).source === 'archive') return true
  return track.canDownload === true
}
