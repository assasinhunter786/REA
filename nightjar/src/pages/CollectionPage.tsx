import { ExternalLink, Heart, Download, ListEnd, ListPlus } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Cover } from '../components/Cover'
import { ListHeader, PlayActions } from '../components/ListPage'
import { loadCollection, Problem } from '../components/Shelf'
import { TrackList, TrackListGhost } from '../components/TrackList'
import { count, shortDate, totalTime } from '../lib/format'
import { artistPath, sourceName, sourceUrl } from '../lib/links'
import { useAsync } from '../lib/useAsync'
import { useLibrary } from '../store/library'
import { download } from '../store/downloads'
import { addToQueue } from '../store/player'
import { toast, useUi } from '../store/ui'

export function CollectionPage() {
  const id = useParams().id!
  const { data: item, error, retry } = useAsync(`collection:${id}`, () => loadCollection(id))
  const saved = useLibrary((s) => s.saved.some((c) => c.id === id))
  if (error) return <div className="page"><Problem what="this album" retry={retry} /></div>
  if (!item) return <div className="page"><div className="lead ghost" /><TrackListGhost /></div>

  const { tracks } = item
  const facts = [
    count(tracks.length, 'song'),
    totalTime(tracks.reduce((sum, t) => sum + t.duration, 0)),
    shortDate(item.releasedAt),
    item.license,
  ]
  return (
    <div className="page">
      <ListHeader
        cover={<Cover artwork={item.artwork} name={item.title} size="large" />}
        kind={item.kind === 'album' ? 'Album' : 'Playlist'}
        title={item.title}
        about={
          <>
            <p>
              {item.byId ? <Link to={artistPath(item.byId)}>{item.by}</Link> : <b>{item.by}</b>}
              {', '}
              {facts.filter(Boolean).join(', ')}
            </p>
            {item.description && <p className="description">{item.description}</p>}
          </>
        }
      >
        <PlayActions tracks={tracks} name={item.title} />
        <button
          className={`icon like${saved ? ' on' : ''}`}
          aria-pressed={saved}
          aria-label="Save to your library"
          title="Save to your library"
          onClick={() => toast(useLibrary.getState().toggleSaved(item) ? 'Saved to your library' : 'Removed from your library')}
        >
          <Heart fill={saved ? 'currentColor' : 'none'} />
        </button>
        {tracks.length > 0 && (
          <>
            <button className="icon" aria-label="Add all to queue" title="Add all to queue" onClick={() => addToQueue(tracks)}>
              <ListEnd />
            </button>
            <button className="icon" aria-label="Download all" title="Download all" onClick={() => download(tracks)}>
              <Download />
            </button>
            <button className="icon" aria-label="Add all to a playlist" title="Add all to a playlist" onClick={() => useUi.setState({ picking: tracks })}>
              <ListPlus />
            </button>
          </>
        )}
        <a className="icon" href={sourceUrl(item)} target="_blank" rel="noopener" aria-label={`Open on ${sourceName(id)}`} title={`Open on ${sourceName(id)}`}>
          <ExternalLink />
        </a>
      </ListHeader>
      <TrackList tracks={tracks} from={item.title} />
      {!tracks.length && <p className="note">Nothing in this one can be streamed for free.</p>}
    </div>
  )
}
