import { ArrowDown, ArrowUp, Download, FileDown, ExternalLink, Heart, ListEnd, ListPlus, ListStart, Radio, Trash2, User } from 'lucide-react'
import type { MouseEvent } from 'react'
import { artistPath, sourceName, sourceUrl } from '../lib/links'
import { mayDownload } from '../lib/rights'
import type { Track } from '../lib/types'
import { download, isDownloaded, saveAsFile } from '../store/downloads'
import { useLibrary } from '../store/library'
import { addToQueue, playNext, startRadio } from '../store/player'
import { toast, useUi, type MenuItem } from '../store/ui'
import { askToRemove } from './DownloadButton'

export interface ListActions {
  onRemove?(): void
  onMoveUp?(): void
  onMoveDown?(): void
}

export function toggleLike(track: Track) {
  const liked = useLibrary.getState().toggleLike(track)
  toast(liked ? 'Added to Liked songs' : 'Removed from Liked songs', {
    label: 'Undo',
    run: () => useLibrary.getState().toggleLike(track),
  })
}

export function openMenu(event: MouseEvent, items: MenuItem[]) {
  event.preventDefault()
  event.stopPropagation()
  // Opening from the keyboard gives no pointer position, so use the button's own.
  const box = event.currentTarget.getBoundingClientRect()
  const pointed = event.clientX || event.clientY
  useUi.setState({ menu: { x: pointed ? event.clientX : box.left, y: pointed ? event.clientY : box.bottom, items } })
}

export function openTrackMenu(event: MouseEvent, track: Track, list: ListActions = {}) {
  const liked = useLibrary.getState().liked.some((t) => t.id === track.id)
  const saved = isDownloaded(track.id)
  const items: (MenuItem | false | undefined)[] = [
    { label: 'Play next', icon: <ListStart />, onSelect: () => playNext([track]) },
    { label: 'Add to queue', icon: <ListEnd />, onSelect: () => addToQueue([track]) },
    { label: 'Add to playlist', icon: <ListPlus />, onSelect: () => useUi.setState({ picking: [track] }) },
    { label: liked ? 'Remove from Liked songs' : 'Like', icon: <Heart />, onSelect: () => toggleLike(track) },
    !saved && mayDownload(track) && { label: 'Download', icon: <Download />, onSelect: () => download([track]) },
    saved && { label: 'Save as a file', icon: <FileDown />, onSelect: () => void saveAsFile(track) },
    saved && { label: 'Remove download', icon: <Trash2 />, onSelect: () => askToRemove(track) },
    { label: 'Play similar songs', icon: <Radio />, onSelect: () => void startRadio(track) },
    !!track.artistId && {
      label: 'Go to artist',
      icon: <User />,
      onSelect: () => (location.hash = artistPath(track.artistId!)),
    },
    list.onMoveUp && { label: 'Move up', icon: <ArrowUp />, onSelect: list.onMoveUp },
    list.onMoveDown && { label: 'Move down', icon: <ArrowDown />, onSelect: list.onMoveDown },
    list.onRemove && { label: 'Remove from this playlist', icon: <Trash2 />, onSelect: list.onRemove },
    {
      label: `Open on ${sourceName(track.id)}`,
      icon: <ExternalLink />,
      onSelect: () => window.open(sourceUrl(track), '_blank', 'noopener'),
    },
  ]
  openMenu(event, items.filter((item): item is MenuItem => Boolean(item)))
}
