import { useEffect, useState } from 'react'
import type { Artwork, Track } from '../lib/types'
import { offlineCover } from '../store/downloads'

interface Props {
  artwork?: Artwork
  name: string
  size?: 'small' | 'large'
  shape?: 'wing' | 'petal' | 'plain'
}

function hueOf(text: string) {
  let hash = 0
  for (const char of text) hash = (hash * 31 + char.codePointAt(0)!) >>> 0
  return hash % 360
}

/** Artwork that falls back to mirror hosts, then to a downloaded copy, then to a coloured tile with the first letter. */
export function Cover({ artwork, name, size = 'small', shape = 'wing' }: Props) {
  const [failed, setFailed] = useState(0)
  const main = artwork?.[size]
  useEffect(() => setFailed(0), [main])
  const hosts = artwork ? [artwork, ...(artwork.mirrors ?? [])].map((a) => a[size]) : []
  const src = [...hosts, offlineCover(artwork?.small)][failed]

  return (
    <span className={`cover ${shape}`} style={{ '--hue': hueOf(name) } as React.CSSProperties}>
      {src ? (
        <img src={src} alt="" loading="lazy" draggable={false} onError={() => setFailed((n) => n + 1)} />
      ) : (
        <span aria-hidden="true">{[...name.trim()][0]?.toUpperCase() ?? '♪'}</span>
      )}
    </span>
  )
}

/** A playlist's cover: the artwork of its first four songs. */
export function PlaylistCover({ name, tracks }: { name: string; tracks: Track[] }) {
  if (tracks.length < 4) return <Cover name={name} artwork={tracks[0]?.artwork} size="small" />
  return (
    <span className="cover wing mosaic">
      {tracks.slice(0, 4).map((t) => (
        <Cover key={t.id} name={t.title} artwork={t.artwork} shape="plain" />
      ))}
    </span>
  )
}
