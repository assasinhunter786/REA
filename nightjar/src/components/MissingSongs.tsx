import { ExternalLink, Search, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { count } from '../lib/format'
import { lookAgain, stopMatching, useMatching } from '../store/importer'
import { useLibrary, type Playlist } from '../store/library'
import { WatchButton } from './WatchButton'

/** The songs of an imported playlist that have no free version yet. */
export function MissingSongs({ playlist }: { playlist: Playlist }) {
  const { playlistId, done, total } = useMatching()
  const missing = playlist.missing ?? []
  if (!missing.length) return null
  const looking = playlistId === playlist.id
  return (
    <section className="missing">
      <header>
        <h2>{looking ? 'Looking for your songs' : 'Not on the free sources'}</h2>
        {looking ? (
          <button className="button" onClick={stopMatching}>Stop</button>
        ) : (
          <button className="button" disabled={playlistId !== null} onClick={() => lookAgain(playlist.id)}>Look again</button>
        )}
      </header>
      {looking ? (
        <p className="note" role="status">
          <progress value={done} max={total} /> Checked {done} of {total}. You can keep using Nightjar.
        </p>
      ) : (
        <p className="note">
          The artists haven't put {missing.length === 1 ? 'this song' : `these ${count(missing.length, 'song')}`} on Audius.
          Search may still find covers and remixes.
        </p>
      )}
      <ul>
        {missing.map((song, i) => {
          const query = `${song.title} ${song.artist}`
          return (
            <li key={i}>
              <span className="what">
                <b>{song.title}</b>
                <small>{song.artist}</small>
              </span>
              <Link className="icon" to={`/search?q=${encodeURIComponent(query)}`} aria-label={`Search for ${song.title}`} title="Search Nightjar">
                <Search />
              </Link>
              <WatchButton title={song.title} artist={song.artist} />
              {song.link && <a href={song.link} target="_blank" rel="noopener">Spotify <ExternalLink /></a>}
              {!looking && (
                <button className="icon" aria-label={`Remove ${song.title}`} onClick={() => useLibrary.getState().dropMissing(playlist.id, song)}>
                  <X />
                </button>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
