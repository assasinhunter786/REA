import { useEffect, useRef } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { ExpandedPlayer } from './components/ExpandedPlayer'
import { ImportDialog } from './components/ImportDialog'
import { MenuLayer, PlaylistPicker, ToastLayer } from './components/Overlays'
import { PlayerBar } from './components/PlayerBar'
import { QueuePanel } from './components/QueuePanel'
import { MobileNav, Sidebar } from './components/Sidebar'
import { TopBar } from './components/TopBar'
import { VideoPanel } from './components/VideoPanel'
import { ArtistPage } from './pages/ArtistPage'
import { CollectionPage } from './pages/CollectionPage'
import { DownloadsPage } from './pages/DownloadsPage'
import { GenrePage } from './pages/GenrePage'
import { HomePage } from './pages/HomePage'
import { HistoryPage, LibraryPage, LikedPage } from './pages/LibraryPages'
import { NewPage } from './pages/NewPage'
import { PlaylistPage } from './pages/PlaylistPage'
import { SearchPage } from './pages/SearchPage'
import { usePlayer } from './store/player'
import { useUi } from './store/ui'
import { useBackButton } from './useBackButton'
import { useShortcuts } from './useShortcuts'

export function App() {
  const { pathname } = useLocation()
  const main = useRef<HTMLElement>(null)
  const queueOpen = useUi((s) => s.queueOpen)
  const expanded = useUi((s) => s.expanded)
  const video = useUi((s) => s.video)
  const track = usePlayer((s) => s.current?.track)
  const playing = usePlayer((s) => s.playing)
  useShortcuts()
  useBackButton()

  useEffect(() => {
    main.current?.scrollTo(0, 0)
    useUi.setState({ menu: null, expanded: false })
  }, [pathname])

  useEffect(() => {
    document.title = track && playing ? `${track.title} by ${track.artist}` : 'Nightjar'
  }, [track, playing])

  return (
    <>
      <div className={`shell${queueOpen || video ? ' with-queue' : ''}`} inert={expanded}>
        <Sidebar />
        <div className="stage">
          <TopBar />
          <main ref={main} tabIndex={-1}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/new" element={<NewPage />} />
              <Route path="/search" element={<SearchPage />} />
              <Route path="/genre/:slug" element={<GenrePage />} />
              <Route path="/collection/:id" element={<CollectionPage />} />
              <Route path="/artist/:id" element={<ArtistPage />} />
              <Route path="/library" element={<LibraryPage />} />
              <Route path="/liked" element={<LikedPage />} />
              <Route path="/downloads" element={<DownloadsPage />} />
              <Route path="/history" element={<HistoryPage />} />
              <Route path="/playlist/:id" element={<PlaylistPage />} />
              <Route path="*" element={<HomePage />} />
            </Routes>
          </main>
        </div>
        {video ? <VideoPanel key={video} query={video} /> : queueOpen && <QueuePanel />}
        <PlayerBar />
        <MobileNav />
      </div>
      {expanded && track && <ExpandedPlayer />}
      <MenuLayer />
      <PlaylistPicker />
      <ImportDialog />
      <ToastLayer />
    </>
  )
}
