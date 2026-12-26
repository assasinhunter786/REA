import { Download, FileUp, Heart, History, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PlaylistCover } from '../components/Cover'
import { ListHeader, PlayActions } from '../components/ListPage'
import { CollectionCard } from '../components/Shelf'
import { useCreatePlaylist } from '../components/Sidebar'
import { TrackList } from '../components/TrackList'
import { count } from '../lib/format'
import { useDownloads } from '../store/downloads'
import { useLibrary } from '../store/library'
import { useUi } from '../store/ui'

const matches = (filter: string, ...texts: string[]) =>
  texts.some((text) => text.toLowerCase().includes(filter.trim().toLowerCase()))

export function LibraryPage() {
  const { liked, playlists, saved } = useLibrary()
  const [filter, setFilter] = useState('')
  const createPlaylist = useCreatePlaylist()
  const downloads = useDownloads((s) => s.tracks.length)
  const shownPlaylists = playlists.filter((p) => matches(filter, p.name))
  const shownSaved = saved.filter((c) => matches(filter, c.title, c.by))
  return (
    <div className="page wrap">
      <h1>Your library</h1>
      <div className="actions">
        <input className="filter" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find in your library" aria-label="Find in your library" />
        <button className="button primary" onClick={createPlaylist}>
          <Plus /> New playlist
        </button>
        <button className="button" onClick={() => useUi.setState({ importing: true })}>
          <FileUp /> Bring in Spotify library
        </button>
      </div>
      <div className="row">
        {matches(filter, 'Liked songs') && (
          <article className="card">
            <div className="art">
              <span className="cover wing liked"><Heart fill="currentColor" /></span>
            </div>
            <Link className="name cover-link" to="/liked">Liked songs</Link>
            <p>{count(liked.length, 'song')}</p>
          </article>
        )}
        {matches(filter, 'Downloads') && (
          <article className="card">
            <div className="art">
              <span className="cover wing saved"><Download /></span>
            </div>
            <Link className="name cover-link" to="/downloads">Downloads</Link>
            <p>{count(downloads, 'song')}</p>
          </article>
        )}
        {matches(filter, 'Recently played') && (
          <article className="card">
            <div className="art">
              <span className="cover wing recent"><History /></span>
            </div>
            <Link className="name cover-link" to="/history">Recently played</Link>
            <p>On this device</p>
          </article>
        )}
        {shownPlaylists.map((p) => (
          <article key={p.id} className="card">
            <div className="art">
              <PlaylistCover name={p.name} tracks={p.tracks} />
            </div>
            <Link className="name cover-link" to={`/playlist/${p.id}`}>{p.name}</Link>
            <p>{count(p.tracks.length, 'song')}</p>
          </article>
        ))}
        {shownSaved.map((c) => <CollectionCard key={c.id} item={c} />)}
      </div>
    </div>
  )
}

export function LikedPage() {
  const liked = useLibrary((s) => s.liked)
  const [filter, setFilter] = useState('')
  const shown = liked.filter((t) => matches(filter, t.title, t.artist))
  return (
    <div className="page">
      <ListHeader
        cover={<span className="cover wing liked"><Heart fill="currentColor" /></span>}
        kind="Your library"
        title="Liked songs"
        about={<p>{count(liked.length, 'song')}</p>}
      >
        <PlayActions tracks={shown} name="Liked songs" />
        {liked.length > 5 && (
          <input className="filter" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Find in liked songs" aria-label="Find in liked songs" />
        )}
      </ListHeader>
      <TrackList tracks={shown} from="Liked songs" />
      {!liked.length && <p className="note">Press the heart on any song to keep it here.</p>}
    </div>
  )
}

export function HistoryPage() {
  const history = useLibrary((s) => s.history)
  return (
    <div className="page">
      <h1>Recently played</h1>
      <div className="actions">
        <PlayActions tracks={history} name="Recently played" />
        {history.length > 0 && <button className="button" onClick={useLibrary.getState().clearHistory}>Clear history</button>}
      </div>
      <TrackList tracks={history} from="Recently played" />
      {!history.length && <p className="note">Songs you listen to show up here.</p>}
    </div>
  )
}
