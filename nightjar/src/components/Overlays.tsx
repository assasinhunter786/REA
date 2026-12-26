import { Plus } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { count } from '../lib/format'
import { useLibrary } from '../store/library'
import { toast, useUi } from '../store/ui'
import { PlaylistCover } from './Cover'
import { Dialog } from './Dialog'

const closeMenu = () => useUi.setState({ menu: null })

export function MenuLayer() {
  const menu = useUi((s) => s.menu)
  const ref = useRef<HTMLDivElement>(null)
  const [place, setPlace] = useState({ left: 0, top: 0 })

  useLayoutEffect(() => {
    if (!menu || !ref.current) return
    const { offsetWidth: w, offsetHeight: h } = ref.current
    const edge = 8
    setPlace({
      left: Math.max(edge, Math.min(menu.x, innerWidth - w - edge)),
      top: Math.max(edge, Math.min(menu.y, innerHeight - h - edge)),
    })
    const opener = document.activeElement as HTMLElement | null
    ref.current.querySelector('button')?.focus({ preventScroll: true })
    return () => opener?.focus({ preventScroll: true })
  }, [menu])

  if (!menu) return null
  const onKeyDown = (event: React.KeyboardEvent) => {
    const items = [...ref.current!.querySelectorAll('button')]
    const at = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'Escape' || event.key === 'Tab') closeMenu()
    else if (event.key === 'ArrowDown') items[(at + 1) % items.length].focus()
    else if (event.key === 'ArrowUp') items[(at - 1 + items.length) % items.length].focus()
    else return
    event.preventDefault()
  }
  return (
    <div
      className="menu-layer"
      onClick={closeMenu}
      onContextMenu={(e) => {
        e.preventDefault()
        closeMenu()
      }}
    >
      <div ref={ref} className="menu" role="menu" style={place} onKeyDown={onKeyDown}>
        {menu.items.map((item) => (
          <button
            key={item.label}
            role="menuitem"
            onClick={(e) => {
              e.stopPropagation()
              closeMenu()
              item.onSelect()
            }}
          >
            {item.icon}
            {item.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function PlaylistPicker() {
  const tracks = useUi((s) => s.picking)
  const playlists = useLibrary((s) => s.playlists)
  const [name, setName] = useState('')
  if (!tracks) return null
  const close = () => {
    setName('')
    useUi.setState({ picking: null })
  }
  const add = (id: string, title: string) => {
    const added = useLibrary.getState().addToPlaylist(id, tracks)
    toast(added ? `Added ${count(added, 'song')} to ${title}` : `Already in ${title}`)
    close()
  }
  return (
    <Dialog title="Add to playlist" onClose={close}>
      <form
        className="new-playlist"
        onSubmit={(e) => {
          e.preventDefault()
          const title = name.trim() || tracks[0].title
          useLibrary.getState().createPlaylist(title, tracks)
          toast(`Added to ${title}`)
          close()
        }}
      >
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="New playlist name" aria-label="New playlist name" />
        <button className="button primary">
          <Plus /> Create
        </button>
      </form>
      <div className="pick">
        {playlists.map((p) => (
          <button key={p.id} className="item" onClick={() => add(p.id, p.name)}>
            <PlaylistCover name={p.name} tracks={p.tracks} />
            <span>
              <b>{p.name}</b>
              <small>{count(p.tracks.length, 'song')}</small>
            </span>
          </button>
        ))}
      </div>
    </Dialog>
  )
}

export function ToastLayer() {
  const current = useUi((s) => s.toast)
  useEffect(() => {
    if (!current) return
    const timer = setTimeout(() => useUi.setState({ toast: null }), current.action ? 6000 : 3500)
    return () => clearTimeout(timer)
  }, [current])
  return (
    <div className="toast-layer" role="status">
      {current && (
        <div className="toast" key={current.id}>
          {current.text}
          {current.action && (
            <button
              onClick={() => {
                current.action!.run()
                useUi.setState({ toast: null })
              }}
            >
              {current.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
