# Nightjar

A free music player for the browser. It has its own name, design and code, and plays music that artists have made free to stream.

**Use it at https://assasinhunter786.github.io/REA/**

Every change to `nightjar/` on `main` is published there automatically.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev
```

Then open the address it prints. `npm run build` writes a static site to `dist/` that any web host can serve. There is no server, account or API key.

## Where the music comes from

| Source | What it adds | Terms |
| --- | --- | --- |
| [Audius](https://audius.co) | New songs, charts, artists, albums, playlists | Its [Open Music License](https://openaudiofoundation.org/open-music-license.pdf) lets third-party players stream the catalogue |
| [Internet Archive net labels](https://archive.org/details/netlabels) | Albums from small labels | Only items marked with a Creative Commons licence are listed. Many are for non-commercial use only |

Artists upload to these services themselves, so major-label releases mostly aren't there. Search offers a YouTube link for those. The services decide what stays up, and an upload can be wrongly labelled.

## Your data

Playlists, liked songs and history stay in your browser. Clearing the browser's site data deletes them, so use Settings > Library backup to keep a copy. The app contacts Audius and the Internet Archive, and the hosts that serve their audio and images.

## Tests

```sh
npm test                       # queue rules and how each source's data is read
npx playwright install chromium
npm run e2e                    # the app in a real browser, with stand-ins for the music services
```

[docs/features.md](docs/features.md) lists what was studied and what was built.
