import { strToU8, zipSync } from 'fflate'
import { describe, expect, it } from 'vitest'
import { isMissingArtist, suggestArtist } from './catalogue'
import { findMatch } from './match'
import { mayDownload } from './rights'
import { readImport, readText } from './spotifyImport'
import type { Track } from './types'

const track = (title: string, artist: string): Track => ({ id: `audius:${title}`, title, artist, duration: 1 })

describe('reading a Spotify data file', () => {
  const playlists = { playlists: [{ name: 'Drive', items: [{ track: { trackName: 'One', artistName: 'A', trackUri: 'spotify:track:abc123' } }, { episode: {}, track: null }] }, { name: 'Empty', items: [] }] }
  const library = { tracks: [{ artist: 'B', track: 'Two', uri: 'javascript:alert(1)' }] }

  it('finds playlists and liked songs in the zip, and only links to Spotify', async () => {
    const zip = zipSync({
      'Spotify Account Data/Playlist1.json': strToU8(JSON.stringify(playlists)),
      'Spotify Account Data/YourLibrary.json': strToU8(JSON.stringify(library)),
      'Spotify Account Data/Payments.json': strToU8('not json'),
    })
    expect(await readImport([new File([zip as BlobPart], 'my_spotify_data.zip')])).toEqual([
      { name: 'Drive', liked: false, songs: [{ title: 'One', artist: 'A', link: 'https://open.spotify.com/track/abc123' }] },
      { name: 'Liked songs from Spotify', liked: true, songs: [{ title: 'Two', artist: 'B', link: undefined }] },
    ])
  })

  it('explains files it cannot use', async () => {
    await expect(readImport([new File(['x'], 'a.zip')])).rejects.toThrow('zip file')
    await expect(readImport([new File(['{}'], 'a.json')])).rejects.toThrow('No playlists')
  })

  it('reads a typed list', () => {
    expect(readText('1. Mira Vale - Salt Road - Live\nnonsense\n')[0].songs).toEqual([{ artist: 'Mira Vale', title: 'Salt Road - Live', link: undefined }])
  })
})

describe('matching', () => {
  const song = { title: 'Salt Road (feat. Oslo Kin) - 2011 Remaster', artist: 'Mira Vale' }

  it("accepts the artist's own upload, not covers or remixes", () => {
    const own = track('Mira Vale - Salt Road', 'Mira  Vale')
    expect(findMatch(song, [track('Salt Road', 'Someone Else'), track('Salt Road (Remix)', 'Mira Vale'), own])).toBe(own)
    expect(findMatch(song, [track('Mira Vale - Salt Road', 'Uploader')])).toBeUndefined()
  })

  it('suggests a close spelling, and nothing when the name is right or far off', () => {
    const songs = ['Hasan Raheem', 'Hasan Raheem & Umair', 'Umair'].map((artist, i) => ({ id: `${i}`, title: 't', artist, appleUrl: '' }))
    expect(suggestArtist('hassan rahim', songs)).toBe('Hasan Raheem')
    expect(suggestArtist('Hasan Raheem', songs)).toBeUndefined()
    expect(suggestArtist('blinding lights', songs)).toBeUndefined()
    expect(isMissingArtist('hassan rahim', songs, ['Mira Vale'])).toBe(true)
    expect(isMissingArtist('hassan rahim', songs, ['Hasan Raheem'])).toBe(false)
  })
})

it('offers downloads only with permission', () => {
  expect(mayDownload({ id: 'audius:1' })).toBe(false)
  expect(mayDownload({ id: 'audius:1', canDownload: true })).toBe(true)
  expect(mayDownload({ id: 'archive:x/1.mp3' })).toBe(true)
})
