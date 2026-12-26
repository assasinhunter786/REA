import { useParams } from 'react-router-dom'
import { PlayActions } from '../components/ListPage'
import { ArtistCard, Problem, Shelf } from '../components/Shelf'
import { TrackList, TrackListGhost } from '../components/TrackList'
import * as audius from '../lib/audius'
import { GENRES, type Genre } from '../lib/genres'
import type { Track } from '../lib/types'
import { useAsync } from '../lib/useAsync'

function unique(tracks: Track[]) {
  const seen = new Set<string>()
  return tracks.filter((t) => !seen.has(t.id) && seen.add(t.id))
}

async function songsFor({ genre, query }: Genre): Promise<Track[]> {
  if (query) {
    const [recent, popular] = await Promise.all([
      audius.searchTracks(query, 'recent', 25),
      audius.searchTracks(query, 'popular', 50),
    ])
    return unique([...recent, ...popular])
  }
  const week = await audius.trending({ genre })
  return week.length >= 20 ? week : unique([...week, ...(await audius.trending({ genre, time: 'allTime' }))])
}

export function GenrePage() {
  const { slug } = useParams()
  const genre = GENRES.find((g) => g.slug === slug)
  const songs = useAsync(genre ? `genre:${slug}` : null, () => songsFor(genre!))
  const artists = useAsync(genre?.genre ? `artists:${slug}` : null, () => audius.topArtists(genre!.genre!))
  if (!genre) return <p className="page note">That genre doesn't exist.</p>
  return (
    <div className="page">
      <div className="genre-title" style={{ '--hue': genre.hue } as React.CSSProperties}>
        <h1>{genre.label}</h1>
      </div>
      {songs.data && (
        <div className="actions">
          <PlayActions tracks={songs.data} name={genre.label} />
        </div>
      )}
      {genre.genre && (
        <Shelf title="Top artists" state={artists}>
          {(items) => items.map((a) => <ArtistCard key={a.id} artist={a} />)}
        </Shelf>
      )}
      {songs.error && <Problem what="these songs" retry={songs.retry} />}
      {songs.loading && <TrackListGhost />}
      {songs.data && <TrackList tracks={songs.data} from={genre.label} showDate />}
    </div>
  )
}
