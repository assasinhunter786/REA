import { ChevronDown, Ellipsis, ExternalLink, ListMusic } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { shortDate } from '../lib/format'
import { artistPath, sourceName, sourceUrl } from '../lib/links'
import { usePlayer } from '../store/player'
import { useUi } from '../store/ui'
import { SeekBar, Transport } from './Controls'
import { Cover } from './Cover'
import { DownloadButton } from './DownloadButton'
import { SleepButton } from './PlayerBar'
import { openTrackMenu } from './trackMenu'
import { LikeButton } from './TrackList'

export function ExpandedPlayer() {
  const track = usePlayer((s) => s.current!.track)
  const listName = usePlayer((s) => s.listName)
  const close = useRef<HTMLButtonElement>(null)
  const shut = () => useUi.setState({ expanded: false })

  useEffect(() => {
    close.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !e.defaultPrevented && shut()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const facts = [track.genre, shortDate(track.releasedAt), track.license].filter(Boolean).join(', ')
  return (
    <section className="expanded" role="dialog" aria-label="Full player">
      <header>
        <button ref={close} className="icon" aria-label="Close full player" onClick={shut}>
          <ChevronDown />
        </button>
        <p>{listName}</p>
        <button className="icon" aria-label="More options" aria-haspopup="menu" onClick={(e) => openTrackMenu(e, track)}>
          <Ellipsis />
        </button>
      </header>
      <div className="body">
        <Cover artwork={track.artwork} name={track.title} size="large" />
        <div className="panel">
          <div className="title">
            <div>
              <h1>{track.title}</h1>
              <p>{track.artistId ? <Link to={artistPath(track.artistId)}>{track.artist}</Link> : track.artist}</p>
            </div>
            <DownloadButton track={track} />
            <LikeButton track={track} />
          </div>
          <SeekBar />
          <Transport />
          <footer>
            <SleepButton />
            <a href={sourceUrl(track)} target="_blank" rel="noopener">
              {sourceName(track.id)} <ExternalLink />
            </a>
            <button
              className="icon"
              aria-label="Queue"
              onClick={() => useUi.setState({ expanded: false, queueOpen: true })}
            >
              <ListMusic />
            </button>
          </footer>
          {facts && <p className="facts">{facts}</p>}
        </div>
      </div>
    </section>
  )
}
