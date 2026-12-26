import { Ellipsis, Heart, Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { clock, shortDate } from '../lib/format'
import { artistPath } from '../lib/links'
import type { Track } from '../lib/types'
import { useLibrary } from '../store/library'
import { playTracks, toggle, usePlayer } from '../store/player'
import { Cover } from './Cover'
import { DownloadButton } from './DownloadButton'
import { openTrackMenu, toggleLike } from './trackMenu'

interface Props {
  tracks: Track[]
  /** What the queue calls this list, such as the playlist's name. */
  from: string
  showDate?: boolean
  onRemove?(track: Track): void
  onMove?(from: number, to: number): void
}

export function LikeButton({ track }: { track: Track }) {
  const liked = useLibrary((s) => s.liked.some((t) => t.id === track.id))
  return (
    <button
      className={`icon like${liked ? ' on' : ''}`}
      aria-pressed={liked}
      aria-label={`Like ${track.title}`}
      onClick={() => toggleLike(track)}
    >
      <Heart fill={liked ? 'currentColor' : 'none'} />
    </button>
  )
}

export function TrackList({ tracks, from, showDate, onRemove, onMove }: Props) {
  const currentId = usePlayer((s) => s.current?.track.id)
  const playing = usePlayer((s) => s.playing)
  const [dragged, setDragged] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)
  const stopDragging = () => {
    setDragged(null)
    setOver(null)
  }

  return (
    <ol className="tracks">
      {tracks.map((track, i) => {
        const current = track.id === currentId
        const play = () => (current ? toggle() : playTracks(tracks, from, i))
        const menu = (event: React.MouseEvent) =>
          openTrackMenu(event, track, {
            onRemove: onRemove && (() => onRemove(track)),
            onMoveUp: onMove && i > 0 ? () => onMove(i, i - 1) : undefined,
            onMoveDown: onMove && i < tracks.length - 1 ? () => onMove(i, i + 1) : undefined,
          })
        return (
          <li
            key={`${track.id}-${i}`}
            className={`track${current ? ' current' : ''}${over === i && dragged !== i ? ' drop' : ''}`}
            onContextMenu={menu}
            draggable={Boolean(onMove)}
            onDragStart={(e) => {
              e.dataTransfer.effectAllowed = 'move'
              setDragged(i)
            }}
            onDragOver={(e) => {
              if (dragged === null) return
              e.preventDefault()
              setOver(i)
            }}
            onDrop={() => {
              if (dragged !== null) onMove?.(dragged, i)
              stopDragging()
            }}
            onDragEnd={stopDragging}
          >
            <button className="number" onClick={play} aria-label={`${current && playing ? 'Pause' : 'Play'} ${track.title}`}>
              <span>{i + 1}</span>
              {current && playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
            </button>
            <Cover artwork={track.artwork} name={track.title} shape="plain" />
            <div className="what">
              <button className="name" onClick={play} tabIndex={-1} title={track.title}>
                {track.title}
              </button>
              <p>{track.artistId ? <Link to={artistPath(track.artistId)}>{track.artist}</Link> : track.artist}</p>
            </div>
            <span className="extra">{showDate ? shortDate(track.releasedAt) : (track.genre ?? track.license)}</span>
            <DownloadButton track={track} />
            <LikeButton track={track} />
            <time>{clock(track.duration)}</time>
            <button className="icon" aria-label={`More options for ${track.title}`} aria-haspopup="menu" onClick={menu}>
              <Ellipsis />
            </button>
          </li>
        )
      })}
    </ol>
  )
}

export function TrackListGhost() {
  return (
    <div className="tracks" aria-busy="true" aria-label="Loading songs">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="track ghost" />
      ))}
    </div>
  )
}
