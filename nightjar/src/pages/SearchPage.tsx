import { ExternalLink } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArtistCard, CollectionCard, Problem, Shelf } from '../components/Shelf'
import { TrackList, TrackListGhost } from '../components/TrackList'
import * as archive from '../lib/archive'
import * as audius from '../lib/audius'
import { GENRES } from '../lib/genres'
import { isMissingArtist, searchCatalogue, suggestArtist, type ReleasedSong } from '../lib/catalogue'
import { useAsync } from '../lib/useAsync'
import { WatchButton } from '../components/WatchButton'

const TABS = ['All', 'Songs', 'Artists', 'Albums', 'Playlists'] as const

function Browse() {
  return (
    <div className="page">
      <h1>Browse</h1>
      <div className="tiles">
        {GENRES.map((g) => (
          <Link key={g.slug} to={`/genre/${g.slug}`} style={{ '--hue': g.hue } as React.CSSProperties}>
            {g.label}
          </Link>
        ))}
      </div>
    </div>
  )
}

/** Released songs that the free sources don't have, so that a well-known artist is never a dead end. */
function Released({ songs }: { songs: ReleasedSong[] }) {
  return (
    <section className="missing">
      <h2>Released songs</h2>
      <p className="note">These aren't on the free sources, so they play on YouTube or Apple Music.</p>
      <ul>
        {songs.map((song) => (
          <li key={song.id}>
            <span className="what">
              <b>{song.title}</b>
              <small>{song.artist}</small>
            </span>
            <WatchButton title={song.title} artist={song.artist} />
            <a href={song.appleUrl} target="_blank" rel="noopener">Apple Music <ExternalLink /></a>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function SearchPage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q')?.trim() ?? ''
  const tab = TABS.find((t) => t === params.get('tab')) ?? 'All'
  const results = useAsync(query ? `search:${query}` : null, () => audius.searchAll(query))
  const labels = useAsync(query ? `labels:${query}` : null, () => archive.searchAlbums(query))
  const released = useAsync(query ? `released:${query}` : null, () => searchCatalogue(query))
  if (!query) return <Browse />
  const suggestion = released.data && suggestArtist(query, released.data)

  const { data } = results
  const part = <T,>(items?: T[]) => ({ data: items, loading: results.loading, retry: results.retry })
  const showing = (name: (typeof TABS)[number]) => tab === 'All' || tab === name
  const found = {
    All: Boolean(data && data.tracks.length + data.artists.length + data.albums.length + data.playlists.length) || Boolean(labels.data?.length || released.data?.length),
    Songs: Boolean(data?.tracks.length || released.data?.length),
    Artists: Boolean(data?.artists.length),
    Albums: Boolean(data?.albums.length || labels.data?.length),
    Playlists: Boolean(data?.playlists.length),
  }
  const settled = Boolean(data) && !labels.loading && !released.loading

  const releasedSongs = showing('Songs') && released.data && released.data.length > 0 && (
    <Released songs={tab === 'All' ? released.data.slice(0, 8) : released.data} />
  )
  const freeArtists = data ? [...data.tracks.map((t) => t.artist), ...data.artists.map((a) => a.name)] : []
  const releasedFirst = released.data && isMissingArtist(query, released.data, freeArtists)

  return (
    <div className={`page${tab === 'All' ? '' : ' wrap'}`}>
      <h1>Results for “{query}”</h1>
      <div className="chips" role="group" aria-label="Show">
        {TABS.map((t) => (
          <button key={t} aria-pressed={t === tab} onClick={() => setParams({ q: query, tab: t }, { replace: true })}>
            {t}
          </button>
        ))}
      </div>
      {suggestion && (
        <p className="note">
          Did you mean <Link to={`/search?q=${encodeURIComponent(suggestion)}`}>{suggestion}</Link>?
        </p>
      )}
      {results.error && <Problem what="search results" retry={results.retry} />}
      {releasedFirst && releasedSongs}
      {showing('Songs') && results.loading && <TrackListGhost />}
      {showing('Songs') && data && data.tracks.length > 0 && (
        <section>
          {tab === 'All' && <h2>Songs</h2>}
          <TrackList tracks={tab === 'All' ? data.tracks.slice(0, 6) : data.tracks} from={`Search: ${query}`} />
        </section>
      )}
      {!releasedFirst && releasedSongs}
      {!results.error && showing('Artists') && (
        <Shelf title="Artists" state={part(data?.artists)}>
          {(items) => items.map((a) => <ArtistCard key={a.id} artist={a} />)}
        </Shelf>
      )}
      {!results.error && showing('Albums') && (
        <Shelf title="Albums" state={part(data?.albums)}>
          {(items) => items.map((c) => <CollectionCard key={c.id} item={c} />)}
        </Shelf>
      )}
      {!results.error && showing('Playlists') && (
        <Shelf title="Playlists" state={part(data?.playlists)}>
          {(items) => items.map((c) => <CollectionCard key={c.id} item={c} />)}
        </Shelf>
      )}
      {showing('Albums') && (
        <Shelf title="From the Internet Archive" state={labels}>
          {(items) => items.map((c) => <CollectionCard key={c.id} item={c} />)}
        </Shelf>
      )}
      {settled && !found[tab] && <p className="note">Nothing here matches “{query}”. Check the spelling or try fewer words.</p>}
    </div>
  )
}
