import { App } from '@capacitor/app'
import { useEffect } from 'react'
import { isAndroidApp } from './lib/system'
import { useUi } from './store/ui'

/** Android's back button closes whatever is open, then goes back a page, then leaves with the music still playing. */
export function useBackButton() {
  useEffect(() => {
    if (!isAndroidApp) return
    const listener = App.addListener('backButton', ({ canGoBack }) => {
      const { menu, video, queueOpen, expanded } = useUi.getState()
      const dialog = document.querySelector('dialog[open]')
      if (menu) useUi.setState({ menu: null })
      else if (dialog) dialog.dispatchEvent(new Event('cancel', { cancelable: true }))
      else if (expanded) useUi.setState({ expanded: false })
      else if (video) useUi.setState({ video: null })
      else if (queueOpen) useUi.setState({ queueOpen: false })
      else if (canGoBack) history.back()
      else void App.minimizeApp()
    })
    return () => void listener.then((l) => l.remove())
  }, [])
}
