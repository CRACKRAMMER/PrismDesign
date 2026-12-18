import { store } from '@crackrammer/prism-design-state'
export function systemTheme() {
  const mode = store<'light' | 'dark'>('light')
  return {
    mode,
    connect(win: Window) {
      const media = win.matchMedia('(prefers-color-scheme:dark)')
      const sync = () => mode.write(media.matches ? 'dark' : 'light')
      sync()
      media.addEventListener('change', sync)
      return () => media.removeEventListener('change', sync)
    },
  }
}
