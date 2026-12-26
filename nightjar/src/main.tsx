import '@fontsource-variable/bricolage-grotesque'
import '@fontsource-variable/instrument-sans'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { App } from './App'
import { loadOfflineCovers } from './store/downloads'
import { connectPlayer } from './store/player'
import './styles.css'
import { applyTheme } from './theme'

applyTheme()
connectPlayer()
void loadOfflineCovers()

// The packaged apps hold their own files, so only the website needs this.
if (import.meta.env.PROD && location.protocol === 'https:' && location.hostname !== 'localhost') {
  void navigator.serviceWorker?.register('./sw.js')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
