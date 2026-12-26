import { Disc3, Download, FileUp, Heart, History, House, Library, Plus, Search, Sparkles } from 'lucide-react'
import { NavLink, useNavigate } from 'react-router-dom'
import { count } from '../lib/format'
import { collectionPath } from '../lib/links'
import { useDownloads } from '../store/downloads'
import { useLibrary } from '../store/library'
import { useUi } from '../store/ui'
import { Cover, PlaylistCover } from './Cover'

export function useCreatePlaylist() {
  const navigate = useNavigate()
  return () => {
    const { playlists, createPlaylist } = useLibrary.getState()
    navigate(`/playlist/${createPlaylist(`My playlist ${playlists.length + 1}`)}`, { state: { isNew: true } })
  }
}

export function Logo() {
  return (
    <svg className="logo" viewBox="3 9 28 17" aria-hidden="true">
      <path d="M4 11c7-1 11 1 14 5 2-4 6-6 10-6-1 8-6 14-14 14 1-3 0-5-2-7-2-3-5-5-8-6Z" fill="currentColor" />
      <circle cx="21.5" cy="14.5" r="1.3" className="eye" />
    </svg>
  )
}

export function Sidebar() {
  const { liked, playlists, saved } = useLibrary()
  const downloads = useDownloads((s) => s.tracks.length)
  const createPlaylist = useCreatePlaylist()
  return (
    <aside className="sidebar">
      <NavLink to="/" className="brand">
        <Logo />
        Nightjar
      </NavLink>
      <nav aria-label="Main">
        <NavLink to="/">
          <House /> Home
        </NavLink>
        <NavLink to="/new">
          <Sparkles /> New songs
        </NavLink>
        <NavLink to="/search">
          <Search /> Browse
        </NavLink>
        <NavLink to="/history">
          <History /> Recently played
        </NavLink>
      </nav>
      <section aria-label="Your library">
        <header>
          <NavLink to="/library">Your library</NavLink>
          <button className="icon" aria-label="New playlist" title="New playlist" onClick={createPlaylist}>
            <Plus />
          </button>
        </header>
        <div className="shelflist">
          <NavLink to="/liked" className="item">
            <span className="cover wing liked">
              <Heart fill="currentColor" />
            </span>
            <span>
              <b>Liked songs</b>
              <small>{count(liked.length, 'song')}</small>
            </span>
          </NavLink>
          <NavLink to="/downloads" className="item">
            <span className="cover wing saved">
              <Download />
            </span>
            <span>
              <b>Downloads</b>
              <small>{count(downloads, 'song')}</small>
            </span>
          </NavLink>
          {playlists.map((p) => (
            <NavLink key={p.id} to={`/playlist/${p.id}`} className="item">
              <PlaylistCover name={p.name} tracks={p.tracks} />
              <span>
                <b>{p.name}</b>
                <small>
                  {count(p.tracks.length, 'song')}
                  {p.missing?.length ? `, ${p.missing.length} not found` : ''}
                </small>
              </span>
            </NavLink>
          ))}
          {saved.map((c) => (
            <NavLink key={c.id} to={collectionPath(c)} className="item">
              <Cover name={c.title} artwork={c.artwork} />
              <span>
                <b>{c.title}</b>
                <small>
                  {c.kind === 'album' ? 'Album' : 'Playlist'} by {c.by}
                </small>
              </span>
            </NavLink>
          ))}
          {!playlists.length && !saved.length && (
            <div className="hint">
              <Disc3 />
              <p>Playlists you make and albums you save show up here.</p>
              <button className="button" onClick={createPlaylist}>
                Make a playlist
              </button>
            </div>
          )}
          <button className="item bring" onClick={() => useUi.setState({ importing: true })}>
            <FileUp /> Bring in Spotify library
          </button>
        </div>
      </section>
    </aside>
  )
}

export function MobileNav() {
  return (
    <nav className="mobile-nav" aria-label="Main">
      <NavLink to="/">
        <House /> Home
      </NavLink>
      <NavLink to="/new">
        <Sparkles /> New
      </NavLink>
      <NavLink to="/search">
        <Search /> Search
      </NavLink>
      <NavLink to="/library">
        <Library /> Library
      </NavLink>
    </nav>
  )
}
