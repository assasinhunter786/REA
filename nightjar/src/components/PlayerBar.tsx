import { ListMusic, Maximize2, MoonStar, Volume1, Volume2, VolumeX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { artistPath } from '../lib/links'
import { setSleepTimer, setVolume, toggleMute, usePlayer } from '../store/player'
import { useUi } from '../store/ui'
import { SeekBar, Transport } from './Controls'
import { Cover } from './Cover'
import { DownloadButton } from './DownloadButton'
import { openMenu, openTrackMenu } from './trackMenu'
import { LikeButton } from './TrackList'

const SLEEP_CHOICES = [15, 30, 45, 60]

export function SleepButton() {
  const sleepAt = usePlayer((s) => s.sleepAt)
  return (
    <button
      className={`icon${sleepAt ? ' on' : ''}`}
      aria-label="Sleep timer"
      title="Sleep timer"
      aria-haspopup="menu"
      onClick={(e) =>
        openMenu(e, [
          ...SLEEP_CHOICES.map((m) => ({ label: `Stop in ${m} minutes`, onSelect: () => setSleepTimer(m) })),
          ...(sleepAt ? [{ label: 'Turn off timer', onSelect: () => setSleepTimer(null) }] : []),
        ])
      }
    >
      <MoonStar />
    </button>
  )
}

export function PlayerBar() {
  const track = usePlayer((s) => s.current?.track)
  const volume = usePlayer((s) => (s.muted ? 0 : s.volume))
  const queueOpen = useUi((s) => s.queueOpen)
  const expand = () => track && useUi.setState({ expanded: true })
  const VolumeIcon = volume === 0 ? VolumeX : volume < 0.5 ? Volume1 : Volume2

  return (
    <footer className="player" aria-label="Player">
      <div className="now" onContextMenu={(e) => track && openTrackMenu(e, track)}>
        {track ? (
          <>
            <button className="art" aria-label="Open full player" onClick={expand}>
              <Cover artwork={track.artwork} name={track.title} />
            </button>
            <div className="what">
              <button className="name" onClick={expand} tabIndex={-1} title={track.title}>
                {track.title}
              </button>
              <p>{track.artistId ? <Link to={artistPath(track.artistId)}>{track.artist}</Link> : track.artist}</p>
            </div>
            <LikeButton track={track} />
            <DownloadButton track={track} />
          </>
        ) : (
          <p className="idle">Pick a song to start listening.</p>
        )}
      </div>
      <div className="middle">
        <Transport />
        <SeekBar />
      </div>
      <div className="side">
        <SleepButton />
        <button
          className={`icon${queueOpen ? ' on' : ''}`}
          aria-pressed={queueOpen}
          aria-label="Queue"
          title="Queue"
          onClick={() => useUi.setState({ queueOpen: !queueOpen, video: null })}
        >
          <ListMusic />
        </button>
        <button className="icon" aria-label={volume ? 'Mute' : 'Unmute'} onClick={toggleMute}>
          <VolumeIcon />
        </button>
        <input
          type="range"
          className="volume"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          aria-label="Volume"
          aria-valuetext={`${Math.round(volume * 100)}%`}
          style={{ '--fill': `${volume * 100}%` } as React.CSSProperties}
          onChange={(e) => setVolume(Number(e.target.value))}
        />
        <button className="icon" aria-label="Full player" title="Full player" disabled={!track} onClick={expand}>
          <Maximize2 />
        </button>
      </div>
    </footer>
  )
}
