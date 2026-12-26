# Nightjar

A free music player for the browser, Windows and Android. It has its own name, design and code, and plays music that artists have made free to stream.

**Use it at https://assasinhunter786.github.io/REA/**

Every change to `nightjar/` on `main` is published there automatically.

**Or install it** from the [Releases page](https://github.com/assasinhunter786/REA/releases/latest):

- **Windows:** the `.exe`. Windows warns about it because it isn't signed with a paid certificate. Choose **More info**, then **Run anyway**.
- **Android 8 or newer:** the `.apk`. Android asks you to allow installs from your browser first.

The apps don't update themselves. Installing a newer version over an old one keeps your library.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev
```

Then open the address it prints. `npm run build` writes a static site to `dist/` that any web host can serve. There is no server, account or API key.

## The Windows and Android apps

Both wrap the same web build. `desktop/` is an Electron shell, and `android/` is a [Capacitor](https://capacitorjs.com) project that also keeps music playing while the screen is off.

```sh
npm run build                                # first, for either app
cd desktop && npm install && npm start       # try the Windows app
npx cap sync android && npx cap open android # open the Android app in Android Studio (needs Node.js 24)
```

To publish a new version, raise `version` in `package.json` and merge it to `main`. [The workflow](../.github/workflows/apps.yml) builds both apps and adds them to the Releases page. It signs the Android app with the `ANDROID_SIGNING_KEY` repository secret, which is a base64 PKCS12 file. Keep a copy of that file: phones only accept updates signed with the same key.

## Where the music comes from

| Source | What it adds | Terms |
| --- | --- | --- |
| [Audius](https://audius.co) | New songs, charts, artists, albums, playlists | Its [Open Music License](https://openaudiofoundation.org/open-music-license.pdf) lets third-party players stream the catalogue |
| [Internet Archive net labels](https://archive.org/details/netlabels) | Albums from small labels | Only items marked with a Creative Commons licence are listed. Many are for non-commercial use only |

Artists upload to these services themselves, so major-label releases mostly aren't there. For those, search lists song names from Apple's public catalogue with links to Apple Music and YouTube. With a free YouTube key of your own, added in Settings, the video plays beside the page in YouTube's own player. The services decide what stays up, and an upload can be wrongly labelled.

## Your data

Playlists, liked songs, downloads and history stay on your device, separately in each browser or app. Clearing the site data or uninstalling the app deletes them, so use Settings > Library backup to keep a copy. The app contacts Audius, the Internet Archive and the hosts that serve their audio and images. Searches also go to Apple's catalogue, and to YouTube if you set it up.

## Downloads

A song can be downloaded only when its artist switched that on, or when it carries a Creative Commons licence. Downloaded songs play without internet, and can be saved as files.

## Bringing in a Spotify library

Ask Spotify for your account data on its [privacy page](https://www.spotify.com/account/privacy/), then open the zip file under Your library > Bring in Spotify library. The file is read on your device. Only names are taken from it: Nightjar looks for the artist's own upload of each song, and lists the ones it can't find.

## Tests

```sh
npm test                       # queue rules and how each source's data is read
npx playwright install chromium
npm run e2e                    # the app in a real browser, with stand-ins for the music services
```

[docs/features.md](docs/features.md) lists what was studied and what was built.
