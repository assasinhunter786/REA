import { FileUp } from 'lucide-react'
import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { count } from '../lib/format'
import { readImport, readText, type ImportedList } from '../lib/spotifyImport'
import { importLists } from '../store/importer'
import { useUi } from '../store/ui'
import { Dialog } from './Dialog'

const close = () => useUi.setState({ importing: false })

export function ImportDialog() {
  const open = useUi((s) => s.importing)
  return open ? <Import /> : null
}

function Import() {
  const navigate = useNavigate()
  const input = useRef<HTMLInputElement>(null)
  const [lists, setLists] = useState<ImportedList[] | null>(null)
  const [skipped, setSkipped] = useState<Set<number>>(new Set())
  const [problem, setProblem] = useState('')
  const [pasted, setPasted] = useState('')

  const read = async (files: File[]) => {
    setProblem('')
    try {
      setLists(await readImport(files))
    } catch (error) {
      setProblem((error as Error).message)
    }
  }

  if (lists) {
    const chosen = lists.filter((_, i) => !skipped.has(i))
    const flip = (i: number) =>
      setSkipped((s) => {
        const next = new Set(s)
        if (!next.delete(i)) next.add(i)
        return next
      })
    return (
      <Dialog title="Choose what to bring in" onClose={close}>
        <div className="choices">
          {lists.map((l, i) => (
            <label key={i} className="setting">
              <span>
                {l.name}
                <small>{count(l.songs.length, 'song')}</small>
              </span>
              <input type="checkbox" checked={!skipped.has(i)} onChange={() => flip(i)} />
            </label>
          ))}
        </div>
        <p>
          Nightjar then looks for each song on its free sources. Most major-label songs aren't there. Those stay listed
          with links to Spotify and YouTube.
        </p>
        <button
          className="button primary"
          disabled={!chosen.length}
          onClick={() => {
            close()
            navigate(`/playlist/${importLists(chosen)}`)
          }}
        >
          Bring in {count(chosen.length, 'list')}
        </button>
      </Dialog>
    )
  }

  return (
    <Dialog title="Bring in your Spotify library" onClose={close}>
      <ol className="steps">
        <li>
          Open Spotify's{' '}
          <a href="https://www.spotify.com/account/privacy/" target="_blank" rel="noopener">
            privacy page
          </a>{' '}
          and ask for your account data.
        </li>
        <li>Spotify emails you when the file is ready to download. This can take a few days.</li>
        <li>Choose the zip file here. It is read on your device and isn't uploaded anywhere.</li>
      </ol>
      <button className="button primary" onClick={() => input.current?.click()}>
        <FileUp /> Choose file
      </button>
      <input
        ref={input}
        type="file"
        accept=".zip,.json,.txt"
        multiple
        hidden
        aria-label="Spotify data file"
        onChange={(e) => {
          void read([...(e.target.files ?? [])])
          e.target.value = ''
        }}
      />
      {problem && <p className="warning" role="alert">{problem}</p>}
      <h3>Don't want to wait?</h3>
      <form
        className="paste"
        onSubmit={(e) => {
          e.preventDefault()
          const found = readText(pasted)
          if (found.length) setLists(found)
          else setProblem('Write one song on each line, like this: Artist - Song title')
        }}
      >
        <textarea
          rows={4}
          value={pasted}
          onChange={(e) => setPasted(e.target.value)}
          aria-label="Songs, one on each line"
          placeholder="Paste songs here, one on each line: Artist - Song title"
        />
        <button className="button" disabled={!pasted.trim()}>
          Use this list
        </button>
      </form>
    </Dialog>
  )
}
