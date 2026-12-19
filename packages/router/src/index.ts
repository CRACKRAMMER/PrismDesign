import { store } from '@crackrammer/prism-design-state'
export function router(initial = '/') {
  const route = store(initial)
  const locationOf = ({ location }: Window) => location.pathname + location.search + location.hash
  return {
    route,
    connect(win: Window) {
      const changed = () => route.write(locationOf(win))
      changed()
      win.addEventListener('popstate', changed)
      return () => win.removeEventListener('popstate', changed)
    },
    navigate(path: string, win?: Window) {
      win?.history.pushState(null, '', path)
      route.write(win ? locationOf(win) : path)
    },
  }
}
