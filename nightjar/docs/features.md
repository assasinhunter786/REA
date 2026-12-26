# Feature notes

These notes come from looking at Spotify's public web player as a signed-out visitor in December 2026, plus general knowledge of how music players work. No Spotify code, artwork, text or private API was used, and nothing behind its login was examined.

## What the public page shows

- A library column on the left, a main column of horizontal shelves, and a search box at the top.
- Shelves for trending songs, popular artists, and popular albums and singles, each with a page that shows everything.
- Playback controls for shuffle, previous, play, next, repeat, and a collapsible panel for the current song.
- Playing in full, and keeping a library, need an account.

## What Nightjar has

| Area | Features |
| --- | --- |
| Discover | Home shelves, new songs by genre, 24 genre pages, similar-song radio |
| Search | Songs, artists, albums and playlists across both sources |
| Library | Playlists (create, rename, describe, reorder, delete with undo), liked songs, saved albums, history |
| Playback | Queue with reordering, play next, shuffle, repeat, seek, volume, sleep timer, autoplay, resume after reload |
| Controls | Keyboard shortcuts, media keys and lock-screen controls, full-screen player, phone layout |
| Downloads | Offline play and saving as files, for songs that allow it |
| Import | Playlists and liked songs from Spotify's own data file, or a pasted list |
| Other | Eight themes, library backup and restore |

## Left out on purpose

- Messaging, followers, friend activity, profiles and comments.
- Accounts, adverts and paid plans.

## Not possible, or not built

- **Major-label catalogue.** No free source licenses it for apps like this.
- **YouTube as a normal song source.** YouTube's [developer policies](https://developers.google.com/youtube/terms/developer-policies) rule out background play, downloads and audio without the video. So videos play only in YouTube's visible player, beside the page, and never join the queue.
- **Signing in to Spotify.** Since [February 2026](https://techcrunch.com/2026/02/06/spotify-changes-developer-mode-api-to-require-premium-accounts-limits-test-users/) a small app needs a Premium subscriber as its owner and may have five users. Its terms also forbid keeping lasting copies of its data. The data file that Spotify gives every user avoids both.
- **Spotify's audio.** Nightjar never plays or downloads it.
- **Jamendo.** It allows non-commercial apps, but each app needs its own registered client ID.
- **Lyrics.** Neither source supplies them, and showing them needs a separate licence.
- **Sync between devices, and playing on other speakers.** These are not built. Sync would need a server and accounts.
