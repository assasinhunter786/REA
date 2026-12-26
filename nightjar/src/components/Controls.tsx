import { Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward } from 'lucide-react'
import { useState } from 'react'
import { clock } from '../lib/format'
import { cycleRepeat, seek, skipBack, skipNext, toggle, toggleShuffle, usePlayer, useProgress } from '../store/player'

const REPEAT_LABEL = { off: 'Repeat: off', all: 'Repeat: whole list', one: 'Repeat: this song' }

export function Transport() {
  const { current, playing, loading, shuffle, repeat } = usePlayer()
  return (
    <div className="transport">
      <button className={`icon${shuffle ? ' on' : ''}`} aria-pressed={shuffle} aria-label="Shuffle" title="Shuffle" onClick={toggleShuffle}>
        <Shuffle />
      </button>
      <button className="icon" aria-label="Previous" disabled={!current} onClick={skipBack}>
        <SkipBack fill="currentColor" />
      </button>
      <button
        className={`play${loading && playing ? ' loading' : ''}`}
        aria-label={playing ? 'Pause' : 'Play'}
        disabled={!current}
        onClick={toggle}
      >
        {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
      </button>
      <button className="icon" aria-label="Next" disabled={!current} onClick={() => void skipNext()}>
        <SkipForward fill="currentColor" />
      </button>
      <button className={`icon${repeat === 'off' ? '' : ' on'}`} aria-label={REPEAT_LABEL[repeat]} title={REPEAT_LABEL[repeat]} onClick={cycleRepeat}>
        {repeat === 'one' ? <Repeat1 /> : <Repeat />}
      </button>
    </div>
  )
}

export function SeekBar() {
  const { time, duration } = useProgress()
  const enabled = usePlayer((s) => s.current !== null)
  // While dragging, show the handle's position and only move the music on release.
  const [dragging, setDragging] = useState<number | null>(null)
  const shown = dragging ?? time
  const release = () => {
    if (dragging !== null) seek(dragging)
    setDragging(null)
  }
  return (
    <div className="seek">
      <time>{clock(shown)}</time>
      <input
        type="range"
        min={0}
        max={Math.max(1, Math.floor(duration))}
        step={1}
        value={Math.min(shown, duration || 0)}
        disabled={!enabled}
        aria-label="Position in song"
        aria-valuetext={`${clock(shown)} of ${clock(duration)}`}
        style={{ '--fill': `${duration ? Math.min(100, (shown / duration) * 100) : 0}%` } as React.CSSProperties}
        onChange={(e) => setDragging(Number(e.target.value))}
        onPointerUp={release}
        onKeyUp={release}
        onBlur={release}
      />
      <time>{clock(duration)}</time>
    </div>
  )
}
