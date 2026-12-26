import type { Track } from './types'

export type Repeat = 'off' | 'all' | 'one'

/** One place in the play order. The same track can appear twice, so each entry has its own uid. */
export interface Entry {
  uid: string
  track: Track
  /** True when the listener added it by hand, false when it came from the list being played. */
  manual: boolean
}

export interface QueueState {
  current: Entry | null
  /** Songs the listener queued. They play before the rest of the list. */
  manual: Entry[]
  /** The rest of the list, in the order it will play. */
  upcoming: Entry[]
  past: Entry[]
  /** The whole list in its own order, for repeating it and for turning shuffle off. */
  list: Entry[]
  listName: string
  shuffle: boolean
  repeat: Repeat
}

export const emptyQueue: QueueState = {
  current: null,
  manual: [],
  upcoming: [],
  past: [],
  list: [],
  listName: '',
  shuffle: false,
  repeat: 'off',
}

export type Random = () => number

const entry = (track: Track, manual: boolean): Entry => ({ uid: crypto.randomUUID(), track, manual })

export function shuffled<T>(items: T[], random: Random = Math.random): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Starts a list. Without `start`, it begins at the top, or anywhere when shuffle is on. */
export function playList(
  state: QueueState,
  tracks: Track[],
  listName: string,
  start?: number,
  random: Random = Math.random,
): QueueState {
  if (!tracks.length) return state
  const list = tracks.map((track) => entry(track, false))
  const at = start ?? (state.shuffle ? Math.floor(random() * list.length) : 0)
  const others = list.filter((_, i) => i !== at)
  return {
    ...state,
    list,
    listName,
    current: list[at],
    past: state.shuffle ? [] : list.slice(0, at),
    upcoming: state.shuffle ? shuffled(others, random) : list.slice(at + 1),
  }
}

/** Moves on. `current` becomes null when there is nothing left to play. */
export function next(state: QueueState, random: Random = Math.random): QueueState {
  const past = state.current ? [...state.past, state.current] : state.past
  if (state.manual.length) {
    const [current, ...manual] = state.manual
    return { ...state, current, manual, past }
  }
  if (state.upcoming.length) {
    const [current, ...upcoming] = state.upcoming
    return { ...state, current, upcoming, past }
  }
  if (state.repeat === 'all' && state.list.length) {
    const [current, ...upcoming] = state.shuffle ? shuffled(state.list, random) : state.list
    return { ...state, current, upcoming, past: [] }
  }
  return { ...state, current: null, past }
}

export function previous(state: QueueState): QueueState {
  const last = state.past.at(-1)
  if (!last) return state
  const back = state.current ? [state.current] : []
  const wasManual = state.current?.manual
  return {
    ...state,
    current: last,
    past: state.past.slice(0, -1),
    manual: wasManual ? [...back, ...state.manual] : state.manual,
    upcoming: wasManual ? state.upcoming : [...back, ...state.upcoming],
  }
}

export function setShuffle(state: QueueState, shuffle: boolean, random: Random = Math.random): QueueState {
  if (shuffle) return { ...state, shuffle, upcoming: shuffled(state.upcoming, random) }
  // Go back to the list's own order, from the last song of it that played.
  const lastFromList = [...state.past, state.current].filter((e) => e && !e.manual).at(-1)
  const at = state.list.findIndex((e) => e.uid === lastFromList?.uid)
  return { ...state, shuffle, upcoming: state.list.slice(at + 1) }
}

export const addToQueue = (state: QueueState, tracks: Track[]): QueueState => ({
  ...state,
  manual: [...state.manual, ...tracks.map((t) => entry(t, true))],
})

export const playNext = (state: QueueState, tracks: Track[]): QueueState => ({
  ...state,
  manual: [...tracks.map((t) => entry(t, true)), ...state.manual],
})

export const removeEntry = (state: QueueState, uid: string): QueueState => ({
  ...state,
  manual: state.manual.filter((e) => e.uid !== uid),
  upcoming: state.upcoming.filter((e) => e.uid !== uid),
})

/** Jumps ahead to a queued song. Songs from the list that are skipped can be reached with Previous. */
export function jumpTo(state: QueueState, uid: string): QueueState {
  const inManual = state.manual.find((e) => e.uid === uid)
  const past = state.current ? [...state.past, state.current] : state.past
  if (inManual) return { ...state, current: inManual, manual: state.manual.filter((e) => e !== inManual), past }
  const at = state.upcoming.findIndex((e) => e.uid === uid)
  if (at < 0) return state
  return {
    ...state,
    current: state.upcoming[at],
    upcoming: state.upcoming.slice(at + 1),
    past: [...past, ...state.upcoming.slice(0, at)],
  }
}

export function move<T>(items: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) return items
  const out = [...items]
  out.splice(to, 0, ...out.splice(from, 1))
  return out
}
