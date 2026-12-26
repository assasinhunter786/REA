import { Capacitor } from '@capacitor/core'
import { MediaSession, type ActionHandler, type MediaSessionAction } from '@capgo/capacitor-media-session'
import type { Track } from './types'

/** True in the Android app, and false in a browser and in the Windows app. */
export const isAndroidApp = Capacitor.isNativePlatform()

/** A plain square, shown while a cover loads. Android would otherwise keep the last song's cover. */
const NO_COVER =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mPQVXX+DwACkwFqTxEwjQAAAABJRU5ErkJggg=='

/**
 * The media controls outside the app: the lock screen, notification and headset buttons.
 * On Android they also keep the music playing while the screen is off. A device without
 * media controls still plays, so failures are ignored.
 */
const ignore = () => {}

export const showSong = (track: Track, cover: boolean) =>
  void MediaSession.setMetadata({
    title: track.title,
    artist: track.artist,
    artwork: [{ src: (cover && track.artwork?.small) || NO_COVER }],
  }).catch(ignore)

let nudge = 0

export function showProgress(position: number, duration: number) {
  if (!(duration > 0)) return
  // Android skips a position equal to the last one it got, so a second song starting at 0 would
  // keep the first song's progress. A millisecond's difference avoids that.
  nudge = nudge ? 0 : 0.001
  void MediaSession.setPositionState({ position: Math.min(position + nudge, duration), duration }).catch(ignore)
}

export const showPlaying = (playing: boolean) =>
  void MediaSession.setPlaybackState({ playbackState: playing ? 'playing' : 'paused' }).catch(ignore)

export const onControl = (action: MediaSessionAction, handler: ActionHandler) =>
  void MediaSession.setActionHandler({ action }, handler).catch(ignore)
