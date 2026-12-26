import { CirclePlay, ExternalLink } from 'lucide-react'
import { youtubeSearchUrl } from '../lib/links'
import { getYoutubeKey } from '../lib/youtube'
import { pause } from '../store/player'
import { useUi } from '../store/ui'

/** Opens a song's video beside the page when the listener has set up YouTube, or on YouTube when not. */
export function WatchButton({ title, artist }: { title: string; artist: string }) {
  const query = `${title} ${artist}`
  if (!getYoutubeKey())
    return (
      <a className="button small" href={youtubeSearchUrl(query)} target="_blank" rel="noopener" aria-label={`Find ${title} on YouTube`}>
        YouTube <ExternalLink />
      </a>
    )
  return (
    <button
      className="button small"
      aria-label={`Watch ${title}`}
      onClick={() => {
        pause()
        useUi.setState({ video: query, queueOpen: false })
      }}
    >
      <CirclePlay /> Watch
    </button>
  )
}
