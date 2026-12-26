import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { searchTracks, trending } from '../lib/audius'
import { streamUrl } from '../lib/links'
import * as queue from '../lib/queue'
import { emptyQueue, type QueueState, type Repeat } from '../lib/queue'
import { onControl, showPlaying, showProgress, showSong } from '../lib/system'
import type { Track } from '../lib/types'
import { isDownloaded, openDownload } from './downloads'
import { useLibrary } from './library'
import { toast, useUi } from './ui'

interface Player extends QueueState {
  playing: boolean
  loading: boolean
  volume: number
  muted: boolean
  /** Keep playing similar songs when the queue runs out. */
  autoplay: boolean
  /** When the sleep timer stops playback, in epoch milliseconds. */
  sleepAt: number | null
}

export const usePlayer = create<Player>()(
  persist(
    (): Player => ({
      ...emptyQueue,
      playing: false,
      loading: false,
      volume: 0.8,
      muted: false,
      autoplay: true,
      sleepAt: null,
    }),
    {
      name: 'nightjar-player',
      version: 1,
      partialize: ({ playing: _p, loading: _l, sleepAt: _s, past, ...rest }) => ({ ...rest, past: past.slice(-50) }),
    },
  ),
)

/** Kept apart from the player store because it changes several times a second. */
export const useProgress = create<{ time: number; duration: number }>()(() => ({ time: 0, duration: 0 }))

const audio = new Audio()
audio.preload = 'auto'

const RESTART_AFTER = 3
const MAX_FAILURES = 3
const POSITION_KEY = 'nightjar-position'
let failures = 0
let remembered = ''
/** The object address of the downloaded song in use, to release when it is replaced. */
let localAddress = ''
let loads = 0
let sleepTimer: ReturnType<typeof setTimeout> | undefined

const { getState: get, setState: set } = usePlayer

function load(startAt = 0) {
  const { current } = get()
  const mine = ++loads
  remembered = ''
  if (localAddress) URL.revokeObjectURL(localAddress)
  localAddress = ''
  useProgress.setState({ time: startAt, duration: current?.track.duration ?? 0 })
  if (!current) {
    audio.removeAttribute('src')
    audio.load()
    return
  }
  showSong(current.track, false)
  const use = (address: string) => {
    audio.src = address
    if (startAt) audio.currentTime = startAt
  }
  if (!isDownloaded(current.track.id)) return use(streamUrl(current.track))

  audio.removeAttribute('src')
  audio.load()
  openDownload(current.track.id)
    .catch(() => undefined)
    .then((blob) => {
      // Another song may have been chosen while this one was being read.
      if (mine !== loads) return
      if (blob) localAddress = URL.createObjectURL(blob)
      use(localAddress || streamUrl(current.track))
      if (get().playing) start()
    })
}

function start() {
  if (!get().current) return
  set({ playing: true })
  // Music and a video must not play over each other.
  useUi.setState({ video: null })
  // A downloaded song is still being read. It starts as soon as it is ready.
  if (!audio.hasAttribute('src')) return
  audio.play().catch((error: DOMException) => {
    // AbortError only means that another song was chosen while this one was loading.
    // Failed downloads are handled by the audio element's own error event.
    if (error.name === 'NotAllowedError') set({ playing: false, loading: false })
  })
}

/** Applies a new queue, and starts its current song if that changed. */
function go(state: QueueState) {
  set(state)
  load()
  if (state.current) start()
  else audio.pause()
}

export function playTracks(tracks: Track[], listName: string, startIndex?: number) {
  failures = 0
  go(queue.playList(get(), tracks, listName, startIndex))
}

export function pause() {
  set({ playing: false })
  audio.pause()
}


export function toggle() {
  if (get().playing) pause()
  else {
    failures = 0
    if (audio.error) load(useProgress.getState().time)
    start()
  }
}

export async function skipNext() {
  const before = get()
  const after = queue.next(before)
  if (after.current || !before.current) return go(after)
  if (before.autoplay) {
    const more = await similar(before.current.track, [...before.past, before.current]).catch(() => [])
    // The listener may have picked something else while this was loading.
    if (get().current?.uid !== before.current.uid) return
    if (more.length) {
      const played = [...before.past, before.current]
      return go({ ...queue.playList({ ...get(), shuffle: false }, more, 'Similar songs', 0), shuffle: get().shuffle, past: played })
    }
  }
  audio.pause()
  audio.currentTime = 0
}

export function skipBack() {
  if (audio.currentTime > RESTART_AFTER || !get().past.length) audio.currentTime = 0
  else go(queue.previous(get()))
}

export function seek(time: number) {
  const { duration } = useProgress.getState()
  const target = Math.max(0, duration ? Math.min(time, duration - 0.5) : time)
  audio.currentTime = target
  useProgress.setState({ time: target })
  showProgress(target, duration)
}

export const jumpTo = (uid: string) => go(queue.jumpTo(get(), uid))

export function addToQueue(tracks: Track[]) {
  set(queue.addToQueue(get(), tracks))
  toast(tracks.length === 1 ? 'Added to queue' : `Added ${tracks.length} songs to queue`)
}

export function playNext(tracks: Track[]) {
  set(queue.playNext(get(), tracks))
  toast('Playing next')
}

export const removeFromQueue = (uid: string) => set(queue.removeEntry(get(), uid))
export const clearQueue = () => set({ manual: [], upcoming: [] })
export const moveInQueue = (part: 'manual' | 'upcoming', from: number, to: number) =>
  set((s) => ({ [part]: queue.move(s[part], from, to) }))
export const toggleShuffle = () => set((s) => queue.setShuffle(s, !s.shuffle))
export const cycleRepeat = () =>
  set((s) => ({ repeat: ({ off: 'all', all: 'one', one: 'off' } as Record<Repeat, Repeat>)[s.repeat] }))
export const setVolume = (volume: number) => set({ volume: Math.min(1, Math.max(0, volume)), muted: false })
export const toggleMute = () => set((s) => ({ muted: !s.muted }))

export function setSleepTimer(minutes: number | null) {
  clearTimeout(sleepTimer)
  set({ sleepAt: minutes ? Date.now() + minutes * 60_000 : null })
  if (!minutes) return toast('Sleep timer off')
  sleepTimer = setTimeout(() => {
    audio.pause()
    set({ sleepAt: null })
  }, minutes * 60_000)
  toast(`Music stops in ${minutes} minutes`)
}

async function similar(seed: Track, played: queue.Entry[]): Promise<Track[]> {
  const known = new Set(played.map((e) => e.track.id))
  let found = await trending({ genre: seed.genre, limit: 50 })
  if (found.length < 10 && seed.genre) found = found.concat(await searchTracks(seed.genre, 'popular'))
  const fresh = found.filter((t) => t.id !== seed.id && !known.has(t.id) && known.add(t.id))
  return queue.shuffled(fresh).slice(0, 25)
}

export async function startRadio(seed: Track) {
  try {
    playTracks([seed, ...(await similar(seed, []))], `${seed.title} radio`, 0)
  } catch {
    toast("Couldn't load similar songs. Check your connection and try again.")
  }
}

function savePosition() {
  const { current } = get()
  if (current) localStorage.setItem(POSITION_KEY, JSON.stringify({ uid: current.uid, time: audio.currentTime }))
}

function savedPosition(): number {
  try {
    const saved = JSON.parse(localStorage.getItem(POSITION_KEY) ?? '')
    return saved.uid === get().current?.uid && Number.isFinite(saved.time) ? saved.time : 0
  } catch {
    return 0
  }
}

/** Connects the audio element to the store. Called once, when the app starts. */
export function connectPlayer() {
  audio.addEventListener('playing', () => {
    failures = 0
    set({ playing: true, loading: false })
    showProgress(audio.currentTime, useProgress.getState().duration)
    // The cover waits until here, because Android can't show that a song is playing while it downloads one.
    if (get().current) showSong(get().current!.track, true)
  })
  audio.addEventListener('waiting', () => set({ loading: true }))
  audio.addEventListener('pause', () => {
    // A song that ends also fires "pause", just before the next one starts.
    if (!audio.ended) {
      showProgress(audio.currentTime, useProgress.getState().duration)
      set({ playing: false, loading: false })
    }
    savePosition()
  })
  audio.addEventListener('timeupdate', () => {
    useProgress.setState({ time: audio.currentTime })
    const { current } = get()
    // A few seconds of listening is what makes a song "recently played".
    if (current && remembered !== current.uid && audio.currentTime > 5) {
      remembered = current.uid
      useLibrary.getState().remember(current.track)
    }
  })
  audio.addEventListener('durationchange', () => {
    if (Number.isFinite(audio.duration)) useProgress.setState({ duration: audio.duration })
  })
  audio.addEventListener('ended', () => {
    set({ playing: false })
    if (get().repeat === 'one') {
      audio.currentTime = 0
      start()
    } else void skipNext()
  })
  audio.addEventListener('error', () => {
    const { current, playing } = get()
    if (!current || !audio.hasAttribute('src')) return
    set({ loading: false })
    if (!playing) return
    if (++failures >= MAX_FAILURES) {
      set({ playing: false })
      toast("Several songs in a row wouldn't play. Check your connection, then press play.")
      return
    }
    toast(`“${current.track.title}” isn't available right now. Skipping it.`)
    if (get().manual.length || get().upcoming.length) void skipNext()
    else set({ playing: false })
  })

  const applyVolume = () => {
    audio.volume = get().volume
    audio.muted = get().muted
  }
  applyVolume()
  usePlayer.subscribe(applyVolume)
  usePlayer.subscribe((now, before) => {
    if (now.playing !== before.playing) showPlaying(now.playing)
  })

  onControl('play', start)
  onControl('pause', () => audio.pause())
  onControl('nexttrack', () => void skipNext())
  onControl('previoustrack', skipBack)
  onControl('seekto', ({ seekTime }) => {
    if (typeof seekTime === 'number') seek(seekTime)
  })

  window.addEventListener('pagehide', savePosition)
  if (get().current) load(savedPosition())
}
