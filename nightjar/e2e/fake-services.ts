import type { Page, Route } from '@playwright/test'

/** A silent WAV file, so that the real audio element has something to play. */
function silence(seconds: number): Buffer {
  const rate = 8000
  const size = rate * seconds
  const wav = Buffer.alloc(44 + size, 128)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + size, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(rate, 24)
  wav.writeUInt32LE(rate, 28)
  wav.writeUInt16LE(1, 32)
  wav.writeUInt16LE(8, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(size, 40)
  return wav
}

const NAMES = ['Paper Lanterns', 'Salt Road', 'Slow Orbit', 'Copper Rain', 'Night Bus', 'Glass Harbour', 'Kite Season', 'Low Tide', 'Ember Days', 'Half Moon Bay']
const ARTISTS = ['Mira Vale', 'Oslo Kin', 'The Tall Grass', 'Juno Park', 'Dara Finch']
const GENRES = ['Pop', 'Lo-Fi', 'Electronic', 'House', 'Jazz']

const user = (i: number) => ({ id: `u${i % 5}`, name: ARTISTS[i % 5], handle: `artist${i % 5}`, track_count: 10, bio: 'Writes songs at night.' })
const art = (i: number) => ({ '480x480': `https://art.test/${i}.svg`, '1000x1000': `https://art.test/${i}.svg`, mirrors: [] })

export const track = (i: number, extra = {}) => ({
  id: `t${i}`,
  title: NAMES[i % 10],
  user: user(i),
  artwork: art(i),
  duration: 120,
  genre: GENRES[i % 5],
  release_date: new Date(Date.now() - (i + 1) * 86_400_000).toISOString(),
  play_count: 1000 - i,
  permalink: `/artist${i % 5}/song-${i}`,
  is_streamable: true,
  is_stream_gated: false,
  // Every other song allows downloads.
  is_downloadable: i % 2 === 0,
  access: { stream: true, download: i % 2 === 0 },
  ...extra,
})
const tracks = Array.from({ length: 10 }, (_, i) => track(i))
const collection = (i: number, is_album: boolean) => ({
  id: `c${i}`, playlist_name: is_album ? `Album ${i}` : `Mix ${i}`, is_album, user: user(i), artwork: art(i + 20), permalink: `/artist/c${i}`,
})
const many = <T>(make: (i: number) => T) => Array.from({ length: 8 }, (_, i) => make(i))

const svg = (seed: number) => {
  const hue = (seed * 67) % 360
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="hsl(${hue} 45% 42%)"/><circle cx="${20 + ((seed * 13) % 60)}" cy="${30 + ((seed * 29) % 45)}" r="${18 + (seed % 4) * 7}" fill="hsl(${(hue + 50) % 360} 70% 68%)"/><path d="M0 ${60 + (seed % 5) * 5}Q50 ${40 + (seed % 7) * 6} 100 70V100H0Z" fill="hsl(${(hue + 200) % 360} 40% 26%)"/></svg>`
}

/** Answers for the music services, in the shapes their live APIs return. `broken` lists songs that won't stream. */
export async function fakeServices(page: Page, options: { broken?: string[]; seconds?: number; offline?: () => boolean } = {}) {
  const audio = silence(options.seconds ?? 120)
  // Browsers only seek in audio that is served in ranges.
  const play = (route: Route) => {
    const from = Number(route.request().headers().range?.match(/bytes=(\d+)/)?.[1] ?? 0)
    return route.fulfill({
      status: 206,
      contentType: 'audio/wav',
      headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${from}-${audio.length - 1}/${audio.length}` },
      body: audio.subarray(from),
    })
  }
  const json = (route: Route, body: unknown) => route.fulfill({ json: body, headers: { 'access-control-allow-origin': '*' } })

  await page.route(/^https:\/\//, (route) => route.abort())
  await page.route('https://art.test/**', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: svg(Number(route.request().url().match(/(\d+)\.svg/)![1])) }),
  )
  await page.route('https://archive.org/**', (route) => {
    const url = new URL(route.request().url())
    if (url.pathname === '/advancedsearch.php')
      return json(route, { response: { docs: [{ identifier: 'label-one', title: 'Field Notes', creator: 'Small Label', licenseurl: 'https://creativecommons.org/licenses/by/4.0/' }] } })
    if (url.pathname.startsWith('/metadata/'))
      return json(route, {
        metadata: { identifier: 'label-one', title: 'Field Notes', creator: 'Small Label', description: '<b>Recorded</b> outdoors.<img src=x onerror="window.hacked=1">', licenseurl: 'https://creativecommons.org/licenses/by/4.0/' },
        files: [{ name: '01.mp3', format: 'VBR MP3', source: 'original', title: 'Meadow', length: '95' }],
      })
    if (url.pathname.startsWith('/download/')) return play(route)
    return route.abort()
  })
  await page.route('https://itunes.apple.com/**', (route) =>
    json(route, {
      results: ['Aisay', 'Wishes', 'Peanut'].map((trackName, i) => ({
        trackId: i + 1, trackName, artistName: 'Hasan Raheem', trackViewUrl: `https://music.apple.com/song/${i}`,
      })),
    }),
  )
  await page.route('https://www.googleapis.com/youtube/**', (route) =>
    json(route, {
      items: ['aaaaaaaaaaa', 'bbbbbbbbbbb'].map((videoId, i) => ({
        id: { videoId }, snippet: { title: `Video ${i} &amp; more`, channelTitle: 'The artist', thumbnails: {} },
      })),
    }),
  )
  await page.route('https://www.youtube.com/embed/**', (route) => route.fulfill({ contentType: 'text/html', body: 'video' }))
  await page.route('https://api.audius.co/v1/**', (route) => {
    if (options.offline?.()) return route.abort()
    const { pathname } = new URL(route.request().url())
    const path = pathname.replace('/v1', '')
    const stream = path.match(/^\/tracks\/(\w+)\/stream$/)
    if (stream) {
      if (options.broken?.includes(stream[1])) return route.fulfill({ status: 404 })
      return play(route)
    }
    if (path === '/search/full') return json(route, { data: { tracks, users: many(user).slice(0, 5), albums: many((i) => collection(i, true)), playlists: many((i) => collection(i, false)) } })
    if (path === '/playlists/trending') {
      const album = route.request().url().includes('type=album')
      return json(route, { data: many((i) => collection(i, album)) })
    }
    if (/^\/(playlists\/\w+|users\/\w+)\/tracks$/.test(path) || /^\/tracks\/(trending|search)$/.test(path)) return json(route, { data: tracks })
    if (/^\/users\/\w+\/(albums|playlists)$/.test(path)) return json(route, { data: [] })
    if (path === '/users/genre/top') return json(route, { data: many(user).slice(0, 5) })
    if (path.startsWith('/playlists/')) return json(route, { data: [collection(1, true)] })
    if (path.startsWith('/users/')) return json(route, { data: user(1) })
    return route.abort()
  })
}
