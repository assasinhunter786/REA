import type { ReactNode } from 'react'
import { create } from 'zustand'
import type { Track } from '../lib/types'

export interface MenuItem {
  label: string
  icon?: ReactNode
  onSelect(): void
}

interface Toast {
  id: number
  text: string
  action?: { label: string; run(): void }
}

interface Ui {
  menu: { x: number; y: number; items: MenuItem[] } | null
  toast: Toast | null
  /** Tracks waiting for the listener to pick a playlist. */
  picking: Track[] | null
  queueOpen: boolean
  expanded: boolean
  importing: boolean
  /** What to look for on YouTube, while its panel is open. */
  video: string | null
}

export const useUi = create<Ui>()(() => ({
  menu: null,
  toast: null,
  picking: null,
  queueOpen: false,
  expanded: false,
  importing: false,
  video: null,
}))

let toastId = 0
export const toast = (text: string, action?: Toast['action']) =>
  useUi.setState({ toast: { id: ++toastId, text, action } })
