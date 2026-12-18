import { store } from '@crackrammer/prism-design-state'
export function router(initial = '/') {
  const route = store(initial)
  return {
    route,
    connect(win: Window) {
      const changed = () => route.write(win.location.pathname)
      changed()
      win.addEventListener('popstate', changed)
      return () => win.removeEventListener('popstate', changed)
    },
    navigate(path: string, win?: Window) {
      win?.history.pushState(null, '', path)
      route.write(path)
    },
  }
}
