import { useRef } from 'react'
import { count } from '../lib/format'
import { saveFile } from '../lib/saveFile'
import { exportLibrary, parseBackup, useLibrary } from '../store/library'
import { usePlayer } from '../store/player'
import { toast } from '../store/ui'
import { SHORTCUTS } from '../useShortcuts'
import { Dialog } from './Dialog'
import { ThemePicker } from './ThemePicker'
import { YoutubeSetup } from './YoutubeSetup'

async function saveBackup() {
  try {
    const backup = new Blob([exportLibrary()], { type: 'application/json' })
    await saveFile(`nightjar-library-${new Date().toISOString().slice(0, 10)}.json`, backup)
  } catch {
    toast("Couldn't save the backup. Check that your device has free space.")
  }
}

async function restoreBackup(file: File) {
  try {
    const backup = parseBackup(await file.text())
    useLibrary.getState().merge(backup)
    toast(`Backup added: ${count(backup.liked.length, 'liked song')}, ${count(backup.playlists.length, 'playlist')}`)
  } catch (error) {
    toast((error as Error).message)
  }
}

export function SettingsDialog({ onClose }: { onClose(): void }) {
  const autoplay = usePlayer((s) => s.autoplay)
  const file = useRef<HTMLInputElement>(null)
  return (
    <Dialog title="Settings" onClose={onClose}>
      <h3>Theme</h3>
      <ThemePicker />
      <label className="setting">
        <span>
          Keep playing similar songs
          <small>When your queue runs out</small>
        </span>
        <input type="checkbox" checked={autoplay} onChange={(e) => usePlayer.setState({ autoplay: e.target.checked })} />
      </label>
      <div className="setting">
        <span>
          Library backup
          <small>Your library is stored only on this device. Downloads aren't in the backup.</small>
        </span>
        <span className="buttons">
          <button className="button" onClick={() => void saveBackup()}>
            Save a copy
          </button>
          <button className="button" onClick={() => file.current?.click()}>
            Restore
          </button>
        </span>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const chosen = e.target.files?.[0]
            if (chosen) void restoreBackup(chosen)
            e.target.value = ''
          }}
        />
      </div>
      <YoutubeSetup />
      <h3>Keyboard shortcuts</h3>
      <dl className="shortcuts">
        {SHORTCUTS.map(([keys, action]) => (
          <div key={keys}>
            <dt>{action}</dt>
            <dd>
              <kbd>{keys}</kbd>
            </dd>
          </div>
        ))}
      </dl>
      <h3>Where the music comes from</h3>
      <p>
        Songs stream from <a href="https://audius.co" target="_blank" rel="noopener">Audius</a>, where artists publish
        their own music, and from Creative Commons releases at the{' '}
        <a href="https://archive.org/details/netlabels" target="_blank" rel="noopener">Internet Archive</a>. Each song's
        menu links to its page there.
      </p>
    </Dialog>
  )
}
