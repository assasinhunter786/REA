import { describe, expect, it } from 'vitest'
import { licenseName, parseLength, toTracks } from './archive'
import { isPlayable, tidyNewReleases, toTrack } from './audius'
import { sourceUrl, streamUrl } from './links'
import type { Track } from './types'

describe('Audius', () => {
  const raw = {
    id: 'JNX',
    title: 'Song',
    user: { id: 'u1', name: 'Someone' },
    artwork: { '480x480': 'https://one.example/content/x/480x480.jpg', mirrors: ['https://two.example'] },
    access: { stream: true },
    is_streamable: true,
    release_date: '2026-01-01T00:00:00Z',
    permalink: '/someone/song-|-one',
  }
  const now = Date.parse('2026-06-01')

  it('leaves out songs that are paid, private, removed or not out yet', () => {
    expect(isPlayable(raw, now)).toBe(true)
    for (const change of [
      { is_stream_gated: true },
      { access: { stream: false } },
      { is_streamable: false },
      { is_unlisted: true },
      { is_delete: true },
      { release_date: '2027-05-16T00:00:00Z' },
    ])
      expect(isPlayable({ ...raw, ...change }, now)).toBe(false)
  })

  it('builds stream, page and mirror addresses', () => {
    const track = toTrack(raw)
    expect(streamUrl(track)).toBe('https://api.audius.co/v1/tracks/JNX/stream?app_name=Nightjar')
    expect(sourceUrl(track)).toBe('https://audius.co/someone/song-%7C-one')
    expect(track.artwork?.mirrors?.[0].small).toBe('https://two.example/content/x/480x480.jpg')
  })

  it('limits each artist and drops clips and long mixes from new releases', () => {
    const t = (id: string, artistId: string, duration = 200): Track => ({ id, title: id, artist: artistId, artistId, duration })
    const list = [t('1', 'a'), t('2', 'a'), t('3', 'a'), t('4', 'b', 20), t('5', 'b', 3600), t('6', 'c')]
    expect(tidyNewReleases(list).map((x) => x.id)).toEqual(['1', '2', '6'])
  })
})

describe('Internet Archive', () => {
  it('reads both length notations', () => {
    expect([parseLength('340.49'), parseLength('5:40'), parseLength('1:00:01'), parseLength(undefined)]).toEqual([340, 340, 3601, 0])
  })

  it('names licences', () => {
    expect(licenseName('http://creativecommons.org/licenses/by-nc-sa/4.0/')).toBe('CC BY-NC-SA 4.0')
    expect(licenseName('https://creativecommons.org/publicdomain/zero/1.0/')).toBe('Public domain')
  })

  it('keeps one MP3 per song, in album order', () => {
    const tracks = toTracks({
      metadata: { identifier: 'item', creator: ['Label'] },
      files: [
        { name: 'b.flac', source: 'original', format: 'Flac', title: 'Second', track: '2/2', length: '61' },
        { name: 'b.mp3', source: 'derivative', original: 'b.flac', format: 'VBR MP3', length: '1:01' },
        { name: 'b_64kb.mp3', source: 'derivative', original: 'b.flac', format: '64Kbps MP3' },
        { name: 'disc 1/a.mp3', source: 'original', format: 'VBR MP3', title: 'First', track: '1' },
      ],
    })
    expect(tracks.map((t) => [t.title, t.artist, t.duration])).toEqual([['First', 'Label', 0], ['Second', 'Label', 61]])
    expect(streamUrl(tracks[0])).toBe('https://archive.org/download/item/disc%201/a.mp3')
  })
})
