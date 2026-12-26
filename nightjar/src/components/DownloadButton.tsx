import { CircleCheck, Download } from 'lucide-react'
import { mayDownload } from '../lib/rights'
import type { Track } from '../lib/types'
import { download, removeDownload, useActiveDownloads, useDownloads } from '../store/downloads'
import { toast } from '../store/ui'

export function askToRemove(track: Track) {
  void removeDownload(track)
  toast('Download removed', { label: 'Undo', run: () => download([track]) })
}

/** Downloads a song, shows how far it is, or removes it. Empty for songs that can only be streamed. */
export function DownloadButton({ track }: { track: Track }) {
  const progress = useActiveDownloads((s) => s[track.id])
  const saved = useDownloads((s) => s.tracks.some((t) => t.id === track.id))
  if (saved)
    return (
      <button className="icon on" aria-label={`Remove download of ${track.title}`} title="Downloaded. Press to remove." onClick={() => askToRemove(track)}>
        <CircleCheck />
      </button>
    )
  if (progress !== undefined)
    return (
      <span className="icon" role="progressbar" aria-label={`Downloading ${track.title}`} aria-valuenow={Math.round(progress * 100)}>
        <span className="ring" style={{ '--done': `${progress * 100}%` } as React.CSSProperties} />
      </span>
    )
  if (!mayDownload(track)) return <span />
  return (
    <button className="icon" aria-label={`Download ${track.title}`} title="Download" onClick={() => download([track])}>
      <Download />
    </button>
  )
}
