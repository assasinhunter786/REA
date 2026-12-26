import { X } from 'lucide-react'
import { useState } from 'react'
import type { Entry } from '../lib/queue'
import { clearQueue, jumpTo, moveInQueue, removeFromQueue, usePlayer } from '../store/player'
import { useUi } from '../store/ui'
import { Cover } from './Cover'

// A long list stays queued in full, but drawing all of it would slow the panel down.
const SHOWN = 100

function Entries({ part, entries }: { part: 'manual' | 'upcoming'; entries: Entry[] }) {
  const [dragged, setDragged] = useState<number | null>(null)
  return (
    <ol>
      {entries.slice(0, SHOWN).map(({ uid, track }, i) => (
        <li
          key={uid}
          draggable
          onDragStart={() => setDragged(i)}
          onDragOver={(e) => dragged !== null && e.preventDefault()}
          onDrop={() => dragged !== null && moveInQueue(part, dragged, i)}
          onDragEnd={() => setDragged(null)}
        >
          <button className="item" onClick={() => jumpTo(uid)} aria-label={`Play ${track.title} now`}>
            <Cover artwork={track.artwork} name={track.title} shape="plain" />
            <span>
              <b>{track.title}</b>
              <small>{track.artist}</small>
            </span>
          </button>
          <button className="icon" aria-label={`Remove ${track.title} from queue`} onClick={() => removeFromQueue(uid)}>
            <X />
          </button>
        </li>
      ))}
    </ol>
  )
}

export function QueuePanel() {
  const { current, manual, upcoming, listName } = usePlayer()
  return (
    <aside className="queue" aria-label="Queue">
      <header>
        <h2>Queue</h2>
        {(manual.length > 0 || upcoming.length > 0) && (
          <button className="text" onClick={clearQueue}>
            Clear
          </button>
        )}
        <button className="icon" aria-label="Close queue" onClick={() => useUi.setState({ queueOpen: false })}>
          <X />
        </button>
      </header>
      <div className="scroll">
        {current && (
          <>
            <h3>Playing</h3>
            <div className="item current">
              <Cover artwork={current.track.artwork} name={current.track.title} shape="plain" />
              <span>
                <b>{current.track.title}</b>
                <small>{current.track.artist}</small>
              </span>
            </div>
          </>
        )}
        {manual.length > 0 && (
          <>
            <h3>You added</h3>
            <Entries part="manual" entries={manual} />
          </>
        )}
        {upcoming.length > 0 && (
          <>
            <h3>Next from {listName}</h3>
            <Entries part="upcoming" entries={upcoming} />
            {upcoming.length > SHOWN && <p className="note">And {upcoming.length - SHOWN} more</p>}
          </>
        )}
        {!manual.length && !upcoming.length && <p className="note">Nothing is queued. Add songs from their menu.</p>}
      </div>
    </aside>
  )
}
