import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { count } from '../lib/format'
import { streamUrl } from '../lib/links'
import * as db from '../lib/offlineDb'
import { mayDownload } from '../lib/rights'
import type { Track } from '../lib/types'
import { toast } from './ui'

export interface Downloaded extends Track {
  bytes: number
}

export const useDownloads = create<{ tracks: Downloaded[] }>()(
  persist(() => ({ tracks: [] as Downloaded[] }), { name: 'nightjar-downloads', version: 1 }),
)

/** Songs being fetched or waiting, with how much of each has arrived, from 0 to 1. */
export const useActiveDownloads = create<Record<string, number>>()(() => ({}))

/** Object addresses of saved covers, by the cover's own address. */
const covers = new Map<string, string>()
export const offlineCover = (address?: string) => (address ? covers.get(address) : undefined)

export const isDownloaded = (id: string) => useDownloads.getState().tracks.some((t) => t.id === id)
export const openDownload = (id: string) => db.read('audio', id)

const waiting: Track[] = []
let working = false

const finish = (id: string) =>
  useActiveDownloads.setState(({ [id]: _done, ...rest }) => rest, true)

async function fetchAudio(track: Track): Promise<Blob> {
  const response = await fetch(streamUrl(track))
  if (!response.ok || !response.body) throw new Error(`The service answered ${response.status}`)
  const total = Number(response.headers.get('content-length'))
  const parts: BlobPart[] = []
  const reader = response.body.getReader()
  let received = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    received += value.length
    if (total) useActiveDownloads.setState({ [track.id]: Math.min(1, received / total) })
  }
  // A dropped connection can end the stream early without an error.
  if (total && received < total) throw new Error('The download stopped early')
  return new Blob(parts, { type: response.headers.get('content-type') ?? 'audio/mpeg' })
}

async function saveCover(track: Track) {
  const address = track.artwork?.small
  if (!address || covers.has(address)) return
  // Some cover hosts don't allow this. The song still works, with a coloured tile for its cover.
  const response = await fetch(address)
  if (!response.ok) return
  const blob = await response.blob()
  await db.put('covers', address, blob)
  covers.set(address, URL.createObjectURL(blob))
}

async function work() {
  if (working) return
  working = true
  let saved = 0
  let failed = 0
  for (let track = waiting.shift(); track; track = waiting.shift()) {
    const { id } = track
    try {
      const audio = await fetchAudio(track)
      await db.put('audio', id, audio)
      await saveCover(track).catch(() => {})
      const item = { ...track, bytes: audio.size }
      useDownloads.setState((s) => ({ tracks: [item, ...s.tracks.filter((t) => t.id !== id)] }))
      saved++
    } catch (error) {
      failed++
      if ((error as DOMException).name === 'QuotaExceededError') {
        waiting.splice(0).forEach((t) => finish(t.id))
        finish(id)
        toast("There's no space left for downloads. Remove some and try again.")
        working = false
        return
      }
    }
    finish(id)
  }
  working = false
  if (failed) toast(`${count(failed, 'song')} couldn't be downloaded. Check your connection and try again.`)
  else if (saved) toast(saved === 1 ? 'Downloaded. It plays without internet now.' : `Downloaded ${saved} songs`)
}

export function download(tracks: Track[]) {
  const active = useActiveDownloads.getState()
  const allowed = tracks.filter(mayDownload)
  const wanted = allowed.filter((t) => !isDownloaded(t.id) && !(t.id in active))
  if (!allowed.length) return toast("The artists haven't allowed downloads for these songs.")
  if (!wanted.length) return toast('Already downloaded')
  const held = tracks.length - allowed.length
  if (tracks.length > 1)
    toast(`Downloading ${count(wanted.length, 'song')}${held ? `. ${held} can only be streamed.` : ''}`)
  useActiveDownloads.setState(Object.fromEntries(wanted.map((t) => [t.id, 0])))
  waiting.push(...wanted)
  // Asks the browser not to clear the songs when the device runs low on space.
  void navigator.storage?.persist?.()
  void work()
}

export async function removeDownload(track: Track) {
  useDownloads.setState((s) => ({ tracks: s.tracks.filter((t) => t.id !== track.id) }))
  await db.remove('audio', track.id).catch(() => {})
  const address = track.artwork?.small
  if (address && !useDownloads.getState().tracks.some((t) => t.artwork?.small === address)) {
    await db.remove('covers', address).catch(() => {})
  }
}

export async function saveAsFile(track: Track) {
  const blob = await openDownload(track.id).catch(() => undefined)
  if (!blob) return toast('Download this song first.')
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = `${track.artist} - ${track.title}.mp3`.replace(/[\\/:*?"<>|]+/g, '_')
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
}

/** Makes saved covers available. Called once, when the app starts. */
export async function loadOfflineCovers() {
  for (const { artwork } of useDownloads.getState().tracks) {
    if (!artwork || covers.has(artwork.small)) continue
    const blob = await db.read('covers', artwork.small).catch(() => undefined)
    if (blob) covers.set(artwork.small, URL.createObjectURL(blob))
  }
}
