import { useEffect } from 'react'
import { useLibrary } from './store/library'
import * as player from './store/player'
import { toast, useUi } from './store/ui'

export const SHORTCUTS: [string, string][] = [
  ['Space', 'Play or pause'],
  ['Shift + ←  →', 'Previous or next song'],
  ['←  →', 'Back or forward 5 seconds'],
  ['↑  ↓', 'Volume'],
  ['M', 'Mute'],
  ['S', 'Shuffle'],
  ['R', 'Repeat'],
  ['L', 'Like this song'],
  ['Q', 'Queue'],
  ['/', 'Search'],
]

export function useShortcuts() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return
      if (target.closest('input:not([type=range]), textarea, select, dialog, [role=menu]')) return
      // A focused slider keeps its own arrow keys.
      if (target.closest('input') && event.key.startsWith('Arrow') && !event.shiftKey) return
      if (event.key === ' ' && target.closest('button, a')) return

      const { time } = player.useProgress.getState()
      const { volume, current } = player.usePlayer.getState()
      const actions: Record<string, () => void> = {
        ' ': player.toggle,
        ArrowRight: () => (event.shiftKey ? void player.skipNext() : player.seek(time + 5)),
        ArrowLeft: () => (event.shiftKey ? player.skipBack() : player.seek(time - 5)),
        ArrowUp: () => player.setVolume(volume + 0.05),
        ArrowDown: () => player.setVolume(volume - 0.05),
        m: player.toggleMute,
        s: player.toggleShuffle,
        r: player.cycleRepeat,
        l: () => {
          if (current) toast(useLibrary.getState().toggleLike(current.track) ? 'Added to Liked songs' : 'Removed from Liked songs')
        },
        q: () => useUi.setState((s) => ({ queueOpen: !s.queueOpen })),
        '/': () => document.querySelector<HTMLInputElement>('#search')?.focus(),
      }
      const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key]
      if (!action) return
      event.preventDefault()
      action()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
