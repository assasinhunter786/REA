import { ChevronLeft, ChevronRight, Palette, Search, Settings, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Dialog } from './Dialog'
import { SettingsDialog } from './SettingsDialog'
import { ThemePicker } from './ThemePicker'

export function TopBar() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const onSearch = pathname === '/search'
  const query = onSearch ? (params.get('q') ?? '') : ''
  const [text, setText] = useState(query)
  const [settings, setSettings] = useState(false)
  const [themes, setThemes] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  // Follow the address, except while the listener is typing.
  useEffect(() => {
    if (document.activeElement !== input.current || !onSearch) setText(query)
  }, [query, onSearch])

  const go = (value: string) => {
    clearTimeout(timer.current)
    const q = value.trim()
    if (q !== query || !onSearch) navigate(q ? `/search?q=${encodeURIComponent(q)}` : '/search', { replace: onSearch })
  }
  const type = (value: string) => {
    setText(value)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => go(value), 350)
  }

  return (
    <header className="topbar">
      <div className="arrows">
        <button className="icon" aria-label="Back" onClick={() => navigate(-1)}>
          <ChevronLeft />
        </button>
        <button className="icon" aria-label="Forward" onClick={() => navigate(1)}>
          <ChevronRight />
        </button>
      </div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          go(text)
          input.current?.blur()
        }}
      >
        <Search aria-hidden="true" />
        <input
          ref={input}
          id="search"
          value={text}
          onChange={(e) => type(e.target.value)}
          placeholder="Search songs, artists and albums"
          aria-label="Search songs, artists and albums"
          autoComplete="off"
          enterKeyHint="search"
        />
        {text && (
          <button
            type="button"
            className="icon"
            aria-label="Clear search"
            onClick={() => {
              setText('')
              go('')
              input.current?.focus()
            }}
          >
            <X />
          </button>
        )}
      </form>
      <button className="icon" aria-label="Themes" title="Themes" onClick={() => setThemes(true)}>
        <Palette />
      </button>
      <button className="icon" aria-label="Settings" title="Settings" onClick={() => setSettings(true)}>
        <Settings />
      </button>
      {themes && (
        <Dialog title="Themes" onClose={() => setThemes(false)}>
          <ThemePicker />
        </Dialog>
      )}
      {settings && <SettingsDialog onClose={() => setSettings(false)} />}
    </header>
  )
}
