import { Download } from 'lucide-react'
import { ListHeader, PlayActions } from '../components/ListPage'
import { CollectionCard, Problem, Shelf } from '../components/Shelf'
import { TrackList, TrackListGhost } from '../components/TrackList'
import * as archive from '../lib/archive'
import * as audius from '../lib/audius'
import { count } from '../lib/format'
import { useAsync } from '../lib/useAsync'
import { useDownloads } from '../store/downloads'

const size = (bytes: number) => (bytes >= 1e9 ? `${(bytes / 1e9).toFixed(1)} GB` : `${Math.max(1, Math.round(bytes / 1e6))} MB`)

export function DownloadsPage() {
  const tracks = useDownloads((s) => s.tracks)
  const offered = useAsync('downloadable', audius.downloadable)
  const albums = useAsync('labels', () => archive.popularAlbums())
  return (
    <div className="page">
      <ListHeader
        cover={<span className="cover wing saved"><Download /></span>}
        kind="Your library"
        title="Downloads"
        about={<p>{tracks.length ? `${count(tracks.length, 'song')}, ${size(tracks.reduce((sum, t) => sum + t.bytes, 0))}` : 'Songs you download play without internet.'}</p>}
      >
        <PlayActions tracks={tracks} name="Downloads" />
      </ListHeader>
      <TrackList tracks={tracks} from="Downloads" />
      <Shelf title="Albums you can download" state={albums}>
        {(items) => items.map((c) => <CollectionCard key={c.id} item={c} />)}
      </Shelf>
      <section className="shelf">
        <header><h2>Songs you can download</h2></header>
        <p className="note">Artists choose whether their songs can be downloaded. These ones can.</p>
        {offered.error && <Problem what="these songs" retry={offered.retry} />}
        {offered.loading && <TrackListGhost />}
        {offered.data && <TrackList tracks={offered.data} from="Songs you can download" />}
      </section>
    </div>
  )
}
