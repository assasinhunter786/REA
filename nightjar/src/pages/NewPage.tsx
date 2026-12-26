import { useSearchParams } from 'react-router-dom'
import { PlayActions } from '../components/ListPage'
import { Problem } from '../components/Shelf'
import { TrackList, TrackListGhost } from '../components/TrackList'
import * as audius from '../lib/audius'
import { GENRES } from '../lib/genres'
import { useAsync } from '../lib/useAsync'

const FILTERS = GENRES.filter((g) => g.genre).slice(0, 10)

export function NewPage() {
  const [params, setParams] = useSearchParams()
  const show = params.get('show') ?? 'rising'
  const genre = FILTERS.find((g) => g.slug === show)
  const title = show === 'rising' ? 'New and rising' : genre ? `New ${genre.label} songs` : 'Just released'
  const state = useAsync(show === 'rising' ? 'rising' : `latest:${genre?.genre ?? ''}`, () =>
    show === 'rising' ? audius.risingNew() : audius.latest(genre?.genre),
  )
  const choices = [
    { slug: 'rising', label: 'Rising' },
    { slug: 'latest', label: 'Latest' },
    ...FILTERS,
  ]
  return (
    <div className="page">
      <h1>{title}</h1>
      <p className="lede">
        {show === 'rising'
          ? 'Songs from the last 30 days that people are already playing.'
          : 'The newest uploads first, straight from the artists.'}
      </p>
      <div className="chips" role="group" aria-label="Show">
        {choices.map((c) => (
          <button key={c.slug} aria-pressed={c.slug === show} onClick={() => setParams({ show: c.slug }, { replace: true })}>
            {c.label}
          </button>
        ))}
      </div>
      {state.error && <Problem what="new songs" retry={state.retry} />}
      {state.loading && <TrackListGhost />}
      {state.data && (
        <>
          <div className="actions">
            <PlayActions tracks={state.data} name={title} />
          </div>
          <TrackList tracks={state.data} from={title} showDate />
          {!state.data.length && <p className="note">No new songs here right now. Try another genre.</p>}
        </>
      )}
    </div>
  )
}
