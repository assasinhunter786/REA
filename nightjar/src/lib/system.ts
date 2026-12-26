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

export function showProgress(position: number, duration: number) {
  if (duration > 0) void MediaSession.setPositionState({ position: Math.min(position, duration), duration }).catch(ignore)
}

export const showPlaying = (playing: boolean) =>
  void MediaSession.setPlaybackState({ playbackState: playing ? 'playing' : 'paused' }).catch(ignore)

export const onControl = (action: MediaSessionAction, handler: ActionHandler) =>
  void MediaSession.setActionHandler({ action }, handler).catch(ignore)
