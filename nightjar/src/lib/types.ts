export type Source = 'audius' | 'archive'

export interface Artwork {
  small: string
  large: string
  /** The same images on other hosts, tried in order when the first host is down. */
  mirrors?: { small: string; large: string }[]
}

export interface Track {
  /** `audius:<id>` or `archive:<item>/<file>`. Stream addresses are derived from this. */
  id: string
  title: string
  artist: string
  artistId?: string
  artwork?: Artwork
  duration: number
  genre?: string
  releasedAt?: string
  plays?: number
  license?: string
  /** True when the artist lets listeners download the song. */
  canDownload?: boolean
  /** Path of the track's page on the source site. */
  pagePath?: string
}

export interface Collection {
  /** `audius:<id>` or `archive:<item>` */
  id: string
  kind: 'album' | 'playlist'
  title: string
  by: string
  byId?: string
  artwork?: Artwork
  description?: string
  releasedAt?: string
  license?: string
  pagePath?: string
}

export interface CollectionWithTracks extends Collection {
  tracks: Track[]
}

export interface Artist {
  id: string
  name: string
  artwork?: Artwork
  bio?: string
  trackCount?: number
  pagePath?: string
}
