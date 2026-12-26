import { useState } from 'react'
import { getYoutubeKey, setYoutubeKey } from '../lib/youtube'
import { toast } from '../store/ui'

export function YoutubeSetup() {
  const [saved, setSaved] = useState(getYoutubeKey)
  const [key, setKey] = useState('')
  const save = (value: string) => {
    setYoutubeKey(value)
    setSaved(getYoutubeKey())
    setKey('')
    toast(value ? 'YouTube is set up' : 'YouTube key removed')
  }
  return (
    <>
      <h3>Watch videos inside Nightjar</h3>
      {saved ? (
        <div className="setting">
          <span>
            YouTube is on
            <small>Key ending in {saved.slice(-4)}</small>
          </span>
          <button className="button" onClick={() => save('')}>Remove key</button>
        </div>
      ) : (
        <>
          <p>
            For songs that aren't free to stream, Nightjar can show the YouTube video beside the page. This needs a free
            key from Google, good for 100 searches a day.{' '}
            <a href="https://developers.google.com/youtube/v3/getting-started" target="_blank" rel="noopener">How to get a key</a>
          </p>
          <form
            className="new-playlist"
            onSubmit={(e) => {
              e.preventDefault()
              if (key.trim()) save(key.trim())
            }}
          >
            <input type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="YouTube key" aria-label="YouTube key" />
            <button className="button">Save</button>
          </form>
        </>
      )}
      <p>
        The key stays in this browser. Videos are covered by{' '}
        <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube's terms</a> and{' '}
        <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google's privacy policy</a>, which you
        accept by using them here.
      </p>
    </>
  )
}
