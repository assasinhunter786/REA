import { SystemBars, SystemBarsStyle } from '@capacitor/core'
import { isAndroidApp } from './lib/system'

export type Theme = 'system' | 'light' | 'dark'
const KEY = 'nightjar-theme'

export const getTheme = () => (localStorage.getItem(KEY) as Theme | null) ?? 'system'

export function setTheme(theme: Theme) {
  localStorage.setItem(KEY, theme)
  applyTheme()
}

export function applyTheme() {
  const theme = getTheme()
  if (theme === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
  if (isAndroidApp) {
    // The style names the background, so Dark means light icons in the status bar.
    const style = { system: SystemBarsStyle.Default, light: SystemBarsStyle.Light, dark: SystemBarsStyle.Dark }[theme]
    void SystemBars.setStyle({ style })
  }
}
