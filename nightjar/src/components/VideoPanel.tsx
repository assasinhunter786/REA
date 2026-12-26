import { X } from 'lucide-react'
import { useState } from 'react'
import { embedUrl, searchVideos } from '../lib/youtube'
import { useAsync } from '../lib/useAsync'
import { useUi } from '../store/ui'

/** YouTube's own player, always in view while it plays, with YouTube's results in their own order. */
export function VideoPanel({ query }: { query: string }) {
  const { data, error, loading } = useAsync(`youtube:${query}`, () => searchVideos(query))
  const [picked, pick] = useState<string>()
  const playing = data?.find((v) => v.id === picked) ?? data?.[0]
  return (
    <aside className="queue video" aria-label="YouTube video">
      <header>
        <h2>YouTube</h2>
        <button className="icon" aria-label="Close video" onClick={() => useUi.setState({ video: null })}>
          <X />
        </button>
      </header>
      {playing && (
        <iframe
          src={embedUrl(playing.id)}
          title={playing.title}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
      <div className="scroll">
        {loading && <p className="note">Looking on YouTube…</p>}
        {error && <p className="note" role="alert">{error.message}</p>}
        {data && !data.length && <p className="note">YouTube has no video for this song that can play here.</p>}
        {data && data.length > 0 && <h3>Results from YouTube</h3>}
        {data?.map((v) => (
          <button key={v.id} className={`item${v === playing ? ' current' : ''}`} onClick={() => pick(v.id)}>
            <img src={v.thumbnail} alt="" />
            <span>
              <b>{v.title}</b>
              <small>{v.channel}</small>
            </span>
          </button>
        ))}
      </div>
    </aside>
  )
}
