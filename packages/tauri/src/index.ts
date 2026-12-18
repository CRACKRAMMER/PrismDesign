export async function desktopWindow() {
  if (typeof window === 'undefined') return null
  const core = await import('@tauri-apps/api/core')
  if (!core.isTauri()) return null
  const w = (await import('@tauri-apps/api/window')).getCurrentWindow()
  return {
    minimize: () => w.minimize(),
    toggleMaximize: () => w.toggleMaximize(),
    close: () => w.close(),
  }
}
export function hostPreferences<T>(read: () => Promise<T>, write: (value: T) => Promise<void>) {
  return { read, write }
}
