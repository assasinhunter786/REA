import { describe, expect, it } from 'vitest'
import { addToQueue, emptyQueue, jumpTo, move, next, playList, playNext, previous, setShuffle, type QueueState } from './queue'
import type { Track } from './types'

const track = (id: string): Track => ({ id, title: id, artist: 'x', duration: 100 })
const songs = ['a', 'b', 'c', 'd'].map(track)
const ids = (entries: { track: Track }[]) => entries.map((e) => e.track.id).join('')
const playing = (s: QueueState) => s.current?.track.id
const start = (at?: number, extra: Partial<QueueState> = {}) => playList({ ...emptyQueue, ...extra }, songs, 'list', at)

describe('queue', () => {
  it('starts in the middle of a list and can go back to earlier songs', () => {
    const s = start(2)
    expect([playing(s), ids(s.past), ids(s.upcoming)]).toEqual(['c', 'ab', 'd'])
    expect(playing(previous(s))).toBe('b')
  })

  it('plays hand-picked songs before the rest of the list', () => {
    let s = addToQueue(start(0), [track('x'), track('y')])
    s = playNext(s, [track('n')])
    const order = []
    for (; s.current; s = next(s)) order.push(playing(s))
    expect(order.join('')).toBe('anxybcd')
  })

  it('returns a hand-picked song to the queue when going back', () => {
    const s = next(addToQueue(start(0), [track('x')]))
    const back = previous(s)
    expect([playing(back), ids(back.manual), ids(back.upcoming)]).toEqual(['a', 'x', 'bcd'])
  })

  it('stops at the end, or starts over when repeating the list', () => {
    expect(next(start(3)).current).toBeNull()
    const again = next(start(3, { repeat: 'all' }))
    expect([playing(again), ids(again.upcoming)]).toEqual(['a', 'bcd'])
  })

  it('shuffles every other song once, and restores the order when turned off', () => {
    const s = start(1, { shuffle: true })
    expect(playing(s)).toBe('b')
    expect([...ids(s.upcoming)].sort().join('')).toBe('acd')
    expect(ids(setShuffle(s, false).upcoming)).toBe('cd')
  })

  it('restores the list position when shuffle is turned off during a hand-picked song', () => {
    const s = next(addToQueue(start(1), [track('x')]))
    expect(ids(setShuffle(setShuffle(s, true), false).upcoming)).toBe('cd')
  })

  it('jumps ahead without losing the rest', () => {
    const s = start(0)
    const jumped = jumpTo(s, s.upcoming[1].uid)
    expect([playing(jumped), ids(jumped.upcoming), ids(jumped.past)]).toEqual(['c', 'd', 'ab'])
  })

  it('moves items and ignores impossible moves', () => {
    expect(move(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a'])
    expect(move(['a'], 0, 5)).toEqual(['a'])
  })
})
