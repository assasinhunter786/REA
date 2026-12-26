import { Download, ListEnd, Trash2 } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { PlaylistCover } from '../components/Cover'
import { ListHeader, PlayActions } from '../components/ListPage'
import { MissingSongs } from '../components/MissingSongs'
import { TrackList } from '../components/TrackList'
import { count, totalTime } from '../lib/format'
import { useLibrary } from '../store/library'
import { download } from '../store/downloads'
import { addToQueue } from '../store/player'
import { toast } from '../store/ui'

export function PlaylistPage() {
  const id = useParams().id!
  const navigate = useNavigate()
  const isNew = Boolean(useLocation().state?.isNew)
  const playlist = useLibrary((s) => s.playlists.find((p) => p.id === id))
  const library = useLibrary.getState()
  const name = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isNew) name.current?.select()
  }, [id, isNew])

  if (!playlist) {
    return (
      <p className="page note">
        This playlist isn't in your library. <Link to="/library">Go to your library</Link>
      </p>
    )
  }
  const { tracks } = playlist
  const remove = () => {
    library.deletePlaylist(id)
    navigate('/library', { replace: true })
    toast(`Deleted ${playlist.name}`, { label: 'Undo', run: () => library.restorePlaylist(playlist) })
  }
  return (
    <div className="page">
      <ListHeader
        cover={<PlaylistCover name={playlist.name} tracks={tracks} />}
        kind="Your playlist"
        title={
          <input
            key={id}
            ref={name}
            className="rename"
            defaultValue={playlist.name}
            aria-label="Playlist name"
            maxLength={100}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            onBlur={(e) => {
              const value = e.target.value.trim()
              if (value) library.editPlaylist(id, { name: value })
              else e.target.value = playlist.name
            }}
          />
        }
        about={
          <>
            <input
              key={id}
              className="describe"
              defaultValue={playlist.description}
              placeholder="Add a description"
              aria-label="Playlist description"
              maxLength={300}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              onBlur={(e) => library.editPlaylist(id, { description: e.target.value.trim() })}
            />
            <p>
              {count(tracks.length, 'song')}
              {tracks.length > 0 && `, ${totalTime(tracks.reduce((sum, t) => sum + t.duration, 0))}`}
            </p>
          </>
        }
      >
        <PlayActions tracks={tracks} name={playlist.name} />
        {tracks.length > 0 && (
          <button className="icon" aria-label="Add all to queue" title="Add all to queue" onClick={() => addToQueue(tracks)}>
            <ListEnd />
          </button>
        )}
        {tracks.length > 0 && (
          <button className="icon" aria-label="Download all" title="Download all" onClick={() => download(tracks)}>
            <Download />
          </button>
        )}
        <button className="icon" aria-label="Delete playlist" title="Delete playlist" onClick={remove}>
          <Trash2 />
        </button>
      </ListHeader>
      {tracks.length ? (
        <TrackList
          tracks={tracks}
          from={playlist.name}
          onRemove={(track) => library.removeFromPlaylist(id, track.id)}
          onMove={(from, to) => library.moveInPlaylist(id, from, to)}
        />
      ) : playlist.missing?.length ? null : (
        <p className="note">
          No songs yet. Find some in <Link to="/new">New songs</Link>, then choose “Add to playlist” in a song's menu.
        </p>
      )}
      <MissingSongs playlist={playlist} />
    </div>
  )
}
