import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import { isAndroidApp } from './lib/system'

export interface Theme {
  id: string
  name: string
  dark: boolean
  /** Ground, panel and accent, for the preview. The full set of colours is in styles.css. */
  preview: [string, string, string]
}

export const THEMES: Theme[] = [
  { id: 'dusk', name: 'Dusk', dark: true, preview: ['#15101f', '#30273f', '#ff8f5c'] },
  { id: 'harbour', name: 'Harbour', dark: true, preview: ['#0b1826', '#1d3349', '#ffc857'] },
  { id: 'rosewood', name: 'Rosewood', dark: true, preview: ['#1f1013', '#432529', '#f4a6b4'] },
  { id: 'blackout', name: 'Blackout', dark: true, preview: ['#000000', '#1c1c22', '#a5b4ff'] },
  { id: 'daybreak', name: 'Daybreak', dark: false, preview: ['#dedae8', '#ffffff', '#b83d10'] },
  { id: 'meadow', name: 'Meadow', dark: false, preview: ['#d3dfd2', '#ffffff', '#256b45'] },
  { id: 'sorbet', name: 'Sorbet', dark: false, preview: ['#f3d5dc', '#ffffff', '#b3245c'] },
  { id: 'paperback', name: 'Paperback', dark: false, preview: ['#d5dce6', '#ffffff', '#1f56b0'] },
]

const KEY = 'nightjar-theme'
const prefersDark = matchMedia('(prefers-color-scheme: dark)')

/** The chosen theme, or "system" to follow the device. */
export function getTheme(): string {
  const saved = localStorage.getItem(KEY)
  return THEMES.some((t) => t.id === saved) ? saved! : 'system'
}

export function applyTheme() {
  const chosen = getTheme()
  const id = chosen === 'system' ? (prefersDark.matches ? 'dusk' : 'daybreak') : chosen
  document.documentElement.dataset.theme = id
  if (isAndroidApp) {
    // The style names the background, so Dark means light icons in the status bar.
    const dark = THEMES.find((t) => t.id === id)!.dark
    void SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light })
  }
}

export function setTheme(id: string) {
  localStorage.setItem(KEY, id)
  applyTheme()
}

prefersDark.addEventListener('change', applyTheme)
