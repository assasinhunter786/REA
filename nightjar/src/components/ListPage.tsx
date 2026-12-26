import { Shuffle } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Track } from '../lib/types'
import { playTracks, toggle, usePlayer } from '../store/player'
import { PlayButton } from './Shelf'

interface HeaderProps {
  cover: ReactNode
  kind: string
  title: ReactNode
  about?: ReactNode
  children?: ReactNode
}

export function ListHeader({ cover, kind, title, about, children }: HeaderProps) {
  return (
    <header className="list-header">
      {cover}
      <div>
        <p className="kind">{kind}</p>
        <h1>{title}</h1>
        {about && <div className="about">{about}</div>}
        <div className="actions">{children}</div>
      </div>
    </header>
  )
}

export function PlayActions({ tracks, name }: { tracks: Track[]; name: string }) {
  const active = usePlayer((s) => s.listName === name && s.current !== null)
  const playing = usePlayer((s) => s.playing) && active
  if (!tracks.length) return null
  return (
    <>
      <PlayButton playing={playing} label={`Play ${name}`} onClick={() => (active ? toggle() : playTracks(tracks, name))} />
      <button
        className="button"
        onClick={() => {
          usePlayer.setState({ shuffle: true })
          playTracks(tracks, name)
        }}
      >
        <Shuffle /> Shuffle
      </button>
    </>
  )
}
