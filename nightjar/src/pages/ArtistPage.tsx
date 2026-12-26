import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Cover } from '../components/Cover'
import { ListHeader, PlayActions } from '../components/ListPage'
import { CollectionCard, Problem, Shelf } from '../components/Shelf'
import { TrackList, TrackListGhost } from '../components/TrackList'
import * as audius from '../lib/audius'
import { count } from '../lib/format'
import { useAsync } from '../lib/useAsync'

export function ArtistPage() {
  const id = useParams().id!
  const { data, error, retry } = useAsync(`artist:${id}`, () => audius.artistPage(id))
  const [sort, setSort] = useState<'popular' | 'newest'>('popular')
  if (error) return <div className="page"><Problem what="this artist" retry={retry} /></div>
  if (!data) return <div className="page"><div className="lead ghost" /><TrackListGhost /></div>

  const { artist, tracks, albums, playlists } = data
  // The service returns the newest songs first.
  const songs = sort === 'newest' ? tracks : [...tracks].sort((a, b) => (b.plays ?? 0) - (a.plays ?? 0))
  const ready = <T,>(items: T[]) => ({ data: items, loading: false, retry })
  return (
    <div className="page">
      <ListHeader
        cover={<Cover artwork={artist.artwork} name={artist.name} size="large" shape="petal" />}
        kind="Artist"
        title={artist.name}
        about={
          <>
            <p>{count(artist.trackCount ?? tracks.length, 'song')}</p>
            {artist.bio && <p className="description">{artist.bio}</p>}
          </>
        }
      >
        <PlayActions tracks={songs} name={artist.name} />
        <a className="icon" href={`https://audius.co${encodeURI(artist.pagePath ?? '')}`} target="_blank" rel="noopener" aria-label="Open on Audius" title="Open on Audius">
          <ExternalLink />
        </a>
      </ListHeader>
      <Shelf title="Albums" state={ready(albums)}>
        {(items) => items.map((c) => <CollectionCard key={c.id} item={c} />)}
      </Shelf>
      <div className="chips" role="group" aria-label="Sort songs">
        <button aria-pressed={sort === 'popular'} onClick={() => setSort('popular')}>Most played</button>
        <button aria-pressed={sort === 'newest'} onClick={() => setSort('newest')}>Newest</button>
      </div>
      <TrackList tracks={songs} from={artist.name} showDate />
      {!songs.length && <p className="note">This artist has no songs that can be streamed for free.</p>}
      <Shelf title="Playlists" state={ready(playlists)}>
        {(items) => items.map((c) => <CollectionCard key={c.id} item={c} />)}
      </Shelf>
    </div>
  )
}
