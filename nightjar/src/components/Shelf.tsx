import { Pause, Play } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import * as archive from '../lib/archive'
import * as audius from '../lib/audius'
import { artistPath, collectionPath, splitId } from '../lib/links'
import type { Artist, Collection, Track } from '../lib/types'
import type { Async } from '../lib/useAsync'
import { playTracks, toggle, usePlayer } from '../store/player'
import { toast } from '../store/ui'
import { Cover } from './Cover'
import { openTrackMenu } from './trackMenu'

export const loadCollection = (id: string) => {
  const { source, key } = splitId(id)
  return source === 'archive' ? archive.collection(key) : audius.collection(key)
}

export function Problem({ what, retry }: { what: string; retry(): void }) {
  return (
    <div className="problem">
      <p>Couldn't load {what}. Check your connection and try again.</p>
      <button className="button" onClick={retry}>
        Try again
      </button>
    </div>
  )
}

interface ShelfProps<T> {
  title: string
  more?: string
  state: Async<T[]>
  children(items: T[]): ReactNode
}

/** A titled row of cards that handles its own loading and failure. Hidden when it has nothing to show. */
export function Shelf<T>({ title, more, state, children }: ShelfProps<T>) {
  if (state.data && !state.data.length) return null
  return (
    <section className="shelf" aria-busy={state.loading}>
      <header>
        <h2>{title}</h2>
        {more && <Link to={more}>See all</Link>}
      </header>
      {state.error ? (
        <Problem what={title.toLowerCase()} retry={state.retry} />
      ) : (
        <div className="row">
          {state.data
            ? children(state.data)
            : Array.from({ length: 7 }, (_, i) => <div key={i} className="card ghost" aria-hidden="true" />)}
        </div>
      )}
    </section>
  )
}

export function PlayButton({ playing, label, onClick }: { playing: boolean; label: string; onClick(): void }) {
  return (
    <button className="play" aria-label={playing ? 'Pause' : label} onClick={onClick}>
      {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
    </button>
  )
}

export function TrackCard({ tracks, index, from }: { tracks: Track[]; index: number; from: string }) {
  const track = tracks[index]
  const current = usePlayer((s) => s.current?.track.id === track.id)
  const playing = usePlayer((s) => s.playing) && current
  const play = () => (current ? toggle() : playTracks(tracks, from, index))
  return (
    <article className={`card${current ? ' current' : ''}`} onContextMenu={(e) => openTrackMenu(e, track)}>
      <div className="art">
        <Cover artwork={track.artwork} name={track.title} />
        <PlayButton playing={playing} label={`Play ${track.title}`} onClick={play} />
      </div>
      <button className="name" onClick={play} title={track.title}>
        {track.title}
      </button>
      <p>{track.artistId ? <Link to={artistPath(track.artistId)}>{track.artist}</Link> : track.artist}</p>
    </article>
  )
}

export function CollectionCard({ item }: { item: Collection }) {
  const active = usePlayer((s) => s.listName === item.title && s.current !== null)
  const playing = usePlayer((s) => s.playing) && active
  const play = async () => {
    if (active) return toggle()
    try {
      const { tracks } = await loadCollection(item.id)
      if (tracks.length) playTracks(tracks, item.title)
      else toast(`“${item.title}” has no songs that can be played.`)
    } catch {
      toast(`Couldn't open “${item.title}”. Try again in a moment.`)
    }
  }
  return (
    <article className="card">
      <div className="art">
        <Cover artwork={item.artwork} name={item.title} />
        <PlayButton playing={playing} label={`Play ${item.title}`} onClick={play} />
      </div>
      <Link className="name cover-link" to={collectionPath(item)} title={item.title}>
        {item.title}
      </Link>
      <p>{item.by}</p>
    </article>
  )
}

export function ArtistCard({ artist }: { artist: Artist }) {
  return (
    <article className="card">
      <div className="art">
        <Cover artwork={artist.artwork} name={artist.name} shape="petal" />
      </div>
      <Link className="name cover-link" to={artistPath(artist.id)}>
        {artist.name}
      </Link>
      <p>Artist</p>
    </article>
  )
}
