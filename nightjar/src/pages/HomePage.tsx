import { Play } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Cover } from '../components/Cover'
import { ArtistCard, CollectionCard, Shelf, TrackCard } from '../components/Shelf'
import * as archive from '../lib/archive'
import * as audius from '../lib/audius'
import { GENRES } from '../lib/genres'
import { artistPath } from '../lib/links'
import type { Track } from '../lib/types'
import { useAsync, type Async } from '../lib/useAsync'
import { useLibrary } from '../store/library'
import { playTracks } from '../store/player'

const CARDS = 16

function Lead({ tracks }: { tracks: Track[] }) {
  const [track] = tracks
  return (
    <section className="lead">
      <Cover artwork={track.artwork} name={track.title} size="large" />
      <div>
        <p className="kind">Leading this week's new songs</p>
        <h1>{track.title}</h1>
        <p>{track.artistId ? <Link to={artistPath(track.artistId)}>{track.artist}</Link> : track.artist}</p>
        <button className="button primary" onClick={() => playTracks(tracks, 'New and rising', 0)}>
          <Play fill="currentColor" /> Play
        </button>
      </div>
    </section>
  )
}

const songs = (items: Track[], from: string) =>
  items.slice(0, CARDS).map((t, i) => <TrackCard key={t.id} tracks={items} index={i} from={from} />)

function SongShelf({ title, more, state }: { title: string; more?: string; state: Async<Track[]> }) {
  return (
    <Shelf title={title} more={more} state={state}>
      {(items) => songs(items, title)}
    </Shelf>
  )
}

export function HomePage() {
  const history = useLibrary((s) => s.history)
  const rising = useAsync('rising', () => audius.risingNew())
  const latest = useAsync('latest:', () => audius.latest())
  const punjabi = useAsync('genre:punjabi:recent', () => audius.searchTracks('punjabi', 'recent'))
  const albums = useAsync('albums', () => audius.trendingCollections('album'))
  const playlists = useAsync('playlists', () => audius.trendingCollections('playlist'))
  const artists = useAsync('artists', () => audius.topArtists('Pop'))
  const lofi = useAsync('lofi', () => audius.trending({ genre: 'Lo-Fi' }))
  const labels = useAsync('labels', () => archive.popularAlbums())

  return (
    <div className="page home">
      {rising.data?.[0] && <Lead tracks={rising.data} />}
      {rising.loading && <div className="lead ghost" aria-hidden="true" />}
      <nav className="chips" aria-label="Genres">
        {GENRES.slice(0, 8).map((g) => (
          <Link key={g.slug} to={`/genre/${g.slug}`}>
            {g.label}
          </Link>
        ))}
      </nav>
      <SongShelf title="New and rising" more="/new" state={rising} />
      {history.length > 0 && (
        <SongShelf title="Recently played" more="/history" state={{ data: history, loading: false, retry() {} }} />
      )}
      <SongShelf title="Just released" more="/new?show=latest" state={latest} />
      <Shelf title="Albums people are playing" state={albums}>
        {(items) => items.map((c) => <CollectionCard key={c.id} item={c} />)}
      </Shelf>
      <SongShelf title="New Punjabi songs" more="/genre/punjabi" state={punjabi} />
      <Shelf title="Playlists of the week" state={playlists}>
        {(items) => items.map((c) => <CollectionCard key={c.id} item={c} />)}
      </Shelf>
      <Shelf title="Pop artists" state={artists}>
        {(items) => items.map((a) => <ArtistCard key={a.id} artist={a} />)}
      </Shelf>
      <SongShelf title="Lo-fi for late nights" more="/genre/lo-fi" state={lofi} />
      <Shelf title="Free albums from small labels" state={labels}>
        {(items) => items.map((c) => <CollectionCard key={c.id} item={c} />)}
      </Shelf>
    </div>
  )
}
